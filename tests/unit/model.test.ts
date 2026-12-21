import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { templates, profiles } from './catalog-data.ts'
import { pickTemplate, matchSlots } from '../../src/design/pick.ts'
import { compose, layout } from '../../src/design/compose.ts'
import { failingPairs, templateTokens } from '../../src/design/tokens.ts'
import { applyCommand, CommandError } from '../../src/domain/reducer.ts'
import { invariantErrors, uiFingerprint } from '../../src/domain/project.ts'
import type { Command, Project } from '../../src/domain/types.ts'
import { evaluate } from '../../src/rules/evaluate.ts'
import { canFinish, reachable } from '../../src/rules/graph.ts'
import { rankTemplates } from '../../src/rules/rank.ts'
import { Build, must } from '../fixtures/build.ts'
import { pecahan } from '../fixtures/pecahan.ts'
// @ts-expect-error skrip build ditulis dalam JavaScript
import { checkSvg, idsOf } from '../../scripts/svg-policy.mjs'

const pick = <T,>(list: readonly T[], n: number): T | undefined => (list.length ? list[n % list.length] : undefined)
/** Perintah acak yang rujukannya dipilih dari isi proyek saat itu. */
function command(p: Project, op: number, a: number, b: number): Command | null {
  const page = pick(p.pageOrder, a)
  const comp = pick(Object.values(p.components), a)
  const act = pick(Object.values(p.actions), a)
  const cap = pick(Object.values(p.capabilities), a)
  const shared = pick(Object.values(p.shared), b)
  const t = must(pick(templates, b), 't')
  switch (op % 18) {
    case 0: return { op: 'page/add', name: `Halaman ${a}`, role: 'tugas', after: page ?? null }
    case 1: return page ? pickTemplate(page, t, a % 2 ? 'all' : 'core') : null
    case 2: return page ? { op: 'page/move', pageId: page, by: b % 2 ? 1 : -1 } : null
    case 3: return page ? { op: 'page/remove', pageId: page, redirectTo: b % 2 ? (p.pageOrder.find((x) => x !== page) ?? null) : null, removeActions: b % 2 === 0, newStart: p.pageOrder.find((x) => x !== page) ?? null } : null
    case 4: return comp ? { op: 'action/add', componentId: comp.id, kind: b % 3 ? 'navigate' : 'delete', label: `Aksi ${a}` } : null
    case 5: { const to = pick(p.pageOrder, b); return act && to ? { op: 'action/update', actionId: act.id, patch: { target: { type: 'page', pageId: to } } } : null }
    case 6: return act ? { op: 'action/remove', actionId: act.id } : null
    case 7: return comp ? { op: 'shared/create', componentId: comp.id, name: `Bersama ${a}` } : null
    case 8: return comp && shared ? { op: 'shared/use', componentId: comp.id, sharedId: shared.id } : null
    case 9: return comp ? { op: 'shared/detach', componentId: comp.id } : null
    case 10: return { op: 'capability/add', engineRef: `E${String((a % 24) + 1).padStart(2, '0')}`, origin: 'manual', name: 'K' }
    case 11: return cap && pick(Object.values(p.actions), b) ? { op: 'capability/link', capabilityId: cap.id, actionId: must(pick(Object.values(p.actions), b), 'a').id, linked: a % 2 === 0 } : null
    case 12: return cap ? { op: 'capability/toggle', capabilityId: cap.id, active: b % 2 === 0 } : null
    case 13: return comp ? { op: 'component/update', componentId: comp.id, patch: { active: b % 2 === 0, purpose: `Fungsi ${b}` } } : null
    case 14: return page ? { op: 'page/duplicate', pageId: page, name: `Salinan ${a}${b}` } : null
    case 15: { const c = Object.values(p.components).find((x) => x.pageId === page && !x.custom); return page && c ? { op: 'component/addCustom', pageId: page, anchor: c.slotKey, position: b % 2 ? 'before' : 'after', kind: 'card', label: `Khusus ${a}` } : null }
    case 16: { const d = Object.keys(p.dataSources)[0]; return d ? { op: 'data/remove', dataId: d } : { op: 'data/add', name: `Data ${a}` } }
    default: return page ? { op: 'page/start', pageId: page } : null
  }
}
const steps = fc.array(fc.tuple(fc.nat(17), fc.nat(40), fc.nat(40)), { maxLength: 60 })

