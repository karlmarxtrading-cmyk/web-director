import { describe, expect, it } from 'vitest'
import { backupName, jsonDepth, parseBackup, serializeBackup } from '../../src/infra/backup.ts'
import { canonical, fingerprint } from '../../src/domain/text.ts'
import { validateFinal } from '../../src/generated/validators.js'
import { finalize } from '../../src/compiler/compile.ts'
import { pecahan } from '../fixtures/pecahan.ts'

type Raw = { schemaVersion: number; catalogVersion: string; checksum: string; project: Record<string, unknown> }
const p = pecahan().p
const text = serializeBackup(p)
const edit = (f: (b: Raw) => void, reseal = true): string => { const b = JSON.parse(text) as Raw; f(b); if (reseal) b.checksum = fingerprint(canonical(b.project)); return JSON.stringify(b) }

describe('cadangan', () => {
  it('Q21: ekspor lalu impor setara dan menghasilkan PRD sama', async () => {
    const r = await parseBackup(text)
    if (r.status !== 'ok') throw new Error(r.reason)
    expect(r.project).toEqual(p)
    expect(finalize(r.project)).toEqual(finalize(p))
    expect(backupName(p)).toBe('latihan-pecahan-satu-soal.director.json')
  })
  it('proyek yang lolos juga memenuhi skema final', () => expect([validateFinal(p), validateFinal.errors]).toEqual([true, null]))
  it('dari skema 1 dimigrasikan dengan penjelasan', async () => {
    const r = await parseBackup(edit((b) => {
      b.schemaVersion = 1
      b.project['schemaVersion'] = 1
      delete b.project['archive']
      delete b.project['extensions']
      for (const a of Object.values(b.project['actions'] as Record<string, Record<string, unknown>>)) delete a['permanent']
    }))
    expect(r.status).toBe('ok')
    if (r.status === 'ok') { expect(r.migration.length).toBeGreaterThan(0); expect(r.project).toEqual(p) }
  })
  it('versi masa depan dan katalog lain hanya dapat dilihat', async () => {
    const a = await parseBackup(edit((b) => { b.schemaVersion = 99; b.project['schemaVersion'] = 99 }))
    const c = await parseBackup(edit((b) => { b.catalogVersion = '9.0.0'; b.project['catalogVersion'] = '9.0.0' }))
    expect([a.status, c.status]).toEqual(['readonly', 'readonly'])
  })
  it.each<[string, string, RegExp]>([
    ['bukan JSON', '{', /rusak/],
    ['terpotong', text.slice(0, 900), /rusak/],
    ['format asing', '{"halo":1}', /bukan cadangan/],
    ['isi diubah tanpa sidik', edit((b) => { b.project['name'] = 'Lain' }, false), /berubah atau terpotong/],
    ['kunci berbahaya', text.replace('"project": {', '"project": {"__proto__": {"x": 1},'), /terlarang/],
    ['terlalu dalam', '['.repeat(40) + ']'.repeat(40), /lebih dalam/],
    ['terlalu besar', ' '.repeat(10 * 1024 * 1024 + 1), /10 MiB/],
    ['migrasi tanpa jalur', edit((b) => { b.schemaVersion = 0; b.project['schemaVersion'] = 0 }), /Migrasi gagal|bukan cadangan/],
    ['rujukan yatim', edit((b) => { b.project['startPageId'] = 'hantu' }), /Hubungan/],
    ['bidang liar', edit((b) => { b.project['skrip'] = 'x' }), /Bentuk/],
    ['alamat aktif', edit((b) => { const a = Object.values(b.project['actions'] as Record<string, Record<string, unknown>>)[1] as Record<string, unknown>; a['kind'] = 'external'; a['target'] = { type: 'url', url: 'javascript:alert(1)' } }), /HTTPS/],
    ['konfigurasi asing', edit((b) => { const c = Object.values(b.project['capabilities'] as Record<string, { config: Record<string, string> }>)[0]; if (c) c.config['jahat'] = 'x' }), /tidak dikenal/],
  ])('Q14 %s ditolak', async (_, s, why) => {
    const r = await parseBackup(s)
    expect(r.status).toBe('rejected')
    if (r.status === 'rejected') expect(r.reason).toMatch(why)
  })
  it('kedalaman mengabaikan kurung di dalam teks', () => expect(jsonDepth('{"a":"[[[[\\"[["}')).toBe(1))
})
