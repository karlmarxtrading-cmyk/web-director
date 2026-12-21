import { ENGINES } from '../../content/catalog/engines.ts'
import { KIND_CONTRACTS } from '../../src/domain/kinds.ts'
import type { Command } from '../../src/domain/types.ts'
import { evaluate } from '../../src/rules/evaluate.ts'
import { Build, must } from './build.ts'

/** Proyek skala §8: 50 halaman, 1.000 bagian aktif, 2.000 tindakan dan seluruh katalog, lolos semua aturan. */
export function besar(pages = 50, perPage = 20): Build {
  const b = new Build('Proyek skala besar').do({ op: 'project/update', patch: { purpose: 'Menguji beban editor.', purposeDone: true } })
  for (let i = 0; i < pages; i++) b.addPage(`Halaman ${i + 1}`, `T${String((i % 24) + 1).padStart(2, '0')}`)
  for (const id of b.p.pageOrder) {
    const have = Object.values(b.p.components).filter((c) => c.pageId === id)
    const anchor = must(have[0], 'bagian').slotKey
    b.do({ op: 'batch', label: 'isi', commands: Array.from({ length: perPage - have.length }, (_, k): Command => ({ op: 'component/addCustom', pageId: id, anchor, position: 'after', kind: 'card', label: `Area ${k + 1}` })) })
  }
  const comps = Object.values(b.p.components)
  b.do({ op: 'batch', label: 'fungsi', commands: comps.map((c): Command => ({ op: 'component/update', componentId: c.id, patch: { purpose: `Fungsi ${c.key}`, states: Object.fromEntries(KIND_CONTRACTS[c.kind].fields.map((f) => [f.key, `Isi ${f.label}`])) } })) })
  b.do({ op: 'batch', label: 'aksi', commands: comps.flatMap((c): Command[] => [1, 2].map((n) => ({ op: 'action/add', componentId: c.id, kind: 'navigate', label: `Aksi ${n}` }))) })
  b.do({ op: 'batch', label: 'tujuan', commands: Object.values(b.p.actions).map((a): Command => { const at = b.p.pageOrder.indexOf(must(b.p.components[a.componentId ?? ''], 'c').pageId); return { op: 'action/update', actionId: a.id, patch: { trigger: 'Ditekan', success: 'Halaman terbuka', target: { type: 'page', pageId: must(b.p.pageOrder[(at + (a.label.endsWith('1') ? 1 : pages - 1)) % pages], 'tujuan') } } } }) })
  const first = must(Object.values(b.p.actions)[0], 'aksi').id
  for (const e of ENGINES) b.do({ op: 'capability/add', engineRef: e.id, origin: 'manual', name: e.name, linkTo: first, ...(e.id === 'E21' ? { config: { location: 'local' } } : {}) })
  for (const e of ENGINES) b.complete(e.id)
  for (let i = 0; i < 40; i++) {
    const f = evaluate(b.p, 'engines').findings.find((x) => x.severity === 'block' && x.remedies[0]?.commands)
    if (!f) break
    b.do({ op: 'batch', label: 'selesaikan', commands: f.remedies[0]?.commands ?? [] })
    for (const c of Object.values(b.p.capabilities)) if (c.active) b.complete(c.engineRef)
  }
  return b.ack()
}