describe('reducer', () => {
  it('urutan edit acak menjaga invarian, ID tetap, revisi naik satu dan undo kembali tepat', () => fc.assert(fc.property(steps, (list) => {
    let p = new Build().p
    list.forEach(([op, a, b], i) => {
      const c = command(p, op, a, b)
      if (!c) return
      const before = JSON.stringify(p)
      let next: Project
      try { next = applyCommand(p, { projectId: p.id, baseRevision: p.revision, seed: `q${i}_`, command: c }) } catch (e) { if (!(e instanceof CommandError)) throw e; expect(JSON.stringify(p)).toBe(before); return }
      expect(JSON.stringify(p)).toBe(before)
      expect(invariantErrors(next)).toEqual([])
      expect(next.revision).toBe(next === p ? p.revision : p.revision + 1)
      const back = applyCommand(next, { projectId: p.id, baseRevision: next.revision, seed: `u${i}_`, command: { op: 'restore', snapshot: p } })
      if (next !== p) { const strip = ({ revision: _, counters: __, ...r }: Project) => r; expect(strip(back)).toEqual(strip(p)); expect(back.revision).toBe(next.revision + 1) }
      p = next
    })
    evaluate(p, 'engines')
  }), { numRuns: 250 }))
  it('perintah dari revisi lama ditolak', () => { const p = pecahan().p; expect(() => applyCommand(p, { projectId: p.id, baseRevision: p.revision - 1, seed: 'a', command: { op: 'page/add', name: 'x', role: 'tugas' } })).toThrow(CommandError) })
  it('Q04: navigasi bersama di tiga halaman lalu satu dipisahkan', () => {
    const b = new Build()
    for (const n of ['Satu', 'Dua', 'Tiga']) b.addPage(n, 'T08', 'all')
    const nav = (k: string) => must(Object.values(b.p.components).find((c) => c.pageId === b.page(k).id && c.kind === 'nav'), 'nav')
    b.do({ op: 'action/add', componentId: nav('P001').id, kind: 'navigate', label: 'Ke dua' })
    b.do({ op: 'action/update', actionId: must(Object.values(b.p.actions)[0], 'a').id, patch: { target: { type: 'page', pageId: b.page('P002').id } } }, { op: 'shared/create', componentId: nav('P001').id, name: 'Menu' })
    const s = must(Object.values(b.p.shared)[0], 's').id
    b.do({ op: 'shared/use', componentId: nav('P002').id, sharedId: s }, { op: 'shared/use', componentId: nav('P003').id, sharedId: s }, { op: 'shared/detach', componentId: nav('P003').id })
    expect([nav('P001').definitionRef, nav('P002').definitionRef, nav('P003').definitionRef]).toEqual([s, s, null])
    expect(nav('P003').actionIds.map((id) => b.p.actions[id]?.target)).toEqual([{ type: 'page', pageId: b.page('P002').id }])
    b.do({ op: 'component/update', componentId: nav('P001').id, patch: { purpose: 'Baru' } })
    expect(b.p.shared[s]?.purpose).toBe('Baru')
    expect(nav('P003').purpose).not.toBe('Baru')
  })
  it('Q05: ganti nama dan urutan tidak mengubah tujuan, hapus ditolak tanpa keputusan', () => {
    const b = pecahan()
    const id = b.page('P002').id
    b.do({ op: 'page/update', pageId: id, patch: { name: 'Nama lain' } }, { op: 'page/move', pageId: id, by: -1 })
    expect(b.action('A002').target).toEqual({ type: 'page', pageId: id })
    const before = b.p
    expect(() => b.do({ op: 'page/remove', pageId: id, redirectTo: null, removeActions: false, newStart: null })).toThrow(CommandError)
    expect(b.p).toBe(before)
  })
  it('nama proyek tidak membatalkan pemeriksaan UI', () => { const b = pecahan(); const f = uiFingerprint(b.p); b.do({ op: 'project/update', patch: { name: 'Lain' } }); expect(uiFingerprint(b.p)).toBe(f) })
})

