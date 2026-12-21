import { afterEach, describe, expect, it, vi } from 'vitest'
import { Saver } from '../../src/app/saver.ts'
import type { SaveState } from '../../src/app/saver.ts'
import type { ProjectRepository } from '../../src/domain/ports.ts'
import { LIMITS } from '../../src/domain/types.ts'
import type { Project } from '../../src/domain/types.ts'
import { DexieRepository } from '../../src/infra/db.ts'
import { Checker } from '../../src/infra/checker.ts'
import type { WorkerLike } from '../../src/infra/checker.ts'
import { finalize } from '../../src/compiler/compile.ts'
import { catalog } from '../../src/catalog/index.ts'
import { pecahan } from '../fixtures/pecahan.ts'

let n = 0
const open: DexieRepository[] = []
const repo = (name = `uji${++n}`) => { const r = new DexieRepository(name); open.push(r); return r }
const at = (p: Project, revision: number, name = p.name): Project => ({ ...p, revision, name })
afterEach(() => { open.splice(0).forEach((r) => r.close()); vi.useRealTimers() })

describe('repository', () => {
  it('Q12: revisi yang sudah commit pulih setelah dibuka ulang', async () => {
    const p = pecahan().p
    await repo('pulih').save(p, null)
    expect(await repo('pulih').load(p.id)).toEqual(p)
  })
  it('Q13: tab kedua dari basis sama tidak menimpa', async () => {
    const p = pecahan().p
    const [a, b] = [repo('tab'), repo('tab')]
    await a.save(at(p, 40), null)
    expect(await a.save(at(p, 41, 'Tab A'), 40)).toEqual({ status: 'saved', revision: 41 })
    expect(await b.save(at(p, 42, 'Tab B'), 40)).toEqual({ status: 'conflict', storedRevision: 41 })
    expect((await b.load(p.id) as Project).name).toBe('Tab A')
  })
  it('Q24: menghapus satu proyek membersihkan titik pulihnya dan tidak menyentuh proyek lain', async () => {
    const r = repo()
    const p = pecahan().p
    const other = { ...p, id: 'lain', name: 'Lain' }
    for (const x of [p, other]) { await r.save(x, null); await r.addCheckpoint(x, 'titik') }
    await r.remove(p.id)
    expect((await r.list()).map((x) => x.id)).toEqual(['lain'])
    expect([await r.load(p.id), await r.checkpoints(p.id)]).toEqual([undefined, []])
    expect(await r.checkpoints('lain')).toHaveLength(1)
  })
  it('hanya sepuluh titik pulih terbaru disimpan', async () => {
    let t = 0
    const r = new DexieRepository(`uji${++n}`, () => ++t)
    open.push(r)
    const p = pecahan().p
    for (let i = 1; i <= 14; i++) await r.addCheckpoint(at(p, i), `Titik ${i}`)
    const list = await r.checkpoints(p.id)
    expect(list).toHaveLength(LIMITS.checkpoints)
    expect([list[0]?.revision, list.at(-1)?.revision]).toEqual([14, 5])
  })
})

