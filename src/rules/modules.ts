import { catalog } from '../catalog/index.ts'
import { layout } from '../design/compose.ts'
import { contrast, failingPairs, isHex, TEXT_PAIRS } from '../design/tokens.ts'
import type { Composition, ProfileDef, TemplateDef, Tokens, ViewName } from '../design/types.ts'
import { ACTION_KINDS, KIND_CONTRACTS } from '../domain/kinds.ts'
import { activeActions, activeComponents, componentGaps, effective } from '../domain/project.ts'
import { isBlank } from '../domain/text.ts'
import type { Action, Component, Page, Project } from '../domain/types.ts'
import { audiences, canFinish, edges, intended, reachable } from './graph.ts'
import { evaluate, pageExtras, pageTokens, removedSlots } from './evaluate.ts'
import type { CheckContext, CheckStage, EvaluationResult } from './evaluate.ts'
import { DEVICE_LABEL, rankTemplates, TASK_LABEL } from './rank.ts'
import type { Ranked, RankQuery } from './rank.ts'

/** M01: ringkasan produk dan aspek yang belum ditentukan. */
export function productUnderstanding(p: Project) {
  const c = p.targetConstraints
  const facts: [string, string][] = [
    ['Pengguna sasaran', c.audience], ['Tugas utama', c.mainTask], ['Jenis tugas', c.task ? TASK_LABEL[c.task] : ''], ['Perangkat utama', c.device ? DEVICE_LABEL[c.device] : ''], ['Kepadatan', c.density ?? ''], ['Larangan', c.prohibitions],
    ['Akun', { unspecified: '', forbidden: 'dilarang', allowed: 'boleh', required: 'diwajibkan' }[c.account]],
    ['Batas data', { unspecified: '', 'device-only': 'tidak boleh keluar perangkat', 'services-allowed': 'boleh dikirim ke layanan yang disebut' }[c.data]],
  ]
  return { purpose: p.purpose, known: facts.filter(([, v]) => !isBlank(v)), undecided: facts.filter(([, v]) => isBlank(v)).map(([k]) => k), complete: !isBlank(p.purpose) }
}

/** M02: prinsip, alasan dan batas dekorasi. Hanya dari pilihan terstruktur. */
export function designPhilosophy(p: Project) {
  if (!p.profile) return null
  const d = catalog.profile(p.profile.id)
  const c = p.targetConstraints
  const because = [c.task && `tugas utamanya ${TASK_LABEL[c.task]}`, c.device && `perangkat utamanya ${DEVICE_LABEL[c.device]}`, c.density && `kepadatan yang dipilih ${c.density}`].filter((x): x is string => !!x)
  return { principle: d.principle, reason: d.reason, because, decoration: d.decoration, rules: d.rules, good: d.good, bad: d.bad }
}

/** M03: arah global dan pengecualian halaman. */
export function artDirection(p: Project) {
  if (!p.profile) return null
  const exceptions = p.pageOrder.map((id) => p.pages[id]).filter((x): x is Page => !!x?.tokenOverrides && Object.keys(x.tokenOverrides.tokens).length > 0)
  return { profile: catalog.profile(p.profile.id) as ProfileDef, source: p.profile.source, exceptions: exceptions.map((x) => ({ page: x, tokens: x.tokenOverrides?.tokens ?? {}, reason: x.tokenOverrides?.reason ?? '' })) }
}

export interface Route { from: Page; component: Component; action: Action; to: string; back: string }
/** M04: indeks halaman, titik masuk dan tabel rute. */
export function informationArchitecture(p: Project) {
  const pages = p.pageOrder.map((id) => p.pages[id]).filter((x): x is Page => !!x)
  const name = (id: string) => `${p.pages[id]?.key ?? '?'} ${p.pages[id]?.name ?? ''}`.trim()
  const list = edges(p)
  const routes: Route[] = []
  for (const { action, component, pageId } of activeActions(p)) {
    const from = p.pages[pageId]
    const t = action.target
    if (!from || t.type === 'none') continue
    const to = t.type === 'page' ? name(t.pageId) : t.type === 'url' ? t.url : t.type === 'component' ? `${p.components[t.componentId]?.key ?? '?'} ${p.components[t.componentId]?.label ?? ''}` : `Riwayat sebelumnya, cadangan ${name(t.fallbackPageId)}`
    const back = t.type === 'page' ? (list.some((e) => e.from === t.pageId && e.to === pageId) ? `Kembali ke ${from.key}` : 'Tidak ada rute balik langsung') : t.type === 'url' ? 'Di luar aplikasi' : t.type === 'component' ? 'Tetap di halaman ini' : 'Tidak diperlukan'
    routes.push({ from, component, action, to, back })
  }
  return { start: p.startPageId ? p.pages[p.startPageId] : undefined, entries: pages.filter((x) => x.entryMode === 'external'), pages, routes }
}

/** M05: jalur sukses, pemulihan dan jalan buntu per peran. */
export function userJourney(p: Project) {
  const list = edges(p)
  return audiences(p).map((role) => {
    const seen = reachable(p, role, list)
    const finish = canFinish(p, role, list)
    const pages = p.pageOrder.filter((id) => seen.has(id))
    return {
      role, name: role ? (p.roles.find((r) => r.id === role)?.name ?? '') : 'Semua pengunjung', reachable: pages,
      unreachable: p.pageOrder.filter((id) => { const x = p.pages[id]; return x && intended(p, x).includes(role) && !seen.has(id) }),
      deadEnds: pages.filter((id) => !p.pages[id]?.terminal && !list.some((e) => e.from === id && e.to !== id)),
      canFinish: pages.filter((id) => finish.has(id)),
      recoveries: activeActions(p).filter((x) => x.action.canFail && seen.has(x.pageId)).map((x) => x.action.id),
    }
  })
}

