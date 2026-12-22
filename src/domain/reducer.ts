import { ACTION_KINDS } from './kinds.ts'
import { duplicateName } from './project.ts'
import { canonical } from './text.ts'
import { LIMITS } from './types.ts'
import type { Action, Command, Component, Envelope, Page, PageRole, Project, Target } from './types.ts'

export class CommandError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}
const fail = (code: string, message: string): never => { throw new CommandError(code, message) }

type Maps = 'pages' | 'components' | 'shared' | 'actions' | 'dataSources' | 'capabilities' | 'decisions'

/** Konteks tulis: salin saat menulis, sehingga bagian yang tidak berubah tetap berbagi referensi. */
class Tx {
  readonly p: Project
  private readonly seed: string
  private readonly own = new Set<string>()
  private n = 0
  constructor(base: Project, seed: string) {
    this.p = { ...base, counters: { ...base.counters } }
    this.seed = seed
  }
  id(): string {
    this.n += 1
    return `${this.seed}${this.n.toString(36).padStart(3, '0')}`
  }
  key(k: keyof Project['counters']): string {
    this.p.counters[k] += 1
    return `${k}${String(this.p.counters[k]).padStart(3, '0')}`
  }
  private map<M extends Maps>(m: M): Project[M] {
    if (!this.own.has(m)) {
      this.own.add(m)
      this.p[m] = { ...this.p[m] }
    }
    return this.p[m]
  }
  put<M extends Maps>(m: M, v: Project[M][string]): void {
    this.own.add(`${m}/${v.id}`);
    (this.map(m) as Record<string, typeof v>)[v.id] = v
  }
  edit<M extends Maps>(m: M, id: string): Project[M][string] {
    const cur = Object.hasOwn(this.p[m], id) ? this.p[m][id] : undefined
    if (!cur) return fail('missing', `Data ${m} tidak ditemukan. Muat ulang tampilan lalu coba lagi.`)
    const tag = `${m}/${id}`
    if (this.own.has(tag)) return cur as Project[M][string]
    const copy = structuredClone(cur) as Project[M][string]
    this.own.add(tag);
    (this.map(m) as Record<string, typeof copy>)[id] = copy
    return copy
  }
  drop(m: Maps, id: string): void {
    delete (this.map(m) as Record<string, unknown>)[id]
  }
}

function newAction(tx: Tx, owner: { componentId: string } | { sharedId: string }, kind: Action['kind'], label: string): Action {
  if (Object.keys(tx.p.actions).length >= LIMITS.actions) fail('limit', `Batas ${LIMITS.actions} aksi tercapai. Gabungkan aksi berulang dengan definisi bersama atau bagi proyek menjadi dua.`)
  const def = ACTION_KINDS[kind]
  const target: Target = def.target === 'url' ? { type: 'url', url: '' } : { type: 'none' }
  const a: Action = {
    id: tx.id(), key: tx.key('A'), componentId: 'componentId' in owner ? owner.componentId : null, sharedId: 'sharedId' in owner ? owner.sharedId : null,
    label, trigger: 'Ditekan atau dipilih', kind, target, guards: '', success: '', canFail: def.canFail, failure: '', recovery: '', preventDouble: def.canFail,
    destructive: kind === 'delete', safety: 'none', permanent: kind === 'save' || kind === 'create' || kind === 'update', roleIds: [], capabilityIds: [],
  }
  tx.put('actions', a)
  return a
}

function dropAction(tx: Tx, id: string): Action | null {
  const a = tx.p.actions[id]
  if (!a) return null
  for (const k of a.capabilityIds) {
    const c = tx.edit('capabilities', k)
    c.bindings = c.bindings.filter((x) => x !== id)
  }
  if (a.componentId && tx.p.components[a.componentId]) {
    const c = tx.edit('components', a.componentId)
    c.actionIds = c.actionIds.filter((x) => x !== id)
  }
  if (a.sharedId && tx.p.shared[a.sharedId]) {
    const s = tx.edit('shared', a.sharedId)
    s.actions = s.actions.filter((x) => x !== id)
  }
  tx.drop('actions', id)
  return a
}