describe('antrean simpan', () => {
  const setup = (save: ProjectRepository['save']) => {
    const states: SaveState[] = []
    const s = new Saver(() => ({ save }) as ProjectRepository, (x) => states.push(x))
    s.attach('proj', null)
    return { s, states }
  }
  it('status tersimpan hanya muncul untuk revisi terakhir yang commit', async () => {
    const p = pecahan().p
    const gates: (() => void)[] = []
    const seen: number[] = []
    const { s, states } = setup((x) => new Promise((ok) => gates.push(() => { seen.push(x.revision); ok({ status: 'saved', revision: x.revision }) })))
    s.push(at(p, 1), true)
    s.push(at(p, 2), false)
    gates[0]?.()
    await vi.waitFor(() => expect(gates).toHaveLength(2))
    expect(states).not.toContain('saved')
    gates[1]?.()
    await vi.waitFor(() => expect(states.at(-1)).toBe('saved'))
    expect(seen).toEqual([1, 2])
  })
  it('ketikan digabung, paling lama 1,5 detik', async () => {
    vi.useFakeTimers()
    const saved: number[] = []
    const { s } = setup(async (x) => { saved.push(x.revision); return { status: 'saved', revision: x.revision } })
    const p = pecahan().p
    for (let i = 1; i <= 20; i++) { s.push(at(p, i), false); await vi.advanceTimersByTimeAsync(100) }
    expect(saved.length).toBeGreaterThan(0)
    expect(saved[0]).toBeLessThanOrEqual(16)
    await vi.advanceTimersByTimeAsync(400)
    expect(saved.at(-1)).toBe(20)
  })
  it('Q12: kuota penuh beralih ke memori lalu coba lagi menyimpan revisi terbaru', async () => {
    let full = true
    const saved: number[] = []
    const { s, states } = setup(async (x) => { if (full) throw new DOMException('penuh', 'QuotaExceededError'); saved.push(x.revision); return { status: 'saved', revision: x.revision } })
    const p = pecahan().p
    s.push(at(p, 1), true)
    await vi.waitFor(() => expect(states.at(-1)).toBe('memory-only'))
    expect(s.hasPending).toBe(true)
    full = false
    await s.retry(at(p, 5))
    expect([saved, states.at(-1), s.hasPending]).toEqual([[5], 'saved', false])
  })
  it('perubahan dari tab lain menghentikan penulisan', async () => {
    const save = vi.fn(async (x: Project) => ({ status: 'saved' as const, revision: x.revision }))
    const { s, states } = setup(save)
    s.external(9)
    s.push(at(pecahan().p, 10), true)
    await s.flush()
    expect(states).toEqual(['conflict'])
    expect(save).not.toHaveBeenCalled()
  })
})

describe('pemeriksa', () => {
  const p = pecahan().p
  const fake = (behave: (w: WorkerLike, m: Parameters<WorkerLike['postMessage']>[0]) => void): WorkerLike => { const w: WorkerLike = { postMessage: (m) => behave(w, m), terminate: () => undefined, onmessage: null, onerror: null }; return w }
  const reply = (m: Parameters<WorkerLike['postMessage']>[0], over = {}) => ({ data: { requestId: m.requestId, projectId: m.projectId, revision: m.revision, catalogVersion: catalog.version, result: finalize(m.project, m.ctx), ...over } }) as MessageEvent
  it('hasil worker sama dengan jalur utama', async () => {
    const a = await new Checker(() => fake((w, m) => queueMicrotask(() => w.onmessage?.(reply(m))))).run(p)
    const b = await new Checker(null).run(p)
    expect([a, b]).toEqual([{ status: 'done', via: 'worker', result: finalize(p) }, { status: 'done', via: 'main', result: finalize(p) }])
  })
  it('Q17: jawaban revisi atau permintaan lama diabaikan', async () => {
    const out = await new Checker(() => fake((w, m) => queueMicrotask(() => { w.onmessage?.(reply(m, { revision: m.revision - 1, result: { ok: false, findings: [] } })); w.onmessage?.(reply(m, { requestId: 0, result: { ok: false, findings: [] } })); w.onmessage?.(reply(m)) }))).run(p)
    expect(out.status === 'done' && out.result.ok).toBe(true)
  })
  it('worker rusak atau diam jatuh ke jalur utama', async () => {
    for (const make of [() => { throw new Error('diblokir') }, () => fake((w) => w.onerror?.({} as ErrorEvent)), () => fake(() => undefined)]) {
      const out = await new Checker(make, 20).run(p)
      expect([out.status, out.status === 'done' && out.via]).toEqual(['done', 'main'])
    }
  })
  it('pembatalan tidak menghasilkan dokumen', async () => {
    const c = new Checker(() => fake(() => undefined))
    const run = c.run(p)
    c.cancel()
    expect(await run).toEqual({ status: 'cancelled' })
  })
})