describe('graf halaman', () => {
  /** Peramban graf pembanding yang ditulis terpisah: titik tetap atas matriks. */
  it('keterjangkauan dan penyelesaian cocok dengan pembanding', () => fc.assert(fc.property(fc.integer({ min: 1, max: 7 }), fc.array(fc.tuple(fc.nat(6), fc.nat(6)), { maxLength: 14 }), fc.array(fc.nat(6), { maxLength: 3 }), (n, links, ends) => {
    const b = new Build()
    for (let i = 0; i < n; i++) b.addPage(`H${i}`, 'T09', 'all')
    const ids = b.p.pageOrder
    const real = links.filter(([x, y]) => x < n && y < n)
    for (const [x, y] of real) {
      const c = must(Object.values(b.p.components).find((k) => k.pageId === ids[x]), 'c')
      const seen = new Set(Object.keys(b.p.actions))
      b.do({ op: 'action/add', componentId: c.id, kind: 'navigate', label: 'x' })
      const a = must(Object.keys(b.p.actions).find((k) => !seen.has(k)), 'a')
      b.do({ op: 'action/update', actionId: a, patch: { target: { type: 'page', pageId: must(ids[y], 'y') } } })
    }
    const fin = new Set(ends.filter((x) => x < n))
    for (const x of fin) b.do({ op: 'page/update', pageId: must(ids[x], 'x'), patch: { terminal: true, terminalNote: 'x' } })
    const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j || real.some(([x, y]) => x === i && y === j)))
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (m[i]?.[k] && m[k]?.[j]) (m[i] as boolean[])[j] = true
    expect([...reachable(b.p, null)].sort()).toEqual(ids.filter((_, j) => m[0]?.[j]).sort())
    expect([...canFinish(b.p, null)].sort()).toEqual(ids.filter((_, i) => [...fin].some((j) => m[i]?.[j])).sort())
  }), { numRuns: 120 }))
  it('Q06: peran tanpa akses ke halaman tugas ditandai', () => {
    const b = pecahan().do({ op: 'role/add', name: 'Guru' }, { op: 'role/add', name: 'Siswa' })
    const guru = must(b.p.roles[0], 'guru').id
    const siswa = must(b.p.roles[1], 'siswa').id
    b.do({ op: 'action/update', actionId: b.action('A002').id, patch: { roleIds: [guru] } })
    expect(evaluate(b.p, 'pages').findings.filter((f) => f.ruleId === 'R04').map((f) => f.explanation)).toEqual([expect.stringContaining('Siswa')])
    b.do({ op: 'page/update', pageId: b.page('P002').id, patch: { roleIds: [guru] } })
    expect(evaluate(b.p, 'pages').findings.filter((f) => f.ruleId === 'R04')).toEqual([])
    expect(siswa).not.toBe(guru)
  })
})