function addPage(tx: Tx, name: string, role: PageRole, after?: string | null): Page {
  if (tx.p.pageOrder.length >= LIMITS.pages) fail('limit', `Batas ${LIMITS.pages} halaman tercapai. Hapus halaman yang tidak dipakai atau bagi proyek menjadi dua.`)
  const page: Page = {
    id: tx.id(), key: tx.key('P'), name, role, roleIds: [], task: null, templateRef: null, componentOrder: [], entryMode: 'internal', entryNote: '',
    terminal: false, terminalNote: '', mustComplete: false, tokenOverrides: null,
  }
  tx.put('pages', page)
  const order = [...tx.p.pageOrder]
  const i = after ? order.indexOf(after) : -1
  if (i >= 0) order.splice(i + 1, 0, page.id)
  else order.push(page.id)
  tx.p.pageOrder = order
  if (tx.p.startPageId === null) tx.p.startPageId = page.id
  return page
}

function addComponent(tx: Tx, pageId: string, seed: { key: string; kind: Component['kind']; name: string }, custom: Component['custom']): Component {
  if (Object.keys(tx.p.components).length >= LIMITS.components) fail('limit', `Batas ${LIMITS.components} komponen tercapai. Hapus halaman yang tidak dipakai atau bagi proyek menjadi dua.`)
  const id = tx.id()
  const key = tx.key('C')
  const c: Component = {
    id, key, pageId, slotKey: custom ? `custom.${key}` : seed.key, kind: seed.kind, label: seed.name, purpose: '', definitionRef: null, active: true,
    actionIds: [], states: {}, dataRefs: [], custom,
  }
  tx.put('components', c)
  return c
}

/** Aksi yang menuju komponen dilepas tujuannya agar tidak ada referensi yatim. */
function releaseComponentTargets(tx: Tx, componentId: string): void {
  for (const a of Object.values(tx.p.actions)) {
    if (a.target.type === 'component' && a.target.componentId === componentId) tx.edit('actions', a.id).target = { type: 'none' }
  }
}

function removeComponent(tx: Tx, componentId: string, archiveReason: string | null): void {
  const c = tx.p.components[componentId]
  if (!c) return
  const actions = c.actionIds.map((id) => tx.p.actions[id]).filter((a): a is Action => a !== undefined)
  if (archiveReason && (c.purpose || actions.length || c.definitionRef || Object.keys(c.states).length)) {
    tx.p.archive = [...tx.p.archive, { reason: archiveReason, revision: tx.p.revision, component: c, actions }].slice(-200)
  }
  for (const a of actions) dropAction(tx, a.id)
  releaseComponentTargets(tx, componentId)
  tx.drop('components', componentId)
}

function cloneActions(tx: Tx, ids: readonly string[], owner: { componentId: string } | { sharedId: string }): string[] {
  return ids.map((id) => {
    const src = tx.p.actions[id]
    if (!src) return fail('missing', 'Aksi sumber tidak ditemukan.')
    const a = newAction(tx, owner, src.kind, src.label)
    const copy: Action = { ...structuredClone(src), id: a.id, key: a.key, componentId: a.componentId, sharedId: a.sharedId }
    tx.put('actions', copy)
    for (const k of copy.capabilityIds) tx.edit('capabilities', k).bindings.push(copy.id)
    return a.id
  })
}

function assign<T extends object>(target: T, patch: Partial<T>, allowed: readonly (keyof T)[]): void {
  for (const k of Object.keys(patch) as (keyof T)[]) {
    if (!allowed.includes(k)) fail('shape', `Bidang ${String(k)} tidak dapat diubah lewat perintah ini.`)
    const v = patch[k]
    if (v !== undefined) target[k] = v as T[keyof T]
  }
}

function checkTarget(p: Project, t: Target): void {
  if (t.type === 'page' && !p.pages[t.pageId]) fail('target', 'Halaman tujuan tidak ditemukan.')
  if (t.type === 'history' && !p.pages[t.fallbackPageId]) fail('target', 'Halaman cadangan tidak ditemukan.')
  if (t.type === 'component' && !p.components[t.componentId]) fail('target', 'Bagian tujuan tidak ditemukan.')
}

