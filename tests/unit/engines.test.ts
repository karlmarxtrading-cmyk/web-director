import { describe, expect, it } from 'vitest'
import { ENGINES } from '../../content/catalog/engines.ts'
import { catalog, searchEngines } from '../../src/catalog/index.ts'
import type { EngineDef } from '../../src/catalog/types.ts'
import { ACTION_KINDS } from '../../src/domain/kinds.ts'
import type { ActionKind } from '../../src/domain/types.ts'
import { finalize } from '../../src/compiler/compile.ts'
import { evaluate, recommendations } from '../../src/rules/evaluate.ts'
import { catalogDefects, missingFields, transitive } from '../../src/rules/resolver.ts'
import { Build } from '../fixtures/build.ts'
import { pecahan } from '../fixtures/pecahan.ts'

const isolated = (): Build => {
  const b = pecahan()
  for (const c of Object.values(b.p.capabilities)) if (c.engineRef === 'E18') b.do({ op: 'capability/toggle', capabilityId: c.id, active: false })
  return b.do({ op: 'constraints/update', patch: { data: 'services-allowed', account: 'allowed' } })
}
const add = (b: Build, e: EngineDef) => { if (!Object.values(b.p.capabilities).some((c) => c.engineRef === e.id && c.active)) b.do({ op: 'capability/add', engineRef: e.id, origin: 'manual', name: e.name }); return b.cap(e.id) }

it('katalog memuat E01–E24 unik tanpa cacat', () => {
  expect(ENGINES.map((e) => e.id)).toEqual(Array.from({ length: 24 }, (_, i) => `E${String(i + 1).padStart(2, '0')}`))
  expect(catalogDefects()).toEqual([])
})

describe.each(ENGINES.map((e) => [e.id, e] as const))('%s', (id, e) => {
  it('pilihan: aktif, tercatat dan tidak menyalakan kemampuan lain', () => {
    const b = new Build()
    const c = add(b, e)
    expect(c.active).toBe(true)
    expect(Object.keys(b.p.capabilities)).toHaveLength(1)
  })
  it('konfigurasi: setiap isian yang kosong ditahan, setelah lengkap tidak lagi', () => {
    const b = isolated()
    b.do({ op: 'capability/update', capabilityId: add(b, e).id, patch: { config: Object.fromEntries(e.fields.map((f) => [f.key, ''])) } })
    const paths = evaluate(b.p, 'engines').findings.filter((f) => f.entityIds.includes(b.cap(id).id) && f.fieldPath.startsWith('config.')).map((f) => f.fieldPath)
    for (const f of missingFields(b.cap(id))) expect(paths).toContain(`config.${f.key}`)
    for (let i = 0; i < 9 && missingFields(b.cap(id)).length; i++) for (const f of missingFields(b.cap(id))) b.do({ op: 'capability/update', capabilityId: b.cap(id).id, patch: { config: { [f.key]: f.options?.[0]?.[0] ?? 'Diisi' } } })
    expect(missingFields(b.cap(id))).toEqual([])
  })
  it('hubungan: dua arah dengan tindakan dan muncul di dokumen', () => {
    const b = isolated()
    const c = add(b, e)
    const a = b.action('A003')
    b.do({ op: 'capability/link', capabilityId: c.id, actionId: a.id, linked: true })
    expect(b.cap(id).bindings).toContain(a.id)
    expect(b.action('A003').capabilityIds).toContain(c.id)
    for (let i = 0; i < 24; i++) {
      for (const x of Object.values(b.p.capabilities).filter((k) => k.active)) for (const f of missingFields(x)) b.do({ op: 'capability/update', capabilityId: x.id, patch: { config: { [f.key]: f.options?.[0]?.[0] ?? 'Diisi' } } })
      const need = evaluate(b.p, 'engines').findings.find((f) => f.severity === 'block' && f.remedies.length > 0)
      if (!need) continue
      b.do({ op: 'batch', label: 'x', commands: need.remedies[0]?.commands ?? [] })
    }
    for (const x of Object.values(b.p.capabilities)) if (x.active && !x.bindings.length && x.scope === 'actions') b.do({ op: 'capability/link', capabilityId: x.id, actionId: a.id, linked: true })
    b.ack()
    const r = finalize(b.p)
    expect(r.ok ? [] : [r.error, r.findings.map((f) => `${f.ruleId} ${f.explanation}`)]).toEqual([])
    if (r.ok) expect(r.document.text).toContain(`### REQ-${id} — ${e.name}`)
  })
  it('pelepasan: hubungan putus, isian tersimpan, dokumen bersih', () => {
    const b = isolated()
    const c = add(b, e)
    const key = e.fields[0]?.key ?? ''
    const value = e.fields[0]?.options?.[0]?.[0] ?? 'Nilai lama'
    b.do({ op: 'capability/update', capabilityId: c.id, patch: { config: { [key]: value } } }, { op: 'capability/link', capabilityId: c.id, actionId: b.action('A003').id, linked: true }, { op: 'capability/toggle', capabilityId: c.id, active: false })
    expect(b.cap(id).active).toBe(false)
    expect(b.cap(id).config[key]).toBe(value)
    expect(evaluate(b.p, 'engines').findings.some((f) => f.entityIds.includes(c.id))).toBe(false)
    const r = finalize(b.ack().p)
    if (r.ok) expect(r.document.text).not.toContain(`REQ-${id} `)
  })
})

describe('graf ketergantungan (Q10)', () => {
  const fake = (id: string, need?: EngineDef['depends'][number]['need']): EngineDef => ({ ...(ENGINES[0] as EngineDef), id, depends: need ? [{ need, reason: 'uji' }] : [], suggests: [], excludes: [] })
  it('transitif berhenti pada siklus', () => {
    const loop = [fake('A', { requires: 'B' }), fake('B', { requires: 'C' }), fake('C', { requires: 'A' })]
    expect(transitive('A', loop)).toEqual(['A', 'B', 'C'])
    expect(catalogDefects(loop)).toHaveLength(3)
  })
  it('siklus dengan alternatif keluar tetap sah', () => expect(catalogDefects([fake('A', { anyOf: [{ requires: 'B' }, { requires: 'C' }] }), fake('B', { requires: 'A' }), fake('C')])).toEqual([]))
  it('alternatif ditawarkan, tidak dipilih diam-diam', () => {
    const b = isolated().engine('E03', {}, ['A003'])
    const before = Object.keys(b.p.capabilities).length
    const f = evaluate(b.p, 'engines').findings.find((x) => x.ruleId === 'DEP')
    expect(f?.remedies.length).toBeGreaterThan(1)
    expect(Object.keys(b.p.capabilities)).toHaveLength(before)
  })
})

it('setiap jenis tindakan menunjuk engine yang ada dan rekomendasi memberi alasan', () => {
  for (const k of Object.keys(ACTION_KINDS) as ActionKind[]) for (const e of ACTION_KINDS[k].anyOf) if (e !== 'X') expect(catalog.engine(e)).toBeDefined()
  const b = pecahan().do({ op: 'capability/toggle', capabilityId: pecahan().cap('E05').id, active: false })
  for (const r of recommendations(b.p)) expect(r.reason.length).toBeGreaterThan(10)
})
it('pencarian mengenali bahasa sehari-hari', () => {
  const top = (q: string) => searchEngines(q).map((e) => e.id)
  expect(top('bayar')).toContain('E08')
  expect(top('login')).toContain('E01')
  expect(top('tidak-ada-apa-apa-xyz')).toEqual([])
})
