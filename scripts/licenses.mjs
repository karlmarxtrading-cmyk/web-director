/** Menyusun pemberitahuan lisensi untuk semua yang ikut dikirim ke browser. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const SHIPPED = ['react', 'react-dom', 'scheduler', 'zustand', 'dexie', 'ajv', 'fast-deep-equal', '@fontsource/dm-sans', '@fontsource/space-grotesk']
const out = SHIPPED.map((name) => {
  const dir = new URL(`node_modules/${name}/`, root)
  const p = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'))
  const file = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f))
  if (!file || !existsSync(new URL(file, dir))) throw new Error(`Lisensi ${name} tidak ditemukan`)
  return `${name} ${p.version} (${p.license})\n${'='.repeat(60)}\n${readFileSync(new URL(file, dir), 'utf8').trim()}\n`
})
writeFileSync(new URL('public/licenses.txt', root), `Perangkat lunak dan huruf pihak ketiga dalam UI/UX DIRECTOR\n\n${out.join('\n\n')}`)