function run(tx: Tx, c: Command): void {
  const p = tx.p
  switch (c.op) {
    case 'project/update':
      assign(p, c.patch, ['name', 'purpose', 'purposeDone', 'noEngineConfirmed'])
      if (c.patch.noEngineConfirmed && Object.values(p.capabilities).some((k) => k.active)) fail('exclusive', 'Lepaskan semua kemampuan aktif sebelum memilih tanpa engine tambahan.')
      return
    case 'constraints/update':
      p.targetConstraints = { ...p.targetConstraints }
      assign(p.targetConstraints, c.patch, ['account', 'data', 'audience', 'mainTask', 'prohibitions', 'task', 'density', 'device', 'quality'])
      return
    case 'profile/set':
      p.profile = structuredClone(c.profile)
      return
    case 'role/add':
      if (!c.name.trim()) fail('name', 'Tulis nama peran.')
      if (p.roles.some((r) => r.name.trim().toLowerCase() === c.name.trim().toLowerCase())) fail('name', 'Nama peran sudah dipakai.')
      p.roles = [...p.roles, { id: tx.id(), key: tx.key('R'), name: c.name }]
      return
    case 'role/remove':
      p.roles = p.roles.filter((r) => r.id !== c.roleId)
      for (const x of Object.values(p.pages)) if (x.roleIds.includes(c.roleId)) { const e = tx.edit('pages', x.id); e.roleIds = e.roleIds.filter((r) => r !== c.roleId) }
      for (const x of Object.values(p.actions)) if (x.roleIds.includes(c.roleId)) { const e = tx.edit('actions', x.id); e.roleIds = e.roleIds.filter((r) => r !== c.roleId) }
      return
    case 'page/add':
      addPage(tx, c.name, c.role, c.after)
      return
    case 'page/update':
      assign(tx.edit('pages', c.pageId), structuredClone(c.patch), ['name', 'role', 'roleIds', 'task', 'entryMode', 'entryNote', 'terminal', 'terminalNote', 'mustComplete', 'tokenOverrides'])
      return
    case 'page/start':
      if (!p.pages[c.pageId]) fail('missing', 'Halaman tidak ditemukan.')
      p.startPageId = c.pageId
      return
    case 'page/move': {
      const i = p.pageOrder.indexOf(c.pageId)
      const j = i + c.by
      if (i < 0 || j < 0 || j >= p.pageOrder.length) return
      const o = [...p.pageOrder];
      [o[i], o[j]] = [o[j] as string, o[i] as string]
      p.pageOrder = o
      return
    }
    case 'page/duplicate': {
      const src = p.pages[c.pageId] ?? fail('missing', 'Halaman tidak ditemukan.')
      if (duplicateName(p, c.name)) fail('name', 'Nama halaman sudah dipakai.')
      const page = addPage(tx, c.name, src.role, src.id)
      Object.assign(page, { ...structuredClone(src), id: page.id, key: page.key, name: c.name, componentOrder: [] })
      const remap = new Map<string, string>()
      for (const cid of src.componentOrder) {
        const s = p.components[cid]
        if (!s) continue
        const n = addComponent(tx, page.id, { key: s.slotKey, kind: s.kind, name: s.label }, s.custom ? { ...s.custom } : null)
        Object.assign(n, { purpose: s.purpose, states: { ...s.states }, active: s.active, definitionRef: s.definitionRef, dataRefs: [...s.dataRefs] })
        n.actionIds = cloneActions(tx, s.actionIds, { componentId: n.id })
        page.componentOrder.push(n.id)
        remap.set(cid, n.id)
      }
      // Tautan di dalam halaman diarahkan ke salinan pasangannya.
      for (const cid of page.componentOrder) for (const aid of p.components[cid]?.actionIds ?? []) {
        const t = p.actions[aid]?.target
        if (t?.type === 'component' && remap.has(t.componentId)) tx.edit('actions', aid).target = { type: 'component', componentId: remap.get(t.componentId) as string }
        if (t?.type === 'page' && t.pageId === src.id) tx.edit('actions', aid).target = { type: 'page', pageId: page.id }
      }
      return
    }
    case 'page/remove': {
      const page = p.pages[c.pageId] ?? fail('missing', 'Halaman tidak ditemukan.')
      if (c.redirectTo === page.id || (c.redirectTo && !p.pages[c.redirectTo])) fail('target', 'Pilih halaman pengganti yang masih ada.')
      const own = new Set(page.componentOrder)
      const inbound = Object.values(p.actions).filter((a) => !(a.componentId && own.has(a.componentId)) && pointsTo(a, page, own))
      if (inbound.length && !c.redirectTo && !c.removeActions) fail('inbound', 'Masih ada tautan menuju halaman ini. Pindahkan tujuannya atau setujui penghapusan aksinya.')
      const rest = p.pageOrder.filter((x) => x !== page.id)
      if (p.startPageId === page.id && rest.length > 0) {
        if (!c.newStart || !rest.includes(c.newStart)) fail('start', 'Pilih halaman awal pengganti.')
        p.startPageId = c.newStart
      }
      for (const a of inbound) {
        if (c.redirectTo) {
          const e = tx.edit('actions', a.id)
          e.target = e.target.type === 'history' ? { type: 'history', fallbackPageId: c.redirectTo } : { type: 'page', pageId: c.redirectTo }
          if (e.kind === 'anchor') e.kind = 'navigate'
        } else dropAction(tx, a.id)
      }
      for (const cid of [...page.componentOrder]) removeComponent(tx, cid, `Halaman ${page.key} dihapus`)
      tx.drop('pages', page.id)
      p.pageOrder = rest
      if (rest.length === 0) p.startPageId = null
      return
    }
    case 'template/set': {
      const page = tx.edit('pages', c.pageId)
      const old = page.componentOrder.map((id) => p.components[id]).filter((x): x is Component => x !== undefined)
      const customs = old.filter((x) => x.custom)
      const bySlot = new Map(old.map((x) => [x.slotKey, x]))
      const used = new Set<string>()
      const order: string[] = []
      for (const s of c.slots) {
        const from = c.mapping[s.key]
        const src = from ? bySlot.get(from) : undefined
        if (src && !used.has(src.id)) {
          if (src.kind !== s.kind) fail('mapping', `Jenis area ${s.name} tidak cocok dengan area asal.`)
          used.add(src.id)
          const e = tx.edit('components', src.id)
          e.slotKey = s.key
          if (e.label === '' ) e.label = s.name
          order.push(e.id)
        } else order.push(addComponent(tx, page.id, s, null).id)
      }
      for (const x of old) if (!used.has(x.id) && !x.custom) removeComponent(tx, x.id, `Desain ${page.key} diganti`)
      const slotKeys = new Set(c.slots.map((s) => s.key))
      for (const x of customs) {
        const e = tx.edit('components', x.id)
        if (e.custom && !slotKeys.has(e.custom.anchor)) e.custom = { anchor: c.slots[c.slots.length - 1]?.key ?? '', position: 'after' }
        order.push(e.id)
      }
      page.templateRef = { ...c.template }
      page.componentOrder = arrange(p, order, c.order)
      return
    }
    case 'slot/enable': {
      const page = tx.edit('pages', c.pageId)
      const cur = page.componentOrder.find((id) => p.components[id]?.slotKey === c.slot.key)
      if (cur) tx.edit('components', cur).active = true
      else page.componentOrder = arrange(p, [...page.componentOrder, addComponent(tx, page.id, c.slot, null).id], c.order)
      return
    }
    case 'component/update': {
      const e = tx.edit('components', c.componentId)
      const { states, ...rest } = c.patch
      if (e.definitionRef && ('purpose' in rest || 'dataRefs' in rest || states)) {
        const s = tx.edit('shared', e.definitionRef)
        if (rest.purpose !== undefined) s.purpose = rest.purpose
        if (rest.dataRefs) s.dataRefs = [...rest.dataRefs]
        if (states) s.states = { ...s.states, ...states }
        s.version += 1
        if (rest.label !== undefined) e.label = rest.label
        if (rest.active !== undefined) e.active = rest.active
        return
      }
      assign(e, rest, ['label', 'purpose', 'active', 'dataRefs'])
      if (states) e.states = { ...e.states, ...states }
      return
    }
    case 'component/addCustom': {
      const page = tx.edit('pages', c.pageId)
      if (!page.templateRef) fail('template', 'Pilih desain dasar lebih dahulu.')
      if (!page.componentOrder.some((id) => p.components[id]?.slotKey === c.anchor && !p.components[id]?.custom)) fail('anchor', 'Area acuan tidak ditemukan.')
      page.componentOrder.push(addComponent(tx, page.id, { key: '', kind: c.kind, name: c.label }, { anchor: c.anchor, position: c.position }).id)
      return
    }
    case 'component/removeCustom': {
      const x = p.components[c.componentId]
      if (!x?.custom) return void fail('custom', 'Hanya area tambahan yang dapat dihapus.')
      const page = tx.edit('pages', x.pageId)
      page.componentOrder = page.componentOrder.filter((id) => id !== x.id)
      removeComponent(tx, x.id, 'Area tambahan dihapus')
      return
    }
    case 'action/add': {
      const x = tx.edit('components', c.componentId)
      if (x.definitionRef) {
        const s = tx.edit('shared', x.definitionRef)
        s.actions.push(newAction(tx, { sharedId: s.id }, c.kind, c.label).id)
        s.version += 1
      } else x.actionIds.push(newAction(tx, { componentId: x.id }, c.kind, c.label).id)
      return
    }
    case 'action/update': {
      const a = tx.edit('actions', c.actionId)
      const patch = structuredClone(c.patch)
      if (patch.target) checkTarget(p, patch.target)
      const kindChanged = patch.kind !== undefined && patch.kind !== a.kind
      assign(a, patch, ['label', 'trigger', 'kind', 'target', 'guards', 'success', 'canFail', 'failure', 'recovery', 'preventDouble', 'destructive', 'safety', 'permanent', 'roleIds'])
      if (kindChanged) {
        const def = ACTION_KINDS[a.kind]
        if (!patch.target && a.target.type !== def.target && !(def.optionalPage && a.target.type === 'page')) a.target = def.target === 'url' ? { type: 'url', url: '' } : { type: 'none' }
        if (patch.canFail === undefined) a.canFail = def.canFail
        if (patch.preventDouble === undefined) a.preventDouble = def.canFail
        if (patch.destructive === undefined && a.kind === 'delete') a.destructive = true
        if (patch.permanent === undefined) a.permanent = a.kind === 'save' || a.kind === 'create' || a.kind === 'update'
      }
      if (a.sharedId) tx.edit('shared', a.sharedId).version += 1
      return
    }
    case 'action/remove':
      if (!dropAction(tx, c.actionId)) fail('missing', 'Aksi tidak ditemukan.')
      return
    case 'action/newPage': {
      if (duplicateName(p, c.name)) fail('name', 'Nama halaman sudah dipakai.')
      const a = tx.edit('actions', c.actionId)
      const page = addPage(tx, c.name, 'informasi')
      a.target = a.kind === 'back' ? { type: 'history', fallbackPageId: page.id } : { type: 'page', pageId: page.id }
      return
    }
    case 'shared/create': {
      const x = tx.edit('components', c.componentId)
      if (x.definitionRef) fail('shared', 'Komponen ini sudah memakai definisi bersama.')
      const s = { id: tx.id(), key: tx.key('S'), version: 1, kind: x.kind, name: c.name, purpose: x.purpose, states: { ...x.states }, actions: [...x.actionIds], dataRefs: [...x.dataRefs], scope: 'Halaman yang merujuk definisi ini' }
      tx.put('shared', s)
      for (const id of x.actionIds) { const a = tx.edit('actions', id); a.componentId = null; a.sharedId = s.id }
      Object.assign(x, { definitionRef: s.id, actionIds: [], purpose: '', states: {}, dataRefs: [] })
      return
    }
    case 'shared/use': {
      const x = tx.edit('components', c.componentId)
      const s = p.shared[c.sharedId] ?? fail('missing', 'Definisi bersama tidak ditemukan.')
      if (s.kind !== x.kind) fail('shared', 'Jenis komponen berbeda dari definisi bersama.')
      if (x.actionIds.length || x.purpose) p.archive = [...p.archive, { reason: 'Diganti definisi bersama', revision: p.revision, component: structuredClone(x), actions: x.actionIds.map((id) => p.actions[id]).filter((a): a is Action => a !== undefined) }].slice(-200)
      const old = x.definitionRef
      for (const id of [...x.actionIds]) dropAction(tx, id)
      Object.assign(x, { definitionRef: s.id, actionIds: [], purpose: '', states: {}, dataRefs: [] })
      if (old && old !== s.id) collectShared(tx, old)
      return
    }
    case 'shared/detach': {
      const x = tx.edit('components', c.componentId)
      const s = x.definitionRef ? p.shared[x.definitionRef] : undefined
      if (!s) return void fail('shared', 'Komponen ini tidak memakai definisi bersama.')
      Object.assign(x, { definitionRef: null, purpose: s.purpose, states: { ...s.states }, dataRefs: [...s.dataRefs] })
      x.actionIds = cloneActions(tx, s.actions, { componentId: x.id })
      collectShared(tx, s.id)
      return
    }
    case 'data/add':
      tx.put('dataSources', { id: tx.id(), key: tx.key('X'), name: c.name, origin: 'bundled', fields: '', sensitivity: 'public', retention: '', owner: '' })
      return
    case 'data/update':
      assign(tx.edit('dataSources', c.dataId), c.patch, ['name', 'origin', 'fields', 'sensitivity', 'retention', 'owner'])
      return
    case 'data/remove':
      for (const x of Object.values(p.components)) if (x.dataRefs.includes(c.dataId)) { const e = tx.edit('components', x.id); e.dataRefs = e.dataRefs.filter((d) => d !== c.dataId) }
      for (const x of Object.values(p.shared)) if (x.dataRefs.includes(c.dataId)) { const e = tx.edit('shared', x.id); e.dataRefs = e.dataRefs.filter((d) => d !== c.dataId) }
      tx.drop('dataSources', c.dataId)
      return
    case 'capability/add': {
      const found = c.engineRef === 'X' ? undefined : Object.values(p.capabilities).find((k) => k.engineRef === c.engineRef)
      let id = found?.id
      if (found) {
        const k = tx.edit('capabilities', found.id)
        k.active = true
        if (c.config) k.config = { ...k.config, ...c.config }
      } else {
        id = tx.id()
        tx.put('capabilities', { id, key: c.engineRef === 'X' ? tx.key('K') : c.engineRef, engineRef: c.engineRef, name: c.name, config: { ...c.config }, scope: 'actions', globalReason: '', bindings: [], origin: c.origin, active: true })
      }
      if (c.linkTo && id) run(tx, { op: 'capability/link', capabilityId: id, actionId: c.linkTo, linked: true })
      p.noEngineConfirmed = false
      return
    }
    case 'capability/update': {
      const k = tx.edit('capabilities', c.capabilityId)
      const { config, ...rest } = c.patch
      assign(k, rest, ['scope', 'globalReason', 'name'])
      if (config) k.config = { ...k.config, ...config }
      return
    }
    case 'capability/toggle':
      tx.edit('capabilities', c.capabilityId).active = c.active
      if (c.active) p.noEngineConfirmed = false
      return
    case 'capability/link': {
      const k = tx.edit('capabilities', c.capabilityId)
      const a = tx.edit('actions', c.actionId)
      k.bindings = k.bindings.filter((x) => x !== a.id)
      a.capabilityIds = a.capabilityIds.filter((x) => x !== k.id)
      if (c.linked) { k.bindings.push(a.id); a.capabilityIds.push(k.id) }
      return
    }
    case 'decision/record': {
      for (const d of Object.values(p.decisions)) {
        if (d.status === 'active' && d.ruleId === c.ruleId && canonical([...d.affectedIds].sort()) === canonical([...c.affectedIds].sort())) tx.edit('decisions', d.id).status = 'superseded'
      }
      tx.put('decisions', { id: tx.id(), key: tx.key('D'), ruleId: c.ruleId, affectedIds: [...c.affectedIds], prior: c.prior, chosen: c.chosen, reason: c.reason, inputFingerprint: c.inputFingerprint, status: 'active' })
      return
    }
    case 'decision/archive':
      tx.edit('decisions', c.decisionId).status = 'archived'
      return
    case 'stage/uiPassed':
      p.uiPassed = c.fingerprint
      return
    case 'review/ack':
      p.reviewAck = c.fingerprint
      return
    case 'batch':
      for (const x of c.commands) run(tx, x)
      return
    case 'restore': {
      const { revision, id } = p
      // Penghitung tidak pernah mundur agar kunci lama tidak dipakai ulang.
      const counters = { ...p.counters }
      for (const k of Object.keys(counters) as (keyof typeof counters)[]) counters[k] = Math.max(counters[k], c.snapshot.counters[k])
      Object.assign(p, structuredClone(c.snapshot), { id, revision, counters })
    }
  }
}