export interface Region { component: Component; number: number; x: number; y: number; w: number; h: number; text: string }
const pct = (v: number) => Math.round(v * 100)
/** M06: geometri relatif dari sumber yang sama dengan gambar. */
export function layoutComposition(p: Project, page: Page, view: ViewName): { template: TemplateDef; composition: Composition; regions: Region[] } | null {
  const template = catalog.template(page.templateRef)
  if (!template) return null
  const composition = layout({ template, view, removed: removedSlots(p, page), extras: pageExtras(p, page) })
  const bySlot = new Map(activeComponents(p, page.id).map((c) => [c.slotKey, c]))
  const [, , W, H] = composition.viewBox
  const regions = composition.slots.flatMap((s): Region[] => {
    const component = bySlot.get(s.key)
    if (!component) return []
    const [x, y, w, h] = [s.rect[0] / W, s.rect[1] / H, s.rect[2] / W, s.rect[3] / H]
    const side = w > 0.8 ? 'selebar halaman' : x + w / 2 < 0.4 ? 'di kiri' : x + w / 2 > 0.6 ? 'di kanan' : 'di tengah'
    const level = y < 0.2 ? 'bagian atas' : y + h / 2 > 0.7 ? 'bagian bawah' : 'bagian tengah'
    return [{ component, number: s.number, x: pct(x), y: pct(y), w: pct(w), h: pct(h), text: `${side}, ${level}` }]
  })
  return { template, composition, regions }
}

/** M07: token konkret per halaman dan pasangan warna terukur. */
export function designTokens(p: Project, page?: Page): { tokens: Tokens; pairs: { label: string; ratio: number }[]; failing: ReturnType<typeof failingPairs> } | null {
  const tokens = page ? pageTokens(p, page) : (p.profile?.tokens ?? null)
  if (!tokens) return null
  const pairs = TEXT_PAIRS.map(([f, b, label]) => ({ label, ratio: isHex(String(tokens[f])) && isHex(String(tokens[b])) ? Math.floor(contrast(String(tokens[f]), String(tokens[b])) * 100) / 100 : 0 }))
  return { tokens, pairs, failing: failingPairs(tokens) }
}

/** M08: definisi komponen ber-ID beserta kekurangannya. */
export const componentSpecification = (p: Project, c: Component) => ({ component: c, contract: KIND_CONTRACTS[c.kind], definition: effective(p, c), gaps: componentGaps(p, c) })

export interface Transition { state: 'normal' | 'kosong' | 'sibuk' | 'gagal' | 'ulang'; text: string }
/** M09: perilaku tiap aksi. Kondisi yang tidak berlaku dihilangkan. */
export function interactionDesign(a: Action, states: Record<string, string>): Transition[] {
  const out: Transition[] = [{ state: 'normal', text: a.success }]
  const empty = states['empty'] ?? states['noResult']
  if (empty) out.push({ state: 'kosong', text: empty })
  if (a.preventDouble && a.canFail) out.push({ state: 'sibuk', text: 'Selama proses berjalan, pemicu tidak dapat ditekan lagi dan statusnya terlihat.' })
  if (a.canFail) out.push({ state: 'gagal', text: a.failure }, { state: 'ulang', text: a.recovery })
  return out
}

/** M10: pemeriksaan terukur dan daftar uji manual untuk aplikasi target. */
export function accessibility(p: Project) {
  const kinds = new Set(p.pageOrder.flatMap((id) => activeComponents(p, id)).map((c) => c.kind))
  const failing = [...(designTokens(p)?.failing ?? []), ...p.pageOrder.flatMap((id) => { const x = p.pages[id]; return x?.tokenOverrides ? (designTokens(p, x)?.failing ?? []) : [] })]
  const manual = ['Selesaikan tugas utama hanya dengan keyboard. Urutan fokus mengikuti urutan baca.', 'Perbesar teks 200% dan periksa lebar 320 px tanpa gulir mendatar.', 'Pastikan makna warna selalu disertai teks atau bentuk.']
  if (kinds.has('form')) manual.push('Pembaca layar menyebut label, kewajiban dan pesan kesalahan setiap isian.')
  if (kinds.has('dialog')) manual.push('Fokus masuk ke dialog, Escape membatalkan, lalu fokus kembali ke pemicu.')
  if (kinds.has('chart')) manual.push('Ringkasan teks atau tabel grafik memberi kesimpulan yang sama.')
  if (kinds.has('media')) manual.push('Teks alternatif menyampaikan tujuan media.')
  if ((p.profile?.tokens.motionMs ?? 0) > 0) manual.push('Mode gerak terbatas menghilangkan perpindahan yang tidak perlu.')
  return { failing, manual, contracts: [...kinds].sort().map((k) => ({ kind: KIND_CONTRACTS[k].name, access: KIND_CONTRACTS[k].access })) }
}

/** M11: konflik relasi, dependensi dan variasi. */
export const designConsistency = (p: Project, stage: CheckStage, ctx: CheckContext = {}): EvaluationResult => evaluate(p, stage, ctx)

/** Pengarah keputusan: aturan wajib berjalan sebelum pemeringkatan dan tidak pernah mengubah pilihan. */
export function designDecisionEngine(p: Project, stage: CheckStage, query: RankQuery, ctx: CheckContext = {}): EvaluationResult & { ranked: Ranked[] } {
  const result = designConsistency(p, stage, ctx)
  const defective = new Set(ctx.brokenAssets ?? [])
  return { ...result, ranked: rankTemplates(query, catalog.templates.filter((t) => !defective.has(t.id))) }
}

export { ACTION_KINDS }
