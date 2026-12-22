import { Dexie } from 'dexie'
import type { EntityTable } from 'dexie'
import type { Checkpoint, ProjectHead, ProjectRepository, SaveOutcome } from '../domain/ports.ts'
import { LIMITS } from '../domain/types.ts'
import type { Project } from '../domain/types.ts'

interface HeadRow extends ProjectHead { snapshotKey: string; catalogVersion: string }
interface SnapshotRow { key: string; projectId: string; kind: 'head' | 'checkpoint'; revision: number; label: string; createdAt: number; data: Project }

export class DexieRepository implements ProjectRepository {
  private readonly db: Dexie & { projects: EntityTable<HeadRow, 'id'>; snapshots: EntityTable<SnapshotRow, 'key'>; settings: EntityTable<{ key: string; value: unknown }, 'key'>; catalogRefs: EntityTable<{ version: string; firstUsed: number }, 'version'> }
  private readonly channel: BroadcastChannel | null
  private readonly now: () => number

  constructor(name = 'ui-ux-director', now: () => number = Date.now) {
    this.db = new Dexie(name) as DexieRepository['db']
    this.db.version(1).stores({ projects: 'id, updatedAt', snapshots: 'key, projectId, [projectId+kind]', settings: 'key', catalogRefs: 'version' })
    this.now = now
    this.channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(`${name}:perubahan`)
  }

  async list(): Promise<ProjectHead[]> {
    const rows = await this.db.projects.orderBy('updatedAt').reverse().toArray()
    return rows.map(({ id, name, revision, updatedAt }) => ({ id, name, revision, updatedAt }))
  }

  async load(id: string): Promise<unknown> {
    const head = await this.db.projects.get(id)
    return head ? (await this.db.snapshots.get(head.snapshotKey))?.data : undefined
  }

  async save(project: Project, base: number | null): Promise<SaveOutcome> {
    const key = `${project.id}:r${project.revision}`
    const result = await this.db.transaction('rw', this.db.projects, this.db.snapshots, this.db.catalogRefs, async (): Promise<SaveOutcome> => {
      const head = await this.db.projects.get(project.id)
      if ((head?.revision ?? null) !== base) return { status: 'conflict', storedRevision: head?.revision ?? null }
      const at = this.now()
      await this.db.snapshots.put({ key, projectId: project.id, kind: 'head', revision: project.revision, label: '', createdAt: at, data: project })
      await this.db.projects.put({ id: project.id, name: project.name, revision: project.revision, updatedAt: at, snapshotKey: key, catalogVersion: project.catalogVersion })
      if (head && head.snapshotKey !== key) await this.db.snapshots.delete(head.snapshotKey)
      if (!(await this.db.catalogRefs.get(project.catalogVersion))) await this.db.catalogRefs.put({ version: project.catalogVersion, firstUsed: at })
      return { status: 'saved', revision: project.revision }
    })
    if (result.status === 'saved') this.channel?.postMessage({ projectId: project.id, revision: project.revision })
    return result
  }

  async remove(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.projects, this.db.snapshots, async () => {
      await this.db.snapshots.where('projectId').equals(id).delete()
      await this.db.projects.delete(id)
    })
    this.channel?.postMessage({ projectId: id, revision: null })
  }

  async addCheckpoint(project: Project, label: string): Promise<void> {
    await this.db.transaction('rw', this.db.snapshots, async () => {
      const list = (await this.db.snapshots.where('[projectId+kind]').equals([project.id, 'checkpoint']).toArray()).sort((a, b) => a.createdAt - b.createdAt || a.revision - b.revision)
      const key = `${project.id}:c${project.revision}`
      await this.db.snapshots.put({ key, projectId: project.id, kind: 'checkpoint', revision: project.revision, label, createdAt: this.now(), data: project })
      const rest = list.filter((x) => x.key !== key)
      for (const old of rest.slice(0, Math.max(0, rest.length + 1 - LIMITS.checkpoints))) await this.db.snapshots.delete(old.key)
    })
  }

  async checkpoints(id: string): Promise<Checkpoint[]> {
    const rows = await this.db.snapshots.where('[projectId+kind]').equals([id, 'checkpoint']).toArray()
    return rows.sort((a, b) => b.createdAt - a.createdAt || b.revision - a.revision).map(({ key, projectId, label, revision, createdAt }) => ({ key, projectId, label, revision, createdAt }))
  }

  async loadCheckpoint(key: string): Promise<unknown> { return (await this.db.snapshots.get(key))?.data }
  async getSetting(key: string): Promise<unknown> { return (await this.db.settings.get(key))?.value }
  async setSetting(key: string, value: unknown): Promise<void> { await this.db.settings.put({ key, value }) }

  subscribe(cb: (e: { projectId: string; revision: number | null }) => void): () => void {
    const c = this.channel
    if (!c) return () => undefined
    const on = (e: MessageEvent) => cb(e.data as { projectId: string; revision: number | null })
    c.addEventListener('message', on)
    return () => c.removeEventListener('message', on)
  }

  close(): void {
    this.channel?.close()
    this.db.close()
  }
}
