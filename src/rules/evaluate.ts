import { catalog, RULE_INDEX } from '../catalog/index.ts'
import { layout } from '../design/compose.ts'
import { failingPairs } from '../design/tokens.ts'
import type { Tokens } from '../design/types.ts'
import { ACTION_KINDS } from '../domain/kinds.ts'
import { activeActions, activeComponents, componentGaps, duplicateName, invariantErrors, pageComponents, reviewFingerprint } from '../domain/project.ts'
import { canonical, codePoints, fingerprint, isBlank, withinLimit } from '../domain/text.ts'
import { LIMITS } from '../domain/types.ts'
import type { Action, Capability, Component, Decision, Finding, Page, Project, Remedy, Severity } from '../domain/types.ts'
import { audiences, canFinish, edges, intended, reachable } from './graph.ts'
import { activeCapabilities, alternatives, byEngine, dependsOf, engineOf, missingFields, needsNetwork, offlineExceptions, OFFLINE_BEHAVIOR, persistentStorage, satisfied, test } from './resolver.ts'

export type CheckStage = 'purpose' | 'pages' | 'engines'
export interface CheckContext {
  /** ID desain yang asetnya diketahui rusak pada sesi ini. */
  brokenAssets?: readonly string[]
}

const EXTRA: Record<string, { title: string; severity: Severity; phase: number }> = {
  BENTUK: { title: 'Isian belum lengkap', severity: 'block', phase: 1 },
  DEP: { title: 'Kemampuan memerlukan kemampuan lain', severity: 'block', phase: 4 },
}

export const pageTokens = (p: Project, page: Page): Tokens | null => (p.profile ? { ...p.profile.tokens, ...page.tokenOverrides?.tokens } : null)

export function pageExtras(p: Project, page: Page) {
  return pageComponents(p, page.id).filter((c) => c.custom && c.active).map((c) => ({ key: c.slotKey, name: c.label, anchor: c.custom?.anchor ?? '', position: c.custom?.position ?? ('after' as const) }))
}
/** Area desain yang tidak dipakai, baik dikeluarkan maupun belum pernah diaktifkan. */
export function removedSlots(p: Project, page: Page): string[] {
  const on = new Set(pageComponents(p, page.id).filter((c) => c.active).map((c) => c.slotKey))
  return (catalog.template(page.templateRef)?.slots ?? []).filter((s) => !on.has(s.key)).map((s) => s.key)
}

export interface EvaluationResult {
  findings: Finding[]
  /** Keputusan yang masalahnya sudah hilang dan layak diarsipkan. */
  obsoleteDecisions: string[]
  /** Keputusan aktif yang benar-benar menjawab temuan saat ini. */
  liveDecisions: string[]
}

interface Draft {
  rule: string
  ids: string[]
  path?: string
  why?: string
  remedies?: Remedy[]
  stage: CheckStage
  facts?: unknown
  title?: string
  severity?: Severity
  /** Dapat diakui lewat keputusan beralasan. */
  decidable?: { chosen: string }
}

