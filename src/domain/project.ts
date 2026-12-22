import { CATALOG_VERSION, RULE_VERSION, SCHEMA_VERSION } from './types.ts'
import type { Action, Component, Project, SharedDefinition } from './types.ts'
import { ACTION_KINDS, KIND_CONTRACTS } from './kinds.ts'
import { codePoints, fingerprint, isBlank, nameKey, safeHttpsUrl, withinLimit } from './text.ts'
import { LIMITS } from './types.ts'

export function createProject(id: string, name = 'Proyek tanpa judul'): Project {
  return {
    id, name, purpose: '', schemaVersion: SCHEMA_VERSION, catalogVersion: CATALOG_VERSION, ruleVersion: RULE_VERSION, revision: 0,
    pageOrder: [], startPageId: null, profile: null,
    targetConstraints: { account: 'unspecified', data: 'unspecified', audience: '', mainTask: '', prohibitions: '', task: null, density: null, device: null, quality: [] },
    roles: [], pages: {}, components: {}, shared: {}, actions: {}, dataSources: {}, capabilities: {}, decisions: {}, archive: [],
    noEngineConfirmed: false, counters: { P: 0, C: 0, A: 0, D: 0, S: 0, K: 0, X: 0, R: 0 },
    uiPassed: null, purposeDone: false, reviewAck: null, extensions: {},
  }
}

/** Definisi berlaku: milik lokal atau definisi bersama yang dirujuk. */
export interface Effective { purpose: string; states: Record<string, string>; actionIds: string[]; dataRefs: string[]; shared: SharedDefinition | null }
export function effective(p: Project, c: Component): Effective {
  const s = c.definitionRef ? p.shared[c.definitionRef] : undefined
  if (s) return { purpose: s.purpose, states: s.states, actionIds: s.actions, dataRefs: s.dataRefs, shared: s }
  return { purpose: c.purpose, states: c.states, actionIds: c.actionIds, dataRefs: c.dataRefs, shared: null }
}

export const pageComponents = (p: Project, pageId: string): Component[] =>
  (p.pages[pageId]?.componentOrder ?? []).map((id) => p.components[id]).filter((c): c is Component => c !== undefined)
export const activeComponents = (p: Project, pageId: string): Component[] => pageComponents(p, pageId).filter((c) => c.active)

export interface ActiveAction { action: Action; component: Component; pageId: string }
export function activeActions(p: Project): ActiveAction[] {
  const out: ActiveAction[] = []
  for (const pageId of p.pageOrder) {
    for (const component of activeComponents(p, pageId)) {
      for (const id of effective(p, component).actionIds) {
        const action = p.actions[id]
        if (action) out.push({ action, component, pageId })
      }
    }
  }
  return out
}
export function uniqueActiveActions(p: Project): Action[] {
  const seen = new Set<string>()
  return activeActions(p).filter(({ action }) => !seen.has(action.id) && seen.add(action.id)).map((x) => x.action)
}

export interface Gap { path: string; message: string; actionId?: string }

/** Kekurangan bentuk pada satu aksi. */
export function actionGaps(a: Action, pageId: string): Gap[] {
  const out: Gap[] = []
  const need = (path: string, v: string, label: string) => {
    if (isBlank(v)) out.push({ path, message: `Isi ${label}.`, actionId: a.id })
    else if (codePoints(v.trim()) > LIMITS.free) out.push({ path, message: `${label} melebihi ${LIMITS.free} karakter.`, actionId: a.id })
  }
  const def = ACTION_KINDS[a.kind]
  need('label', a.label, 'nama tindakan')
  need('trigger', a.trigger, 'pemicu')
  need('success', a.success, 'hasil jika berhasil')
  if (a.canFail) {
    need('failure', a.failure, 'pesan jika gagal')
    need('recovery', a.recovery, 'cara memulihkan')
  }
  const t = a.target
  if (def.target === 'url' && (t.type !== 'url' || !safeHttpsUrl(t.url))) out.push({ path: 'target', message: 'Isi alamat luar yang diawali https://.', actionId: a.id })
  if (t.type === 'page' && t.pageId === pageId && isBlank(a.guards)) out.push({ path: 'guards', message: 'Tautan ke halaman yang sama harus menyebut perubahan bagian atau keadaannya.', actionId: a.id })
  return out
}

/** Kekurangan isi pada komponen. Kosong berarti lengkap. */
export function componentGaps(p: Project, c: Component): Gap[] {
  const e = effective(p, c)
  const contract = KIND_CONTRACTS[c.kind]
  const out: Gap[] = []
  if (isBlank(e.purpose)) out.push({ path: 'purpose', message: 'Tulis untuk apa bagian ini.' })
  else if (!withinLimit(e.purpose, LIMITS.free)) out.push({ path: 'purpose', message: `Fungsi melebihi ${LIMITS.free} karakter.` })
  for (const f of contract.fields) {
    const v = e.states[f.key] ?? ''
    if (f.required && isBlank(v)) out.push({ path: `states.${f.key}`, message: `Isi “${f.label}”.` })
    else if (codePoints(v.trim()) > LIMITS.free) out.push({ path: `states.${f.key}`, message: `“${f.label}” melebihi ${LIMITS.free} karakter.` })
  }
  if (contract.needsAction && e.actionIds.length === 0) out.push({ path: 'actions', message: c.kind === 'nav' ? 'Tambahkan item menu beserta tujuannya.' : 'Tambahkan tindakan.' })
  for (const id of e.actionIds) {
    const a = p.actions[id]
    if (a) out.push(...actionGaps(a, c.pageId))
  }
  return out
}