describe('desain', () => {
  it('24 desain, dua per tugas, kontras contoh memenuhi 4,5:1', () => {
    expect(templates).toHaveLength(24)
    const per = new Map<string, number>()
    for (const t of templates) { per.set(t.task, (per.get(t.task) ?? 0) + 1); expect(failingPairs(templateTokens(t, profiles))).toEqual([]) }
    expect([...per.values()]).toEqual(Array(12).fill(2))
  })
  it.each(templates.map((t) => [t.id, t] as const))('%s: geometri, aturan SVG dan area khusus', (_, t) => {
    for (const view of ['wide', 'narrow'] as const) {
      const optional = t.slots.filter((s) => s.optional).map((s) => s.key)
      const first = must(t.slots.find((s) => !s.optional), 'inti').key
      for (const [removed, extras] of [[[], []], [optional, []], [[], [{ key: 'tambah', name: '<b>Area & uji</b>', anchor: first, position: 'before' as const }, { key: 'tambah2', name: 'Akhir', anchor: first, position: 'after' as const }]]] as const) {
        const c = compose({ template: t, tokens: templateTokens(t, profiles), view, removed: [...removed], extras: [...extras] })
        expect(checkSvg(c.svg)).toEqual([])
        const [, , W, H] = c.viewBox
        const keys = [...t.slots.map((s) => s.key).filter((k) => !(removed as readonly string[]).includes(k)), ...extras.map((x) => x.key)]
        expect(c.slots.map((s) => s.key).sort()).toEqual(keys.sort())
        expect(new Set(c.slots.map((s) => s.number)).size).toBe(keys.length)
        for (const s of c.slots) { const [x, y, w, h] = s.rect; expect(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= W + 0.5 && y + h <= H + 0.5).toBe(true) }
        for (const k of keys) expect(idsOf(c.svg).some((id: string) => id.includes(k))).toBe(true)
        for (const [i, a] of c.slots.entries()) for (const z of c.slots.slice(i + 1)) { const [ax, ay, aw, ah] = a.rect; const [bx, by, bw, bh] = z.rect; expect(Math.min(ax + aw, bx + bw) - Math.max(ax, bx) > 1 && Math.min(ay + ah, by + bh) - Math.max(ay, by) > 1).toBe(false) }
      }
    }
  })
  it('komposisi sama untuk masukan sama, titik nomor sama dengan geometri', () => {
    const t = must(templates[7], 'T08')
    const o = { template: t, tokens: templateTokens(t, profiles), view: 'wide' as const }
    expect(compose(o).svg).toBe(compose(o).svg)
    expect(compose(o).slots).toEqual(layout(o).slots)
  })
  it('Q03: dua kandidat pemetaan meminta pilihan', () => {
    const t = must(templates.find((x) => x.slots.filter((s) => s.kind === 'card').length >= 1), 't')
    const target = must(t.slots.find((s) => s.kind === 'card'), 'slot')
    const old = [{ slotKey: 'lama-a', kind: 'card' as const, label: 'A', filled: true, actionKinds: [] }, { slotKey: 'lama-b', kind: 'card' as const, label: 'B', filled: true, actionKinds: [] }]
    const m = must(matchSlots(old, t).find((x) => x.to === target.key), 'm')
    expect([m.ambiguous, m.chosen, m.candidates.length]).toEqual([true, null, 2])
  })
  it('§12: T08 ke T07 mencocokkan filter dan kartu, A002 tetap ke P002', () => {
    const b = pecahan()
    const list = Object.values(b.p.components).filter((c) => c.pageId === b.page('P001').id).map((c) => ({ slotKey: c.slotKey, kind: c.kind, label: c.label, filled: true, actionKinds: c.actionIds.map((x) => b.p.actions[x]?.kind ?? 'display') }))
    const t = must(templates.find((x) => x.id === 'T07'), 'T07')
    const map = Object.fromEntries(matchSlots(list, t).filter((m) => m.chosen).map((m) => [m.to, m.chosen as string]))
    expect(Object.values(map).sort()).toEqual(list.map((x) => x.slotKey).sort())
    b.do(pickTemplate(b.page('P001').id, t, 'core', map))
    expect(b.action('A002').target).toEqual({ type: 'page', pageId: b.page('P002').id })
    expect(b.comp('C002').purpose).toBe('Membuka soal yang dipilih siswa.')
  })
  it('peringkat stabil dan tidak menyembunyikan desain', () => {
    const r = rankTemplates({ task: 'latihan', density: null, device: 'ponsel', profile: null }, templates)
    expect(r).toHaveLength(24)
    expect(r.slice(0, 2).map((x) => x.template.task)).toEqual(['latihan', 'latihan'])
    expect(rankTemplates({ task: null, density: null, device: null, profile: null }, templates).map((x) => x.template.id)).toEqual(templates.map((x) => x.id))
    const q = { task: null, density: 'sedang' as const, device: null, profile: null }
    expect(rankTemplates(q, [...templates].reverse())).toEqual(rankTemplates(q, templates))
  })
})