export function evaluate(p: Project, stage: CheckStage, ctx: CheckContext = {}): EvaluationResult {
  const drafts: Draft[] = []
  const add = (d: Draft) => void drafts.push(d)

  checkForm(p, add)
  checkReferences(p, add, ctx)
  checkReach(p, add)
  checkQuality(p, add)
  if (stage === 'engines') {
    checkCapabilities(p, add)
    checkLimits(p, add)
    checkScope(p, add)
  }
  const roots = suppress(p, drafts)
  const pageRank = new Map(p.pageOrder.map((id, i) => [id, i]))
  const position = (ids: string[]): [number, number] => {
    for (const id of ids) {
      if (pageRank.has(id)) return [pageRank.get(id) as number, -1]
      const c = p.components[id] ?? ownerOf(p, p.actions[id])
      if (c) return [pageRank.get(c.pageId) ?? 9998, p.pages[c.pageId]?.componentOrder.indexOf(c.id) ?? 0]
    }
    return [9999, 0]
  }

  const obsoleteDecisions: string[] = []
  const liveDecisions: string[] = []
  const decisions = Object.values(p.decisions).filter((d) => d.status === 'active')
  const matched = new Set<string>()
  const seen = new Set<string>()
  const findings: Finding[] = []
  for (const d of roots) {
    const meta = RULE_INDEX.get(d.rule) ?? EXTRA[d.rule]
    if (!meta) continue
    const facts = fingerprint({ rule: d.rule, ids: [...d.ids].sort(), path: d.path ?? '', facts: d.facts ?? null })
    const id = fingerprint({ rule: d.rule, ids: d.ids, path: d.path ?? '' })
    if (seen.has(id)) continue
    seen.add(id)
    const remedies = [...(d.remedies ?? [])]
    if (d.decidable) {
      remedies.push({ label: d.decidable.chosen, decision: { chosen: d.decidable.chosen, reason: '' } })
      const prior = decisions.find((x) => x.ruleId === d.rule && canonical([...x.affectedIds].sort()) === canonical([...d.ids].sort()))
      if (prior) {
        matched.add(prior.id)
        if (prior.inputFingerprint === facts) { liveDecisions.push(prior.id); continue }
        findings.push(finding({ ...d, rule: 'R18', why: `Keputusan ${prior.key} (${prior.chosen}) dibuat saat faktanya berbeda. ${d.why ?? meta.title}` }, RULE_INDEX.get('R18') as typeof meta, facts, fingerprint({ r18: prior.id }), remedies, d.rule))
        continue
      }
    }
    findings.push(finding(d, meta, facts, id, remedies))
  }
  // Keputusan yang mencatat perubahan konfigurasi tetap berlaku selama konfigurasi itu masih ada.
  for (const x of decisions) {
    if (matched.has(x.id)) continue
    if (stage !== 'engines' && !['R14', 'R15'].includes(x.ruleId)) { liveDecisions.push(x.id); continue }
    if (stillApplies(p, x)) liveDecisions.push(x.id)
    else obsoleteDecisions.push(x.id)
  }
  const rank: Record<Severity, number> = { block: 0, review: 1, suggest: 2 }
  const keyed = findings.map((f) => ({ f, pos: position(f.entityIds) }))
  keyed.sort((a, b) => rank[a.f.severity] - rank[b.f.severity] || a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1] || cmp(a.f.ruleId, b.f.ruleId) || cmp(a.f.fieldPath, b.f.fieldPath) || cmp(a.f.id, b.f.id))
  return { findings: keyed.map((k) => k.f), obsoleteDecisions, liveDecisions }
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

function finding(d: Draft, meta: { title: string; severity: Severity; phase: number; explanation?: string }, facts: string, id: string, remedies: Remedy[], decides?: string): Finding {
  return {
    id, ruleId: d.rule, severity: d.rule === 'R18' ? 'review' : (d.severity ?? meta.severity), phase: meta.phase, entityIds: d.ids, fieldPath: d.path ?? '', title: d.rule === 'R18' ? meta.title : (d.title ?? meta.title),
    explanation: d.why ?? meta.explanation ?? meta.title, remedies, fingerprint: facts, stage: d.stage, ...(decides ? { decides } : {}),
  }
}

/** Fakta penentu keputusan resolusi. Isian deskriptif lain tidak membuat keputusan usang. */
export function capabilityFacts(p: Project, ids: readonly string[]): string {
  const pick = (c: Capability) => {
    const n = engineOf(c).network?.key
    return Object.fromEntries(Object.entries(c.config).filter(([k]) => k === n || k.startsWith('offline.') || ['mode', 'exceptions', 'required', 'whenClosed', 'basis', 'structured', 'provides'].includes(k)))
  }
  return fingerprint([p.targetConstraints.account, p.targetConstraints.data, ...ids.map((id) => { const c = p.capabilities[id]; return c?.active ? { e: c.engineRef, c: pick(c) } : null })])
}
function stillApplies(p: Project, d: Decision): boolean {
  if (['R14', 'R15', 'R18'].includes(d.ruleId)) return false
  return d.affectedIds.length > 0 && capabilityFacts(p, d.affectedIds) === d.inputFingerprint
}

const ownerOf = (p: Project, a: Action | undefined): Component | undefined => {
  if (!a) return undefined
  if (a.componentId) return p.components[a.componentId]
  return Object.values(p.components).filter((c) => c.definitionRef === a.sharedId).sort((x, y) => cmp(x.key, y.key))[0]
}

type Add = (d: Draft) => void

