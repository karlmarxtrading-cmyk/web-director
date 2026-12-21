import type { ProjectRepository } from '../domain/ports.ts'
import type { Project } from '../domain/types.ts'

export type SaveState = 'dirty' | 'saving' | 'saved' | 'memory-only' | 'conflict'

/** Antrean tulis tunggal. Status saved hanya muncul setelah commit untuk revisi yang sama. */
export class Saver {
  private readonly repo: () => ProjectRepository | null
  private readonly onState: (s: SaveState, storedRevision?: number | null) => void
  private pending: Project | null = null
  private base: number | null = null
  private projectId: string | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private firstDirty = 0
  private running: Promise<void> | null = null
  private halted = false

  constructor(repo: () => ProjectRepository | null, onState: (s: SaveState, storedRevision?: number | null) => void) {
    this.repo = repo
    this.onState = onState
  }

  /** base adalah revisi yang sudah tersimpan, atau null untuk proyek baru. */
  attach(projectId: string, base: number | null): void {
    this.stop()
    this.projectId = projectId
    this.base = base
    this.pending = null
    this.halted = false
  }

  get storedRevision(): number | null { return this.base }
  get hasPending(): boolean { return this.pending !== null || this.running !== null }

  push(p: Project, urgent: boolean): void {
    if (p.id !== this.projectId || this.halted) return
    if (!this.pending) this.firstDirty = Date.now()
    this.pending = p
    this.onState('dirty')
    if (urgent) { void this.flush(); return }
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.flush(), Math.min(300, Math.max(0, this.firstDirty + 1500 - Date.now())))
  }

  /** Dipakai setelah pengguna meminta coba lagi. */
  async retry(p: Project): Promise<void> {
    this.halted = false
    this.pending = p
    await this.flush()
  }

  async flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    if (this.running) { await this.running; if (this.pending) await this.flush(); return }
    if (!this.pending || this.halted) return
    this.running = this.drain()
    try { await this.running } finally { this.running = null }
  }

  private async drain(): Promise<void> {
    while (this.pending && !this.halted) {
      const p = this.pending
      this.pending = null
      const id = this.projectId
      this.onState('saving')
      const repo = this.repo()
      if (!repo) { this.pending = p; this.fail(); return }
      try {
        const r = await repo.save(p, this.base)
        if (id !== this.projectId) return
        if (r.status === 'conflict') { this.pending = p; this.halted = true; this.onState('conflict', r.storedRevision); return }
        this.base = r.revision
        if (!this.pending) this.onState('saved')
      } catch {
        if (id !== this.projectId) return
        this.pending ??= p
        this.fail()
        return
      }
    }
  }

  private fail(): void {
    this.halted = true
    this.onState('memory-only')
  }

  /** Tab lain menulis revisi yang tidak kita kenal. */
  external(revision: number | null): void {
    if (this.halted || revision === this.base) return
    this.halted = true
    if (this.timer) clearTimeout(this.timer)
    this.onState('conflict', revision)
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
  }
}
