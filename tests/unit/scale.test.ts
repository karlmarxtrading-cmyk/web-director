import { expect, it } from 'vitest'
import { finalize } from '../../src/compiler/compile.ts'
import { applyCommand } from '../../src/domain/reducer.ts'
import { serializeBackup } from '../../src/infra/backup.ts'
import { LIMITS } from '../../src/domain/types.ts'
import { besar } from '../fixtures/besar.ts'

it('Q22 skala §8 lolos, 30 undo dan redo kembali konsisten, cadangan di bawah batas', () => {
  const b = besar()
  expect([b.p.pageOrder.length, Object.keys(b.p.components).length, Object.keys(b.p.actions).length, Object.values(b.p.capabilities).filter((c) => c.active).length]).toEqual([50, 1000, 2000, 24])
  const r = finalize(b.p)
  expect(r.ok ? [] : [r.error, r.findings.slice(0, 5).map((f) => `${f.ruleId} ${f.explanation}`)]).toEqual([])
  if (r.ok) expect(r.document.requirements.filter((x) => /^REQ-C\d+-A\d+$/.test(x.id))).toHaveLength(2000)
  expect(new TextEncoder().encode(serializeBackup(b.p)).length).toBeLessThan(LIMITS.importBytes)
  const states = [b.p]
  for (let i = 0; i < 30; i++) { b.do({ op: 'project/update', patch: { name: `Nama ${i}` } }); states.push(b.p) }
  let p = b.p
  const go = (snapshot: typeof p) => { p = applyCommand(p, { projectId: p.id, baseRevision: p.revision, seed: 'u', command: { op: 'restore', snapshot } }) }
  for (const s of [...states].reverse()) go(s)
  expect(finalize(p).ok).toBe(true)
  for (const s of states) go(s)
  expect({ ...p, revision: 0 }).toEqual({ ...b.p, revision: 0 })
})