// ───────── fase 1: bentuk ─────────
function checkForm(p: Project, add: Add): void {
  const purpose = p.purpose.trim()
  if (purpose === '') add({ rule: 'R01', ids: [], path: 'purpose', stage: 'purpose', why: 'Tulis dulu apa yang ingin dibuat.' })
  else if (codePoints(purpose) > LIMITS.purpose) add({ rule: 'R01', ids: [], path: 'purpose', stage: 'purpose', why: `Tujuan melebihi ${LIMITS.purpose} karakter. Isinya tetap tersimpan sebagai draf.` })
  if (!p.startPageId || !p.pages[p.startPageId]) add({ rule: 'R01', ids: [], path: 'startPageId', stage: 'pages', why: p.pageOrder.length === 0 ? 'Buat halaman pertama dan pilih desainnya.' : 'Pilih satu halaman awal.' })
  const form = (ids: string[], path: string, why: string) => add({ rule: 'BENTUK', ids, path, why, stage: 'pages' })
  for (const id of p.pageOrder) {
    const page = p.pages[id]
    if (!page) continue
    if (isBlank(page.name)) form([id], 'name', 'Beri nama halaman.')
    else if (!withinLimit(page.name, LIMITS.pageName)) form([id], 'name', `Nama halaman melebihi ${LIMITS.pageName} karakter.`)
    else if (duplicateName(p, page.name, id)) form([id], 'name', `Nama “${page.name.trim()}” dipakai lebih dari satu halaman.`)
    if (!page.templateRef) form([id], 'template', 'Pilih satu desain untuk halaman ini.')
    else if (activeComponents(p, id).length === 0) form([id], 'template', 'Aktifkan sedikitnya satu bagian.')
    if (page.entryMode === 'external' && isBlank(page.entryNote)) form([id], 'entryNote', 'Jelaskan dari mana orang masuk, misalnya tautan undangan.')
    if (page.terminal && isBlank(page.terminalNote)) form([id], 'terminalNote', 'Tulis petunjuk keluar untuk halaman akhir.')
    for (const c of activeComponents(p, id)) {
      if (isBlank(c.label)) form([c.id], 'label', 'Beri nama bagian ini.')
      for (const g of componentGaps(p, c)) {
        if (g.path === 'purpose' || g.path === 'actions') add({ rule: 'R02', ids: [c.id], path: g.path, why: `${c.label}: ${g.message}`, stage: 'pages' })
        else form(g.actionId ? [g.actionId, c.id] : [c.id], g.path, `${c.label}: ${g.message}`)
      }
    }
  }
}

// ───────── fase 2: referensi ─────────
function checkReferences(p: Project, add: Add, ctx: CheckContext): void {
  for (const e of invariantErrors(p)) add({ rule: 'R21', ids: [], path: e, why: `Struktur proyek: ${e}.`, stage: 'pages' })
  if (p.catalogVersion !== catalog.version) add({ rule: 'R21', ids: [], path: 'catalogVersion', why: `Proyek memakai katalog ${p.catalogVersion}, sedangkan yang tersedia ${catalog.version}.`, stage: 'pages' })
  for (const id of p.pageOrder) {
    const page = p.pages[id]
    if (!page?.templateRef) continue
    const t = catalog.template(page.templateRef)
    if (!t) { add({ rule: 'R21', ids: [id], path: 'template', why: `Desain ${page.templateRef.id} versi ${page.templateRef.version} tidak ada di katalog.`, stage: 'pages' }); continue }
    if (ctx.brokenAssets?.includes(t.id)) add({ rule: 'R21', ids: [id], path: 'asset', why: `Gambar desain ${t.id} tidak lolos pemeriksaan. Coba muat lagi.`, stage: 'pages' })
    const slots = new Map(t.slots.map((s) => [s.key, s]))
    for (const c of pageComponents(p, id)) if (!c.custom && slots.get(c.slotKey)?.kind !== c.kind) add({ rule: 'R21', ids: [c.id], path: 'slotKey', why: `Bagian ${c.key} tidak cocok dengan desain ${t.id}.`, stage: 'pages' })
    for (const view of ['wide', 'narrow'] as const) {
      try { layout({ template: t, view, removed: removedSlots(p, page), extras: pageExtras(p, page) }) } catch (e) {
        add({ rule: 'R21', ids: [id], path: `geometry.${view}`, why: `Susunan tidak dapat dihitung: ${(e as Error).message}.`, stage: 'pages' })
      }
    }
  }
  for (const c of Object.values(p.capabilities)) if (c.active && c.engineRef !== 'X' && !catalog.engine(c.engineRef)) add({ rule: 'R21', ids: [c.id], path: 'engineRef', why: `Kemampuan ${c.engineRef} tidak ada di katalog.`, stage: 'engines' })
  for (const { action: a, component: c, pageId } of activeActions(p)) {
    const def = ACTION_KINDS[a.kind]
    const bad = (why: string) => add({ rule: 'R03', ids: [a.id, c.id], path: 'target', why: `“${a.label || 'Aksi'}”: ${why}`, stage: 'pages', facts: a.target })
    if (def.target === 'page' && a.target.type !== 'page') bad('pilih halaman tujuan.')
    else if (def.target === 'history' && a.target.type !== 'history') bad('pilih halaman cadangan bila tidak ada riwayat.')
    else if (def.target === 'component') {
      const to = a.target.type === 'component' ? p.components[a.target.componentId] : undefined
      if (!to) bad('pilih bagian tujuan.')
      else if (!to.active) bad('bagian tujuan sudah dikeluarkan.')
      else if (to.pageId !== pageId) bad('bagian tujuan berada di halaman lain.')
    } else if (def.target === 'none' && a.target.type !== 'none' && !(def.optionalPage && a.target.type === 'page')) bad('jenis aksi ini tidak memakai tujuan tersebut.')
  }
}

