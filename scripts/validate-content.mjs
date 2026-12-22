/** Menahan build bila katalog, naskah, aset atau skema cacat. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ENGINES } from '../content/catalog/engines.ts'
import { PROFILES } from '../content/catalog/profiles.ts'
import { RULES } from '../content/catalog/rules.ts'
import { TEMPLATES } from '../content/catalog/templates.ts'
import { ASSETS } from '../src/generated/assets.ts'
import { layout } from '../src/design/compose.ts'
import { failingPairs, templateTokens } from '../src/design/tokens.ts'
import { KIND_CONTRACTS } from '../src/domain/kinds.ts'
import { catalogDefects } from '../src/rules/resolver.ts'
import { parseReading, textOf } from './reading.mjs'
import { checkSvg } from './svg-policy.mjs'

const errors = []
const check = (ok, m) => { if (!ok) errors.push(m) }
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url))
const ids = (list, prefix, n) => check(list.map((x) => x.id).join() === Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`).join(), `ID ${prefix} tidak lengkap atau tidak urut`)

ids(TEMPLATES, 'T', 24)
ids(ENGINES, 'E', 24)
ids(RULES, 'R', 23)
check(PROFILES.length === 6, 'Harus ada enam profil')
errors.push(...catalogDefects())

for (const t of TEMPLATES) {
  check(failingPairs(templateTokens(t, PROFILES)).length === 0, `${t.id}: kontras di bawah 4,5:1`)
  check(new Set(t.slots.map((s) => s.key)).size === t.slots.length, `${t.id}: kunci bagian ganda`)
  for (const s of t.slots) check(KIND_CONTRACTS[s.kind], `${t.id}: jenis ${s.kind} tanpa kontrak`)
  for (const view of ['wide', 'narrow']) { try { layout({ template: t, view }) } catch (e) { errors.push(`${t.id} ${view}: ${e.message}`) } }
}
for (const e of ENGINES) check(e.fields.length && e.tests.success && e.tests.failure && e.limits && e.alternatives, `${e.id}: uraian belum lengkap`)

const count = (c) => ASSETS.filter((a) => a.category === c).length
check(ASSETS.length === 81 && count('hero') === 1 && count('screen') === 48 && count('engine') === 24 && count('state') === 5 && count('diagram') === 3, 'Jumlah aset tidak 81 menurut §4.2')
for (const a of ASSETS) {
  const b = read(`public/${a.file}`)
  check(createHash('sha256').update(b).digest('hex') === a.sha256, `${a.id}: checksum`)
  errors.push(...checkSvg(b.toString()).map((m) => `${a.id}: ${m}`))
}

const source = read('content/reading/source.md').toString()
const doc = parseReading(source)
check(doc.chapters.length === 21, 'Naskah harus 21 bab')
check(!/dynanca/i.test(source), 'Naskah memuat nama lama')
const html = read('src/generated/reading.html').toString()
const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, '')
const flat = plain(html)
for (const n of [...doc.preface, ...doc.chapters.flatMap((c) => c.nodes), ...doc.closing.nodes]) {
  const parts = n.type === 'table' ? n.children.flatMap((r) => r.children) : n.type === 'list' ? n.children : [n]
  for (const p of parts) { const t = textOf(p).replace(/\s+/g, ''); check(flat.includes(t), `Isi naskah hilang: ${t.slice(0, 60)}`) }
}
const have = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]).concat('tujuan'))
for (const m of html.matchAll(/href="#([^"]+)"/g)) check(have.has(m[1]), `Tautan #${m[1]} putus`)

if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`Konten sah: ${TEMPLATES.length} desain, ${ENGINES.length} engine, ${RULES.length} aturan, ${ASSETS.length} aset, ${doc.chapters.length} bab.`)
