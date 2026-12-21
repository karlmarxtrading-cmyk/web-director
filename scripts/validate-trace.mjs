/** Memastikan matriks lengkap dan setiap rujukannya nyata. Tidak menentukan status. */
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const { entries } = JSON.parse(readFileSync(`${root}docs/traceability.json`, 'utf8'))
const errors = []
const ids = new Set(entries.map((e) => e.id))
if (ids.size !== entries.length) errors.push('Ada ID ganda')
const expected = { REQ: 458, AC: 332, D: 18, B: 10, F: 10, T: 24, M: 12, E: 24, R: 23, Q: 34, G: 24, GATE: 11 }
for (const [prefix, n] of Object.entries(expected)) {
  const have = entries.filter((e) => new RegExp(`^${prefix}-?\\d+$`).test(e.id)).length
  if (have !== n) errors.push(`${prefix}: ${have} dari ${n}`)
}
const text = new Map()
const read = (f) => { if (!text.has(f)) text.set(f, existsSync(root + f) ? readFileSync(root + f, 'utf8') : null); return text.get(f) }
for (const e of entries) {
  if (!['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN', 'N/A'].includes(e.status)) errors.push(`${e.id}: status ${e.status}`)
  if (e.id.startsWith('REQ') && e.status !== 'PASS' && !e.blocker) errors.push(`${e.id}: tanpa alasan`)
  for (const f of [...(e.implementation ?? []), ...(e.evidence ?? [])]) if (!existsSync(root + f)) errors.push(`${e.id}: berkas ${f} tidak ada`)
  for (const c of e.cases ?? []) { const [f, name] = c.split('#'); if (!read(f)?.includes(name)) errors.push(`${e.id}: kasus ${c} tidak ada`) }
  for (const r of [...(e.covers ?? []), ...(e.requirement ? [e.requirement] : [])]) if (!ids.has(r)) errors.push(`${e.id}: rujukan ${r} tidak ada`)
}
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1) }
console.log(`Matriks sah: ${entries.length} entri, ${text.size} berkas uji dirujuk.`)