// ───────── fase 3: keterjangkauan ─────────
function checkReach(p: Project, add: Add): void {
  if (!p.startPageId || !p.pages[p.startPageId]) return
  const list = edges(p)
  const roleName = (r: string | null) => (r === null ? '' : (p.roles.find((x) => x.id === r)?.name ?? ''))
  const reach = new Map(audiences(p).map((r) => [r, reachable(p, r, list)]))
  const finish = new Map(audiences(p).map((r) => [r, canFinish(p, r, list)]))
  for (const id of p.pageOrder) {
    const page = p.pages[id]
    if (!page) continue
    const roles = intended(p, page)
    const lost = roles.filter((r) => !reach.get(r)?.has(id))
    if (lost.length > 0) {
      const who = lost.map(roleName).filter(Boolean)
      add({ rule: 'R04', ids: [id], path: 'reach', stage: 'pages', facts: lost, why: `“${page.name || page.key}” tidak dapat dicapai${who.length ? ` oleh ${who.join(', ')}` : ' dari halaman awal'}.`, remedies: [{ label: 'Tandai sebagai titik masuk luar', commands: [{ op: 'page/update', pageId: id, patch: { entryMode: 'external' } }] }] })
    }
    if (page.mustComplete) {
      const stuck = roles.filter((r) => reach.get(r)?.has(id) && !finish.get(r)?.has(id))
      if (stuck.length > 0) {
        const who = stuck.map(roleName).filter(Boolean)
        add({ rule: 'R05', ids: [id], path: 'finish', stage: 'pages', facts: stuck, why: `Dari “${page.name || page.key}” belum ada jalur ke halaman akhir${who.length ? ` untuk ${who.join(', ')}` : ''}.`, remedies: [{ label: 'Alur ini tidak wajib diselesaikan', commands: [{ op: 'page/update', pageId: id, patch: { mustComplete: false } }] }] })
      }
    }
  }
}

