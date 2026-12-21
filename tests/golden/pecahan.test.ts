import { readFileSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { finalize } from '../../src/compiler/compile.ts'
import { pecahan } from '../fixtures/pecahan.ts'

const file = new URL('pecahan.prd', import.meta.url)

it('dokumen §12 sama persis dengan golden dan deterministik', () => {
  const a = finalize(pecahan().p)
  const b = finalize(pecahan().p)
  if (!a.ok || !b.ok) throw new Error(JSON.stringify(a, null, 1))
  expect(a.document.text).toBe(b.document.text)
  // Perbarui golden hanya sesudah membaca selisihnya: UPDATE_GOLDEN=1 npm run test:golden
  if (process.env['UPDATE_GOLDEN']) writeFileSync(file, a.document.text)
  expect(a.document.text).toBe(readFileSync(file, 'utf8'))
})
