/** Membentuk aset dan modul turunan dari content/. Deterministik dan aman diulang. */
import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import Ajv from 'ajv/dist/2020.js'
import standalone from 'ajv/dist/standalone/index.js'
import { build } from 'esbuild'
import { optimize } from 'svgo'
import { ILLUSTRATIONS } from '../content/assets/illustrations.ts'
import { PROFILES } from '../content/catalog/profiles.ts'
import { TEMPLATES } from '../content/catalog/templates.ts'
import { backupSchema, draftSchema, finalSchema } from '../content/schemas.mjs'
import { compose } from '../src/design/compose.ts'
import { templateTokens } from '../src/design/tokens.ts'
import { parseReading, renderReading } from './reading.mjs'
import { checkSvg, idsOf } from './svg-policy.mjs'

const root = new URL('../', import.meta.url)
const at = (p) => new URL(p, root)
const sha = (b) => createHash('sha256').update(b).digest('hex')
const fail = (m) => { throw new Error(m) }

const MARK_SHA = 'b9a7722b37b9dc255b51858a44a1909067520267a15fb5da068c93deabc9a010'
const OWN = { owner: 'Pemilik UI/UX DIRECTOR', origin: 'Digambar dari kode sumber proyek ini', license: 'Hak pemilik proyek, tidak untuk didistribusikan ulang', version: 1 }

const raw = []
for (const i of ILLUSTRATIONS) raw.push({ ...i })
for (const t of TEMPLATES) {
  const tokens = templateTokens(t, PROFILES)
  for (const view of ['wide', 'narrow']) {
    const c = compose({ template: t, tokens, view })
    raw.push({ id: `${t.id}-${view}`, category: 'screen', title: `${t.name}, ${view === 'wide' ? 'layar lebar' : 'ponsel'}`, description: `${t.name}. ${view === 'wide' ? t.composition : t.mobile}`, width: c.viewBox[2], height: c.viewBox[3], svg: c.svg, slots: c.slots.length })
  }
}

await rm(at('public/assets/svg/'), { recursive: true, force: true })
await mkdir(at('public/assets/svg/'), { recursive: true })
await mkdir(at('public/assets/brand/'), { recursive: true })
await mkdir(at('src/generated/fonts/'), { recursive: true })

const manifest = []
for (const a of raw) {
  const before = checkSvg(a.svg)
  if (before.length) fail(`${a.id}: ${[...new Set(before)].join(', ')}`)
  const { data } = optimize(a.svg, { multipass: true, plugins: [{ name: 'preset-default', params: { overrides: { cleanupIds: false, collapseGroups: false, convertShapeToPath: false, mergePaths: false, removeHiddenElems: false } } }] })
  const after = checkSvg(data)
  if (after.length) fail(`${a.id} setelah optimasi: ${[...new Set(after)].join(', ')}`)
  if (idsOf(a.svg).join() !== idsOf(data).join()) fail(`${a.id}: grup berubah setelah optimasi`)
  if (!data.includes(`viewBox="0 0 ${a.width} ${a.height}"`)) fail(`${a.id}: viewBox berubah`)
  const hash = sha(data)
  const file = `assets/svg/${a.id}.${hash.slice(0, 10)}.svg`
  await writeFile(at(`public/${file}`), data)
  manifest.push({ id: a.id, file, category: a.category, title: a.title, description: a.description, width: a.width, height: a.height, bytes: Buffer.byteLength(data), sha256: hash, ...OWN })
}
if (new Set(manifest.map((m) => m.sha256)).size !== manifest.length) fail('Ada aset dengan isi yang sama')

const mark = Buffer.from((await readFile(at('content/assets/mark.webp.b64'), 'utf8')).trim(), 'base64')
if (sha(mark) !== MARK_SHA) fail('Simbol merek tidak cocok dengan checksum')
await writeFile(at('public/assets/brand/mark.webp'), mark)

const compact = manifest.map(({ id, file, category, title, description, width, height, bytes, sha256 }) => ({ id, file, category, title, description, width, height, bytes, sha256 }))
await writeFile(at('src/generated/assets.ts'), `export interface AssetEntry { id: string; file: string; category: 'hero' | 'engine' | 'state' | 'diagram' | 'screen'; title: string; description: string; width: number; height: number; bytes: number; sha256: string }\nexport const ASSETS: AssetEntry[] = ${JSON.stringify(compact)}\n`)
await writeFile(at('public/assets/manifest.json'), `${JSON.stringify({ version: 1, assets: compact.map(({ id, file, bytes, sha256 }) => ({ id, file, bytes, sha256 })) })}\n`)
await mkdir(at('docs/'), { recursive: true })
await writeFile(at('docs/asset-register.json'), `${JSON.stringify({ total: manifest.length, brand: { file: 'assets/brand/mark.webp', sha256: MARK_SHA, bytes: mark.length, origin: 'Berkas simbol dari pemilik (Lampiran B)', license: 'Hak pemilik proyek' }, assets: manifest }, null, 1)}\n`)

const ajv = new Ajv({ code: { source: true, esm: true }, allErrors: false, strict: true, strictTypes: false, strictRequired: false, inlineRefs: false, messages: false })
ajv.addSchema(draftSchema).addSchema(finalSchema).addSchema(backupSchema)
const code = standalone(ajv, { validateDraft: 'project-draft', validateFinal: 'project-final', validateBackup: 'backup' })
await writeFile(at('src/generated/validators.raw.mjs'), code)
await build({ entryPoints: [at('src/generated/validators.raw.mjs').pathname], bundle: true, format: 'esm', minify: true, outfile: at('src/generated/validators.js').pathname, logLevel: 'error' })
await rm(at('src/generated/validators.raw.mjs'))
await writeFile(at('src/generated/validators.d.ts'), `export interface SchemaError { instancePath: string; message?: string; keyword: string; params: Record<string, unknown> }\ninterface Validate { (data: unknown): boolean; errors?: SchemaError[] | null }\nexport const validateDraft: Validate\nexport const validateFinal: Validate\nexport const validateBackup: Validate\n`)
if (/new Function|eval\(/.test(await readFile(at('src/generated/validators.js'), 'utf8'))) fail('Validator memakai evaluasi dinamis')

for (const [family, weights] of [['dm-sans', [400, 500, 700]], ['space-grotesk', [500, 700]]]) {
  for (const w of weights) await cp(at(`node_modules/@fontsource/${family}/files/${family}-latin-${w}-normal.woff2`), at(`src/generated/fonts/${family}-${w}.woff2`))
}

const doc = parseReading(await readFile(at('content/reading/source.md'), 'utf8'))
if (doc.chapters.length !== 21 || doc.chapters.some((c, i) => c.no !== i + 1) || !doc.closing) fail('Naskah tidak memuat 21 bab berurutan dan penutup')
await writeFile(at('src/generated/reading.html'), renderReading(doc))