// ───────── fase 6: kualitas ─────────
function checkQuality(p: Project, add: Add): void {
  const needsProfile = p.pageOrder.some((id) => p.pages[id]?.templateRef)
  if (needsProfile && !p.profile) add({ rule: 'BENTUK', ids: [], path: 'profile', why: 'Pilih arah visual proyek.', stage: 'pages' })
  if (p.profile) for (const f of failingPairs(p.profile.tokens)) add({ rule: 'R15', ids: [], path: `profile.${f.label}`, stage: 'pages', facts: f, why: `${f.label}: ${f.fg} pada ${f.bg} hanya ${f.ratio.toFixed(2)}:1. Minimal 4,5:1.` })
  if (p.profile?.tokens.textBackground === 'image') add({ rule: 'R15', ids: [], path: 'profile.image', stage: 'pages', severity: 'review', facts: p.profile.tokens, title: 'Teks di atas gambar perlu diperiksa', why: 'Kontras teks di atas gambar tidak dapat diukur otomatis. Periksa bagian paling terang dan paling gelap.', remedies: [{ label: 'Pakai latar polos', commands: [{ op: 'profile/set', profile: { ...p.profile, tokens: { ...p.profile.tokens, textBackground: 'solid' } } }] }], decidable: { chosen: 'Sudah diperiksa manual' } })
  for (const id of p.pageOrder) {
    const page = p.pages[id]
    if (!page) continue
    const o = page.tokenOverrides
    if (o && p.profile && Object.keys(o.tokens).length > 0) {
      const inherit: Remedy = { label: 'Ikuti gaya proyek', commands: [{ op: 'page/update', pageId: id, patch: { tokenOverrides: null } }] }
      add({ rule: 'R14', ids: [id], path: 'tokens', stage: 'pages', facts: o.tokens, why: `“${page.name || page.key}” mengganti ${Object.keys(o.tokens).length} token gaya proyek.`, remedies: [inherit], decidable: { chosen: 'Pertahankan pengecualian halaman' } })
      const t = pageTokens(p, page)
      const base = new Set(failingPairs(p.profile.tokens).map((x) => x.label))
      if (t) for (const f of failingPairs(t)) if (!base.has(f.label)) add({ rule: 'R15', ids: [id], path: `tokens.${f.label}`, stage: 'pages', facts: f, why: `${f.label} pada “${page.name || page.key}”: ${f.ratio.toFixed(2)}:1. Minimal 4,5:1.`, remedies: [inherit] })
      if (t?.textBackground === 'image' && p.profile.tokens.textBackground !== 'image') add({ rule: 'R15', ids: [id], path: 'tokens.image', severity: 'review', stage: 'pages', facts: t, title: 'Teks di atas gambar perlu diperiksa', why: `Periksa kontras teks di atas gambar pada “${page.name || page.key}” secara manual.`, remedies: [inherit], decidable: { chosen: 'Sudah diperiksa manual' } })
    }
    const t = catalog.template(page.templateRef)
    const task = page.task ?? null
    if (t && task && t.task !== task) {
      const alt = catalog.templates.filter((x) => x.task === task).map((x) => `${x.id} ${x.name}`)
      add({ rule: 'R20', ids: [id], path: 'task', stage: 'pages', facts: [task, t.id], why: `${t.name} dibuat untuk tugas lain. Alternatif: ${alt.join(' atau ')}.` })
    }
  }
  for (const { action: a, component: c } of activeActions(p)) {
    if (!a.destructive) continue
    if (a.safety === 'none' || (a.safety === 'undo' && isBlank(a.recovery))) add({ rule: 'R16', ids: [a.id, c.id], path: 'safety', stage: 'pages', facts: [a.safety, a.recovery], why: `“${a.label || 'Aksi'}” ${a.safety === 'undo' ? 'memakai undo tetapi cara memulihkannya belum ditulis.' : 'merusak data dan belum punya pengaman.'}`, remedies: [{ label: 'Minta konfirmasi', commands: [{ op: 'action/update', actionId: a.id, patch: { safety: 'confirm' } }] }] })
  }
}

