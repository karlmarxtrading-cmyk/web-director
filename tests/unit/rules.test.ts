import { describe, expect, it } from 'vitest'
import { RULES } from '../../content/catalog/rules.ts'
import { applyCommand } from '../../src/domain/reducer.ts'
import { reviewFingerprint } from '../../src/domain/project.ts'
import type { Finding, Project } from '../../src/domain/types.ts'
import { capabilityFacts, evaluate } from '../../src/rules/evaluate.ts'
import { missingFields } from '../../src/rules/resolver.ts'
import { Build, must } from '../fixtures/build.ts'
import { pecahan } from '../fixtures/pecahan.ts'

const found = (b: Build, rule: string): Finding[] => evaluate(b.p, 'engines').findings.filter((f) => f.ruleId === rule)
/** Menerapkan penyelesaian ke-n seperti tombol pada daftar masalah. */
function remedy(b: Build, rule: string, n = 0): void {
  const f = must(found(b, rule)[0], rule)
  const r = must(f.remedies[n], `penyelesaian ${rule}`)
  const ids = f.entityIds
  if (r.commands) b.do({ op: 'batch', label: r.label, commands: r.commands })
  b.do({ op: 'decision/record', ruleId: f.decides ?? rule, affectedIds: r.decision ? ids : ids.filter((id) => b.p.capabilities[id]), prior: f.explanation, chosen: r.label, reason: 'Diuji', inputFingerprint: r.decision ? f.fingerprint : capabilityFacts(b.p, ids.filter((id) => b.p.capabilities[id])) })
}
const fill = (b: Build, ref: string) => { for (const f of missingFields(b.cap(ref))) b.do({ op: 'capability/update', capabilityId: b.cap(ref).id, patch: { config: { [f.key]: f.options?.[0]?.[0] ?? 'Diisi' } } }) }
const tamper = (b: Build, f: (p: Project) => void) => { const p = structuredClone(b.p); f(p); b.p = p }

type Case = { broken: (b: Build) => void; fixed: (b: Build) => void }
const page = (b: Build, key: string, patch: Extract<Parameters<Build['do']>[0], { op: 'page/update' }>['patch']) => b.do({ op: 'page/update', pageId: b.page(key).id, patch })
const act = (b: Build, key: string, patch: Extract<Parameters<Build['do']>[0], { op: 'action/update' }>['patch']) => b.do({ op: 'action/update', actionId: b.action(key).id, patch })

const CASES: Record<string, Case> = {
  R01: { broken: (b) => b.do({ op: 'project/update', patch: { purpose: ' \n ' } }), fixed: (b) => b.do({ op: 'project/update', patch: { purpose: 'Siswa berlatih.' } }) },
  R02: { broken: (b) => b.do({ op: 'component/update', componentId: b.comp('C001').id, patch: { purpose: ' ' } }), fixed: (b) => b.do({ op: 'component/update', componentId: b.comp('C001').id, patch: { purpose: 'Menyaring.' } }) },
  R03: { broken: (b) => act(b, 'A002', { target: { type: 'none' } }), fixed: (b) => act(b, 'A002', { target: { type: 'page', pageId: b.page('P002').id } }) },
  R04: { broken: (b) => act(b, 'A002', { target: { type: 'page', pageId: b.page('P001').id } }), fixed: (b) => { remedy(b, 'R04'); page(b, 'P002', { entryNote: 'Tautan undangan' }) } },
  R05: { broken: (b) => { page(b, 'P001', { terminal: false }); page(b, 'P002', { mustComplete: true }) }, fixed: (b) => page(b, 'P001', { terminal: true }) },
  R06: { broken: (b) => b.engine('E02', { basis: 'account' }, ['A003']), fixed: (b) => remedy(b, 'R06') },
  R07: { broken: (b) => b.engine('E08', { mode: 'online' }, ['A003']), fixed: (b) => remedy(b, 'R07') },
  R08: { broken: (b) => b.engine('E09', { channel: 'remote' }, ['A003']), fixed: (b) => remedy(b, 'R08') },
  R09: { broken: (b) => b.engine('E09', { channel: 'remote' }, ['A003']), fixed: (b) => remedy(b, 'R09', 1) },
  R10: { broken: (b) => act(b, 'A003', { permanent: true }), fixed: (b) => remedy(b, 'R10') },
  R11: { broken: (b) => b.engine('E14', { structured: 'yes' }, ['A003']), fixed: (b) => { while (found(b, 'R11').length) { fill(b, 'E14'); if (found(b, 'R11')[0]) remedy(b, 'R11') } } },
  R12: { broken: (b) => b.do({ op: 'capability/link', capabilityId: b.cap('E05').id, actionId: b.action('A001').id, linked: false }), fixed: (b) => remedy(b, 'R12') },
  R13: { broken: (b) => b.engine('E04', {}), fixed: (b) => { remedy(b, 'R13'); b.do({ op: 'capability/update', capabilityId: b.cap('E04').id, patch: { globalReason: 'Ada di setiap halaman' } }) } },
  R14: { broken: (b) => page(b, 'P001', { tokenOverrides: { tokens: { radius: 4 }, reason: '' } }), fixed: (b) => remedy(b, 'R14', 1) },
  R15: { broken: (b) => { const p = must(b.p.profile, 'profil'); b.do({ op: 'profile/set', profile: { ...p, tokens: { ...p.tokens, muted: '#BBBBBB' } } }) }, fixed: (b) => { const p = must(b.p.profile, 'profil'); b.do({ op: 'profile/set', profile: { ...p, tokens: { ...p.tokens, muted: '#555555' } } }) } },
  R16: { broken: (b) => act(b, 'A003', { destructive: true, safety: 'none' }), fixed: (b) => remedy(b, 'R16') },
  R17: { broken: (b) => b.engine('E23', { whenClosed: 'yes' }, ['A003']), fixed: (b) => remedy(b, 'R17') },
  R18: { broken: (b) => { page(b, 'P001', { tokenOverrides: { tokens: { radius: 4 }, reason: '' } }); remedy(b, 'R14', 1); page(b, 'P001', { tokenOverrides: { tokens: { radius: 12 }, reason: '' } }) }, fixed: (b) => remedy(b, 'R18', 1) },
  R19: { broken: (b) => b.do({ op: 'review/ack', fingerprint: null }), fixed: (b) => b.ack() },
  R20: { broken: (b) => { page(b, 'P001', { task: 'masuk' }); b.ack() }, fixed: (b) => page(b, 'P001', { task: 'koleksi' }) },
  R21: { broken: (b) => tamper(b, (p) => { const x = must(p.pages[p.pageOrder[0] ?? ''], 'P1'); x.templateRef = { id: 'T08', version: 99 } }), fixed: (b) => tamper(b, (p) => { const x = must(p.pages[p.pageOrder[0] ?? ''], 'P1'); x.templateRef = { id: 'T08', version: 1 } }) },
  R22: { broken: (b) => b.do({ op: 'capability/update', capabilityId: b.cap('E18').id, patch: { config: { mode: 'partial' } } }), fixed: (b) => b.do({ op: 'capability/update', capabilityId: b.cap('E18').id, patch: { config: { exceptions: 'E09', 'offline.E09': 'tunda', offlineMessage: 'Sedang tanpa jaringan' } } }) },
  R23: { broken: (b) => b.engine('E01', { required: 'required', identity: 'local' }, ['A003']), fixed: (b) => remedy(b, 'R23') },
}