export function pageProgress(p: Project, pageId: string): { done: number; total: number } | null {
  const page = p.pages[pageId]
  if (!page?.templateRef) return null
  const list = activeComponents(p, pageId)
  return { done: list.filter((c) => componentGaps(p, c).length === 0).length, total: list.length }
}

/** Fakta yang memengaruhi kontrak UI. Nama proyek dan pilihan engine tidak termasuk. */
export function uiFingerprint(p: Project): string {
  return fingerprint({
    purpose: p.purpose, order: p.pageOrder, start: p.startPageId, profile: p.profile, roles: p.roles, pages: p.pages, components: p.components, shared: p.shared,
    actions: Object.fromEntries(Object.entries(p.actions).map(([k, v]) => [k, { ...v, capabilityIds: [] }])),
  })
}

/** Fakta substantif yang diakui pemilik saat memeriksa kesesuaian dengan tujuan. */
export function reviewFingerprint(p: Project): string {
  return fingerprint({ ui: uiFingerprint(p), constraints: p.targetConstraints, data: p.dataSources, capabilities: Object.values(p.capabilities).filter((c) => c.active), none: p.noEngineConfirmed })
}

export type Stage = 'purpose' | 'pages' | 'engines' | 'review' | 'ready'

export function duplicateName(p: Project, name: string, exceptId?: string): boolean {
  const k = nameKey(name)
  return p.pageOrder.some((id) => id !== exceptId && nameKey(p.pages[id]?.name ?? '') === k)
}

/** Memeriksa invariant relasi. Dipakai saat impor, setelah kompilasi dan dalam tes properti. */
export function invariantErrors(p: Project): string[] {
  const e: string[] = []
  const has = (m: Record<string, unknown>, id: string) => Object.hasOwn(m, id)
  if (new Set(p.pageOrder).size !== p.pageOrder.length) e.push('pageOrder memuat halaman ganda')
  if (p.pageOrder.length !== Object.keys(p.pages).length || p.pageOrder.some((id) => !has(p.pages, id))) e.push('pageOrder tidak cocok dengan pages')
  if (p.startPageId !== null && !has(p.pages, p.startPageId)) e.push('startPageId tidak dikenal')
  for (const m of ['pages', 'components', 'shared', 'actions', 'dataSources', 'capabilities', 'decisions'] as const) {
    for (const [k, v] of Object.entries(p[m])) if (v.id !== k) e.push(`${m}.${k} memiliki id berbeda`)
  }
  const keys = new Set<string>()
  for (const v of [...Object.values(p.pages), ...Object.values(p.components), ...Object.values(p.actions), ...Object.values(p.shared), ...Object.values(p.decisions), ...Object.values(p.dataSources), ...Object.values(p.capabilities)]) {
    if (keys.has(v.key)) e.push(`kunci ganda ${v.key}`)
    keys.add(v.key)
  }
  const owned = new Set<string>()
  for (const id of p.pageOrder) {
    const page = p.pages[id]
    if (!page) continue
    const slots = new Set<string>()
    for (const cid of page.componentOrder) {
      const c = p.components[cid]
      if (!c || c.pageId !== id) { e.push(`komponen ${cid} tidak dimiliki halaman ${id}`); continue }
      if (owned.has(cid)) e.push(`komponen ${cid} muncul dua kali`)
      owned.add(cid)
      if (slots.has(c.slotKey)) e.push(`slot ganda ${c.slotKey} pada ${page.key}`)
      slots.add(c.slotKey)
    }
    for (const r of page.roleIds) if (!p.roles.some((x) => x.id === r)) e.push(`peran tidak dikenal pada ${page.key}`)
  }
  for (const c of Object.values(p.components)) {
    if (!owned.has(c.id)) e.push(`komponen yatim ${c.id}`)
    if (c.definitionRef && !has(p.shared, c.definitionRef)) e.push(`definisi bersama hilang pada ${c.key}`)
    for (const a of c.actionIds) if (p.actions[a]?.componentId !== c.id) e.push(`pemilik aksi ${a} tidak cocok`)
    for (const d of c.dataRefs) if (!has(p.dataSources, d)) e.push(`sumber data hilang pada ${c.key}`)
  }
  for (const s of Object.values(p.shared)) {
    for (const a of s.actions) if (p.actions[a]?.sharedId !== s.id) e.push(`pemilik aksi ${a} tidak cocok`)
    for (const d of s.dataRefs) if (!has(p.dataSources, d)) e.push(`sumber data hilang pada ${s.key}`)
  }
  for (const a of Object.values(p.actions)) {
    if ((a.componentId === null) === (a.sharedId === null)) e.push(`aksi ${a.key} harus punya tepat satu pemilik`)
    const list = a.componentId ? p.components[a.componentId]?.actionIds : a.sharedId ? p.shared[a.sharedId]?.actions : undefined
    if (!list?.includes(a.id)) e.push(`aksi yatim ${a.key}`)
    for (const k of a.capabilityIds) if (!p.capabilities[k]?.bindings.includes(a.id)) e.push(`tautan kemampuan satu arah pada ${a.key}`)
    for (const r of a.roleIds) if (!p.roles.some((x) => x.id === r)) e.push(`peran tidak dikenal pada ${a.key}`)
    const t = a.target
    if (t.type === 'page' && !has(p.pages, t.pageId)) e.push(`tujuan halaman hilang pada ${a.key}`)
    if (t.type === 'history' && !has(p.pages, t.fallbackPageId)) e.push(`tujuan cadangan hilang pada ${a.key}`)
    if (t.type === 'component' && !has(p.components, t.componentId)) e.push(`tujuan bagian hilang pada ${a.key}`)
  }
  for (const c of Object.values(p.capabilities)) for (const b of c.bindings) if (!p.actions[b]?.capabilityIds.includes(c.id)) e.push(`tautan aksi satu arah pada ${c.key}`)
  return e
}