// ───────── fase 1, 4: kemampuan dan dependensi ─────────
function checkCapabilities(p: Project, add: Add): void {
  const caps = activeCapabilities(p)
  if (caps.length === 0 && !p.noEngineConfirmed) add({ rule: 'BENTUK', ids: [], path: 'engines', stage: 'engines', title: 'Kemampuan belum dipilih', why: 'Pilih kemampuan yang diperlukan atau nyatakan tidak memerlukan engine tambahan.', remedies: [{ label: 'Tidak memerlukan engine tambahan', commands: [{ op: 'project/update', patch: { noEngineConfirmed: true } }] }] })
  for (const c of caps) {
    const e = engineOf(c)
    if (c.engineRef === 'X' && isBlank(c.name)) add({ rule: 'BENTUK', ids: [c.id], path: 'name', stage: 'engines', why: 'Beri nama kemampuan khusus.' })
    for (const f of missingFields(c)) add({ rule: f.rule ?? 'BENTUK', ids: [c.id], path: `config.${f.key}`, stage: 'engines', why: `${c.name}: isi “${f.label}”.`, ...(f.rule === 'R17' ? { remedies: [{ label: 'Jalankan saat aplikasi dibuka', commands: [{ op: 'capability/update', capabilityId: c.id, patch: { config: { whenClosed: 'no' } } }] }] } : {}) })
    for (const [k, v] of Object.entries(c.config)) if (codePoints(v.trim()) > LIMITS.free) add({ rule: 'BENTUK', ids: [c.id], path: `config.${k}`, stage: 'engines', why: `${c.name}: isian melebihi ${LIMITS.free} karakter.` })
    dependsOf(c).forEach((d, i) => {
      if (satisfied(d.need, p)) return
      const options = alternatives(d.need)
      const remedies: Remedy[] = options.map((alt) => ({
        label: `Aktifkan ${alt.map((l) => catalog.engine(l.requires)?.name ?? l.requires).join(' dan ')}`,
        commands: alt.map((l) => {
          const own = Object.values(p.capabilities).find((k) => k.engineRef === l.requires)
          const only = l.with?.in.length === 1 ? { [l.with.key]: l.with.in[0] as string } : undefined
          return { op: 'capability/add' as const, engineRef: l.requires, origin: 'suggested' as const, name: own?.name ?? catalog.engine(l.requires)?.name ?? l.requires, ...(only ? { config: only } : {}) }
        }),
      }))
      add({ rule: d.rule ?? 'DEP', ids: [c.id], path: `depends.${i}`, stage: 'engines', facts: d.need, why: `${c.name}: ${d.reason}${options.length > 1 ? ' Pilih salah satu.' : ''}`, remedies })
    })
    for (const x of e.excludes) if (byEngine(p, x.engine)) add({ rule: 'DEP', ids: [c.id], path: `excludes.${x.engine}`, stage: 'engines', why: `${c.name}: ${x.reason}` })
  }
  for (const { action: a, component: c } of activeActions(p)) {
    if (a.permanent && !persistentStorage(p)) add({ rule: 'R10', ids: [a.id, c.id], path: 'permanent', stage: 'engines', why: `“${a.label || 'Aksi'}” menyimpan permanen. ${byEngine(p, 'E21')?.config['location'] === 'session' ? 'Penyimpanan sesi hilang saat aplikasi ditutup.' : 'Tempat penyimpanannya belum ada.'}`, remedies: [{ label: 'Simpan di perangkat ini', commands: [{ op: 'capability/add', engineRef: 'E21', origin: 'suggested', name: 'Tempat menyimpan', config: { location: 'local' }, linkTo: a.id }] }, { label: 'Tidak perlu permanen', commands: [{ op: 'action/update', actionId: a.id, patch: { permanent: false } }] }] })
    const any = ACTION_KINDS[a.kind].anyOf
    if (any.length === 0) continue
    const linked = a.capabilityIds.map((id) => p.capabilities[id]).filter((k): k is Capability => !!k?.active)
    if (linked.some((k) => any.includes(k.engineRef) || k.engineRef === 'X')) continue
    add({ rule: 'R12', ids: [a.id, c.id], path: 'capabilityIds', stage: 'engines', facts: any, why: `“${a.label || 'Aksi'}” (${ACTION_KINDS[a.kind].name.toLowerCase()}) belum terhubung ke ${any.map((x) => catalog.engine(x)?.name ?? 'Kemampuan khusus').join(' atau ')}.`, remedies: any.filter((x) => x !== 'X').map((x) => ({ label: `Hubungkan ${catalog.engine(x)?.name ?? x}`, commands: [{ op: 'capability/add' as const, engineRef: x, origin: 'suggested' as const, name: catalog.engine(x)?.name ?? x, linkTo: a.id }] })) })
  }
  const e18 = byEngine(p, 'E18')
  if (e18 && test({ config: ['E18', 'mode'], in: ['partial'] }, p)) {
    const ex = offlineExceptions(e18)
    const incomplete = ex.filter((k) => !(OFFLINE_BEHAVIOR[e18.config[`offline.${k}`] ?? '']))
    if (ex.length === 0) add({ rule: 'R22', ids: [e18.id], path: 'config.exceptions', stage: 'engines', why: 'Sebutkan kemampuan mana yang boleh memerlukan jaringan.', remedies: [{ label: 'Jadikan luring penuh', commands: [{ op: 'capability/update', capabilityId: e18.id, patch: { config: { mode: 'full' } } }] }] })
    for (const k of incomplete) add({ rule: 'R22', ids: [e18.id], path: `config.offline.${k}`, stage: 'engines', why: `Tentukan apa yang terjadi pada ${capName(p, k)} saat jaringan putus.` })
    if (ex.length > 0 && isBlank(e18.config['offlineMessage'] ?? '')) add({ rule: 'R22', ids: [e18.id], path: 'config.offlineMessage', stage: 'engines', why: 'Tulis pesan yang dilihat orang saat jaringan putus.' })
  }
}

