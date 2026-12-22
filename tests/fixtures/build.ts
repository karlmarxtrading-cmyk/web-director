import { catalog } from '../../src/catalog/index.ts'
import { pickTemplate } from '../../src/design/pick.ts'
import { templateTokens } from '../../src/design/tokens.ts'
import { applyCommand } from '../../src/domain/reducer.ts'
import { createProject, reviewFingerprint } from '../../src/domain/project.ts'
import { missingFields } from '../../src/rules/resolver.ts'
import type { Action, Capability, Command, Component, Page, Project } from '../../src/domain/types.ts'

/** Pembangun fixture yang hanya memakai perintah publik, sama seperti UI. */
export class Build {
  p: Project
  private n = 0
  constructor(name = 'Uji') {
    this.p = createProject('proj', name)
  }
  do(...cmds: Command[]): this {
    for (const command of cmds) {
      this.n += 1
      this.p = applyCommand(this.p, { projectId: this.p.id, baseRevision: this.p.revision, seed: `s${this.n.toString(36)}_`, command })
    }
    return this
  }
  page(key: string): Page { return must(Object.values(this.p.pages).find((x) => x.key === key), key) }
  comp(key: string): Component { return must(Object.values(this.p.components).find((x) => x.key === key), key) }
  slot(pageKey: string, slot: string): Component { const id = this.page(pageKey).id; return must(Object.values(this.p.components).find((x) => x.pageId === id && x.slotKey === slot), slot) }
  action(key: string): Action { return must(Object.values(this.p.actions).find((x) => x.key === key), key) }
  cap(ref: string): Capability { return must(Object.values(this.p.capabilities).find((x) => x.engineRef === ref), ref) }
  addPage(name: string, template: string, optional: 'all' | 'core' = 'core', role: Page['role'] = 'tugas'): Page {
    this.do({ op: 'page/add', name, role })
    const page = must(Object.values(this.p.pages).find((x) => x.name === name), name)
    const t = must(catalog.template({ id: template, version: 1 }), template)
    this.do(pickTemplate(page.id, t, optional))
    if (!this.p.profile) this.do({ op: 'profile/set', profile: { id: t.profile, tokens: templateTokens(t, catalog.profiles), source: `Mengikuti ${t.id}` } })
    return this.page(page.key)
  }
  engine(ref: string, config: Record<string, string>, link: string[] = [], globalReason = ''): this {
    this.do({ op: 'capability/add', engineRef: ref, origin: 'manual', name: must(catalog.engine(ref), ref).name, config })
    const id = this.cap(ref).id
    for (const a of link) this.do({ op: 'capability/link', capabilityId: id, actionId: this.action(a).id, linked: true })
    if (globalReason) this.do({ op: 'capability/update', capabilityId: id, patch: { scope: 'global', globalReason } })
    return this
  }
  /** Mengisi semua konfigurasi yang masih kosong dengan nilai sah. */
  complete(ref: string): this {
    for (let left = missingFields(this.cap(ref)); left.length; left = missingFields(this.cap(ref))) this.do({ op: 'capability/update', capabilityId: this.cap(ref).id, patch: { config: Object.fromEntries(left.map((f) => [f.key, f.options?.[0]?.[0] ?? 'Diisi'])) } })
    return this
  }
  ack(): this { return this.do({ op: 'review/ack', fingerprint: reviewFingerprint(this.p) }) }
}
export function must<T>(v: T | undefined | null, what: string): T {
  if (v === undefined || v === null) throw new Error(`Fixture: ${what} tidak ada`)
  return v
}