/** Urutan baca. Area tambahan mengikuti urutan pembuatannya di akhir. */
function arrange(p: Project, ids: string[], order: readonly string[]): string[] {
  const rank = (id: string) => { const i = order.indexOf(p.components[id]?.slotKey ?? ''); return i < 0 ? order.length : i }
  return ids.map((id, i) => ({ id, i })).sort((a, b) => rank(a.id) - rank(b.id) || a.i - b.i).map((x) => x.id)
}

function collectShared(tx: Tx, sharedId: string): void {
  if (Object.values(tx.p.components).some((x) => x.definitionRef === sharedId)) return
  for (const id of [...(tx.p.shared[sharedId]?.actions ?? [])]) dropAction(tx, id)
  tx.drop('shared', sharedId)
}

function pointsTo(a: Action, page: Page, own: ReadonlySet<string>): boolean {
  const t = a.target
  return (t.type === 'page' && t.pageId === page.id) || (t.type === 'history' && t.fallbackPageId === page.id) || (t.type === 'component' && own.has(t.componentId))
}

/** Dampak penghapusan halaman sebelum pengguna mengonfirmasi. */
export function pageImpact(p: Project, pageId: string): { inbound: Action[]; sharedKeys: string[]; isStart: boolean; isLast: boolean } {
  const page = p.pages[pageId]
  if (!page) return { inbound: [], sharedKeys: [], isStart: false, isLast: false }
  const own = new Set(page.componentOrder)
  return {
    inbound: Object.values(p.actions).filter((a) => !(a.componentId && own.has(a.componentId)) && pointsTo(a, page, own)),
    sharedKeys: [...new Set(page.componentOrder.map((id) => p.components[id]?.definitionRef).filter((x): x is string => !!x))].map((id) => p.shared[id]?.name ?? id),
    isStart: p.startPageId === pageId,
    isLast: p.pageOrder.length === 1,
  }
}

const semantic = (p: Project): string => canonical({ ...p, revision: 0, counters: 0 })

/** Titik masuk tunggal perubahan model. Atomik: galat berarti dokumen lama tetap utuh. */
export function applyCommand(project: Project, env: Envelope): Project {
  if (env.projectId !== project.id) fail('project', 'Perintah ditujukan untuk proyek lain.')
  if (env.baseRevision !== project.revision) fail('revision', 'Isi sudah berubah. Periksa kembali sebelum melanjutkan.')
  const tx = new Tx(project, env.seed)
  run(tx, env.command)
  if (semantic(tx.p) === semantic(project)) return project
  tx.p.revision = project.revision + 1
  return tx.p
}