const capName = (p: Project, key: string): string => activeCapabilities(p).find((c) => c.key === key)?.name ?? key

// ───────── fase 5: larangan ─────────
function checkLimits(p: Project, add: Add): void {
  const e18 = byEngine(p, 'E18')
  const remote = activeCapabilities(p).filter(needsNetwork)
  if (e18 && ['full', 'partial'].includes(e18.config['mode'] ?? '')) {
    const ex = offlineExceptions(e18)
    for (const c of remote) {
      if (ex.includes(c.key)) continue
      const pay = c.engineRef === 'E08'
      const remedies: Remedy[] = [{
        label: pay ? 'Latihan tetap luring, pembayaran hanya saat online' : `Kecualikan ${c.name} dari cakupan luring`,
        commands: [{ op: 'capability/update', capabilityId: e18.id, patch: { config: { mode: 'partial', exceptions: [...ex, c.key].sort().join(','), [`offline.${c.key}`]: pay ? 'batal' : 'tunda', ...(isBlank(e18.config['offlineMessage'] ?? '') ? { offlineMessage: `${c.name} memerlukan internet. Pekerjaan lain tetap bisa dilanjutkan.` } : {}) } } }],
      }]
      const n = engineOf(c).network
      const local = engineOf(c).fields.find((f) => f.key === n?.key)?.options?.find(([v]) => !n?.in.includes(v) && v !== 'session')
      if (n && local) remedies.push({ label: pay ? 'Catat pembayaran secara manual' : `Ubah menjadi: ${local[1]}`, commands: [{ op: 'capability/update', capabilityId: c.id, patch: { config: { [n.key]: local[0] } } }] })
      remedies.push({ label: `Lepaskan ${c.name}`, commands: [{ op: 'capability/toggle', capabilityId: c.id, active: false }] })
      add({ rule: pay ? 'R07' : 'R08', ids: [e18.id, c.id], path: 'offline', stage: 'engines', facts: [e18.config['mode'], ex, c.config], why: `${e18.name} (${e18.config['mode'] === 'full' ? 'penuh' : 'sebagian'}) tidak mengecualikan ${c.name}, yang memerlukan jaringan.`, remedies })
    }
  }
  if (p.targetConstraints.data === 'device-only') for (const c of remote) add({ rule: 'R09', ids: [c.id], path: 'network', stage: 'engines', facts: c.config, why: `Data dibatasi di perangkat, tetapi ${c.name} mengirimkannya keluar.`, remedies: [{ label: `Lepaskan ${c.name}`, commands: [{ op: 'capability/toggle', capabilityId: c.id, active: false }] }, { label: 'Izinkan data dikirim ke layanan', commands: [{ op: 'constraints/update', patch: { data: 'services-allowed' } }] }] })
  const e01 = byEngine(p, 'E01')
  const r23 = RULE_INDEX.get('R23')?.when
  if (e01 && r23 && test(r23, p)) add({ rule: 'R23', ids: [e01.id], path: 'config.required', stage: 'engines', facts: [p.targetConstraints.account, e01.config['required']], remedies: [{ label: `Lepaskan ${e01.name}`, commands: [{ op: 'capability/toggle', capabilityId: e01.id, active: false }] }, { label: 'Jadikan login opsional', commands: [{ op: 'capability/update', capabilityId: e01.id, patch: { config: { required: 'optional' } } }] }, { label: 'Izinkan akun', commands: [{ op: 'constraints/update', patch: { account: 'allowed' } }] }] })
}