it('kasus uji mencakup tepat 23 aturan', () => expect(Object.keys(CASES)).toEqual(RULES.map((r) => r.id)))
it('contoh §12 lolos tanpa temuan', () => expect(evaluate(pecahan().p, 'engines').findings).toEqual([]))

describe.each(Object.entries(CASES))('%s', (id, c) => {
  it('positif: proyek sah tidak memicu aturan', () => expect(found(pecahan(), id)).toEqual([]))
  it('negatif: pelanggaran memicu aturan dengan sumber, akibat dan jalan keluar', () => {
    const b = pecahan()
    c.broken(b)
    const f = found(b, id)
    expect(f.length).toBeGreaterThan(0)
    const rule = must(RULES.find((r) => r.id === id), id)
    for (const x of f) expect([x.severity, x.explanation.length > 10]).toEqual([id === 'R15' ? x.severity : rule.severity, true])
  })
  it('pemulihan: penyelesaian menghilangkan temuan', () => {
    const b = pecahan()
    c.broken(b)
    c.fixed(b)
    expect(found(b, id)).toEqual([])
  })
})

describe('gabungan', () => {
  it('Q07: menyelesaikan pembayaran tidak menghapus konflik cloud', () => {
    const b = pecahan().do({ op: 'constraints/update', patch: { data: 'services-allowed' } }).engine('E08', { mode: 'online' }, ['A003']).engine('E19', { channel: 'cloud' }, ['A003'])
    expect([found(b, 'R07').length, found(b, 'R08').length]).toEqual([1, 1])
    remedy(b, 'R07')
    expect([found(b, 'R07').length, found(b, 'R08').length]).toEqual([0, 1])
  })
  it('Q08: penyedia identitas luar memenuhi hak akses tanpa login lokal', () => {
    const b = pecahan().engine('E02', { basis: 'account' }, ['A003'])
    expect(found(b, 'R06')).toHaveLength(1)
    b.engine('E22', { provides: 'identity' }, ['A003'])
    expect(found(b, 'R06')).toEqual([])
    expect(Object.values(b.p.capabilities).some((c) => c.engineRef === 'E01')).toBe(false)
  })
  it('keputusan hanya diterima untuk aturan yang memang dapat diputuskan', () => {
    const b = pecahan()
    act(b, 'A003', { destructive: true, safety: 'none' })
    const f = must(found(b, 'R16')[0], 'R16')
    b.do({ op: 'decision/record', ruleId: 'R16', affectedIds: f.entityIds, prior: '', chosen: 'Abaikan', reason: 'x', inputFingerprint: f.fingerprint })
    expect(found(b, 'R16')).toHaveLength(1)
  })
  it('setiap perubahan isi membatalkan centang peninjauan', () => {
    const b = pecahan()
    const before = reviewFingerprint(b.p)
    act(b, 'A003', { success: 'Hasil lain' })
    expect(reviewFingerprint(b.p)).not.toBe(before)
    expect(found(b, 'R19')).toHaveLength(1)
  })
  it('hasil evaluasi deterministik dan bebas urutan objek', () => {
    const b = pecahan().engine('E08', { mode: 'online' }).engine('E09', { channel: 'remote' })
    const shuffled = structuredClone(b.p)
    shuffled.capabilities = Object.fromEntries(Object.entries(shuffled.capabilities).reverse())
    shuffled.components = Object.fromEntries(Object.entries(shuffled.components).reverse())
    expect(evaluate(shuffled, 'engines')).toEqual(evaluate(b.p, 'engines'))
  })
  it('evaluasi tidak mengubah masukan', () => {
    const p = pecahan().p
    const before = JSON.stringify(p)
    evaluate(p, 'engines')
    expect(JSON.stringify(p)).toBe(before)
    expect(applyCommand(p, { projectId: p.id, baseRevision: p.revision, seed: 'z', command: { op: 'project/update', patch: { name: p.name } } })).toBe(p)
  })
})
