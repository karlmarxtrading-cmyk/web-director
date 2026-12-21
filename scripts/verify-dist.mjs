/** Memeriksa isi dist terhadap daftar izin, nama merek dan anggaran ukuran. */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const errors = []
const check = (ok, m) => { if (!ok) errors.push(m) }
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.replace(/\/+/g, '/').slice(root.length)).sort()
const ALLOW = [/^index\.html$/, /^_headers$/, /^licenses\.txt$/, /^assets\/manifest\.json$/, /^assets\/brand\/mark\.webp$/, /^assets\/svg\/[A-Za-z0-9-]+\.[0-9a-f]{10}\.svg$/, /^assets\/app\/[\w.-]+-[\w-]{8}\.(js|css|woff2)$/]
for (const f of files) check(ALLOW.some((r) => r.test(f)), `Berkas di luar daftar izin: ${f}`)
const read = (f) => readFileSync(root + f)
const FORBIDDEN = [/dynanca/i, /MASTER_CONTRACT|PROJECT_MEMORY|BEGIN-PRODUCT-PRD/, /sourceMappingURL/, /AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30}|-----BEGIN [A-Z ]*PRIVATE KEY/, /<img[^>]+\.jfif/i]
for (const f of files.filter((x) => /\.(html|js|css|svg|json|txt)$|_headers$/.test(x))) { const t = read(f).toString(); for (const r of FORBIDDEN) check(!r.test(t), `${f} memuat ${r}`) }

const html = read('index.html').toString()
check(!/<script(?![^>]*\bsrc=)/.test(html), 'Ada skrip inline')
check(!/<style|\sstyle=/.test(html), 'Ada gaya inline')
check(!/\son[a-z]+=/i.test(html), 'Ada penangan peristiwa inline')
for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) if (!/^https:\/\//.test(m[1])) check(existsSync(root + m[1].replace(/^\.\//, '')), `Rujukan hilang: ${m[1]}`)
check(!/(?:src|href)="\//.test(html), 'Rujukan absolut merusak pemasangan pada subpath')
const manifest = JSON.parse(read('assets/manifest.json'))
for (const a of manifest.assets) check(createHash('sha256').update(read(a.file)).digest('hex') === a.sha256, `Checksum ${a.id}`)

const gz = (f) => gzipSync(read(f), { level: 9 }).length
const initial = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="\.\/([^"]+)"/g)].map((m) => m[1])
const js = initial.filter((f) => f.endsWith('.js')).reduce((n, f) => n + gz(f), 0)
const fonts = files.filter((f) => f.endsWith('.woff2')).reduce((n, f) => n + read(f).length, 0)
const hero = manifest.assets.find((a) => a.id === 'hero-studio')
const total = gz('index.html') + js + initial.filter((f) => f.endsWith('.css')).reduce((n, f) => n + gz(f), 0) + fonts + read('assets/brand/mark.webp').length + gz(hero.file)
const kib = (n) => Math.round((n / 1024) * 10) / 10
check(js <= 250 * 1024, `JS awal ${kib(js)} KiB melebihi 250 KiB`)
check(total <= 800 * 1024, `Muat awal ${kib(total)} KiB melebihi 800 KiB`)
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }

const inventory = files.map((f) => ({ file: f, bytes: read(f).length, sha256: createHash('sha256').update(read(f)).digest('hex') }))
const digest = createHash('sha256').update(inventory.map((x) => `${x.sha256}  ${x.file}\n`).join('')).digest('hex')
if (process.argv.includes('--write')) writeFileSync(new URL('../docs/dist-inventory.json', import.meta.url), `${JSON.stringify({ digest, initialJsKiB: kib(js), initialTotalKiB: kib(total), files: inventory }, null, 1)}\n`)
console.log(`dist sah: ${files.length} berkas, JS awal ${kib(js)} KiB gzip, muat awal ${kib(total)} KiB, sidik ${digest.slice(0, 16)}`)