// ───────── fase 7: tinjauan manusia ─────────
function checkScope(p: Project, add: Add): void {
  const live = new Set(activeActions(p).map((x) => x.action.id))
  for (const c of activeCapabilities(p)) {
    if (c.scope === 'actions' && !c.bindings.some((b) => live.has(b))) add({ rule: 'R13', ids: [c.id], path: 'scope', stage: 'engines', facts: c.bindings, why: `${c.name} belum terhubung ke aksi mana pun.`, remedies: [{ label: 'Berlaku untuk seluruh aplikasi', commands: [{ op: 'capability/update', capabilityId: c.id, patch: { scope: 'global' } }] }, { label: `Lepaskan ${c.name}`, commands: [{ op: 'capability/toggle', capabilityId: c.id, active: false }] }] })
    if (c.scope === 'global' && !withinLimit(c.globalReason, LIMITS.free)) add({ rule: 'R13', ids: [c.id], path: 'globalReason', stage: 'engines', why: `Tulis alasan ${c.name} berlaku untuk seluruh aplikasi.` })
  }
  const now = reviewFingerprint(p)
  if (p.reviewAck !== now) add({ rule: 'R19', ids: [], path: 'review', stage: 'engines', facts: now })
}

/** Menyembunyikan gejala yang akar masalahnya sudah dilaporkan. */
function suppress(p: Project, list: Draft[]): Draft[] {
  const has = (rule: string, id: string | undefined, path?: string) => id !== undefined && list.some((d) => d.rule === rule && d.ids.includes(id) && (path === undefined || d.path === path))
  const noStart = list.some((d) => d.rule === 'R01' && d.path === 'startPageId')
  const brokenLinks = new Set(list.filter((d) => d.rule === 'R03').map((d) => p.components[d.ids[1] ?? '']?.pageId))
  return list.filter((d) => {
    if (d.rule === 'R12' && has('R10', d.ids[0])) return false
    if ((d.rule === 'R04' || d.rule === 'R05') && (noStart || brokenLinks.size > 0)) return false
    if (d.rule === 'R05' && has('R04', d.ids[0])) return false
    if (d.rule === 'R13' && d.path === 'scope' && list.some((x) => ['R12', 'R10'].includes(x.rule) && offers(x, p.capabilities[d.ids[0] ?? '']))) return false
    if (d.rule === 'BENTUK' && d.path?.startsWith('config.') && has('R23', d.ids[0])) return false
    if (d.rule === 'BENTUK' && d.path === 'engines' && list.some((x) => x.rule === 'R12' || x.rule === 'R10')) return false
    if (d.rule === 'R14' && has('R15', d.ids[0]) && list.some((x) => x.rule === 'R15' && x.ids.includes(d.ids[0] ?? '') && x.severity !== 'review')) return false
    if (d.rule === 'R19' && list.some((x) => x !== d && x.rule !== 'R20')) return false
    if (d.rule === 'R20' && has('R21', d.ids[0])) return false
    return true
  })
}
const offers = (d: Draft, c: Capability | undefined): boolean => !!c && (d.remedies ?? []).some((r) => r.commands?.some((k) => k.op === 'capability/add' && k.engineRef === c.engineRef))

export const blocking = (list: readonly Finding[]): Finding[] => list.filter((f) => f.severity !== 'suggest')

export interface Recommendation { engine: string; reason: string; required: boolean }
/** Saran dan kebutuhan kemampuan. Tidak pernah diterapkan otomatis. */
export function recommendations(p: Project): Recommendation[] {
  const out = new Map<string, Recommendation>()
  const put = (r: Recommendation) => { const o = out.get(r.engine); if (!o || (r.required && !o.required)) out.set(r.engine, r) }
  const on = new Set(activeCapabilities(p).map((c) => c.engineRef))
  for (const { action: a } of activeActions(p)) {
    const any = ACTION_KINDS[a.kind].anyOf.filter((x) => x !== 'X')
    const first = any[0]
    if (first && !any.some((x) => on.has(x))) for (const x of any) put({ engine: x, required: any.length === 1, reason: `Dibutuhkan aksi “${a.label || ACTION_KINDS[a.kind].name}”${any.length > 1 ? ', atau alternatifnya' : ''}.` })
  }
  for (const c of activeCapabilities(p)) {
    for (const d of dependsOf(c)) if (!satisfied(d.need, p)) { const alt = alternatives(d.need); for (const l of alt.flat()) if (!on.has(l.requires)) put({ engine: l.requires, required: alt.length === 1, reason: `${c.name}: ${d.reason}` }) }
    for (const s of engineOf(c).suggests) if (!on.has(s)) put({ engine: s, required: false, reason: `Sering dipertimbangkan bersama ${c.name}.` })
  }
  return [...out.values()].sort((a, b) => Number(b.required) - Number(a.required) || cmp(a.engine, b.engine))
}
