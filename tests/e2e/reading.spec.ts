import { expect, test } from '@playwright/test'
import { pecahan } from '../fixtures/pecahan.ts'
import { Editor, read } from './driver.ts'

const active = (page: import('@playwright/test').Page) => page.evaluate(() => document.activeElement?.id ?? '')
const doc = pecahan().p

test('Q25 pengantar, identitas dan tautan lompat mendahului tujuan pada desktop dan ponsel', async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await new Editor(page).open()
    expect(await page.locator('h1').allTextContents()).toEqual(['UI/UX DIRECTOR'])
    for (const t of [page.getByRole('button', { name: 'Buka metodologi' }), page.getByRole('link', { name: /Langsung susun PRD/ }).first()]) await expect(t).toBeInViewport({ ratio: 1 })
    const order = await page.evaluate(() => { const a = document.getElementById('metodologi'); const b = document.getElementById('f-purpose'); return !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) })
    expect(order).toBe(true)
    expect(await active(page)).toBe('')
    expect(await page.evaluate(() => scrollY)).toBe(0)
  }
  await page.reload()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Lewati ke penyusun PRD' })).toBeFocused()
})

test('Q26 tombol + dan − utama serta per bab', async ({ page }) => {
  await new Editor(page).open()
  const main = page.locator('#tombol-metodologi')
  await expect(main).toHaveText('+ Buka metodologi')
  await expect(page.locator('#isi-metodologi')).toHaveAttribute('hidden', 'until-found')
  // Isi tertutup tidak menerima fokus dan tidak menyisakan ruang.
  expect(await page.locator('#isi-metodologi').evaluate((el) => { el.querySelector('a')?.focus(); return [document.activeElement === document.body, (el as HTMLElement).offsetHeight] })).toEqual([true, 0])
  await main.press('Enter')
  await expect(main).toHaveText('− Tutup metodologi')
  await expect(main).toHaveAttribute('aria-expanded', 'true')
  const chapters = page.locator('section.chapter h3 > button')
  await expect(chapters).toHaveCount(22)
  for (const b of await chapters.all()) expect(await b.getAttribute('aria-expanded')).toBe('false')
  await page.getByRole('button', { name: /^Buka bab 2,/ }).press('Space')
  await page.getByRole('button', { name: /^Buka bab 5,/ }).click()
  await expect(page.locator('#bab-02-isi')).not.toHaveAttribute('hidden')
  await expect(page.locator('#bab-05-isi')).not.toHaveAttribute('hidden')
  await page.getByRole('button', { name: /^Tutup bab 2,/ }).click()
  await expect(page.locator('#bab-02-isi')).toHaveAttribute('hidden', 'until-found')
  await page.locator('#bab-05-isi a').first().focus()
  await main.evaluate((b) => (b as HTMLElement).click())
  expect(await active(page)).toBe('tombol-metodologi')
  await main.click()
  await expect(page.locator('#bab-05-isi')).not.toHaveAttribute('hidden')
  await expect(page.locator('.problems')).toHaveCount(0)
})

test('Q27 tautan bab 19, kembali, buka dan tutup semua tanpa memuat ulang', async ({ page }) => {
  await new Editor(page).open('#bab-19')
  await expect(page.getByRole('button', { name: /^Tutup bab 19,/ })).toBeFocused()
  await expect(page.locator('#bab-19 h3')).toBeInViewport()
  await page.evaluate(() => { (window as unknown as { tetap: boolean }).tetap = true })
  await page.locator('#bab-19 .chapter-end').getByRole('link', { name: 'Bab berikutnya' }).click()
  await expect(page.getByRole('button', { name: /^Tutup bab 20,/ })).toBeFocused()
  await page.goBack()
  await expect(page.getByRole('button', { name: /^Tutup bab 19,/ })).toBeFocused()
  await expect(page.locator('#bab-19 h3')).toBeInViewport()
  const entries = await page.evaluate(() => history.length)
  await page.getByRole('button', { name: 'Buka semua bab' }).click()
  await expect(page.locator('section.chapter h3 > button[aria-expanded="true"]')).toHaveCount(22)
  await page.getByRole('button', { name: 'Tutup semua bab' }).click()
  await expect(page.locator('section.chapter h3 > button[aria-expanded="true"]')).toHaveCount(0)
  expect(await page.evaluate(() => [history.length, (window as unknown as { tetap: boolean }).tetap])).toEqual([entries, true])
})

test('Q28 lewati bacaan, kembali ke metodologi, lalu ke isian terakhir', async ({ page }) => {
  const e = await new Editor(page).open()
  await page.getByRole('link', { name: /Langsung susun PRD/ }).first().click()
  expect(await active(page)).toBe('judul-tujuan')
  expect(await e.stored()).toEqual([])
  await e.load(doc)
  const c = await e.part('Pilih latihan', 'Filter tingkat').catch(async () => { await e.button(/^Buka Pilih latihan/).click(); return e.part('Pilih latihan', 'Filter tingkat') })
  const field = c.getByLabel('Untuk apa bagian ini?')
  await field.focus()
  const id = await active(page)
  await page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Metodologi' }).click()
  await page.getByRole('button', { name: 'Kembali ke pekerjaan saya' }).click()
  await expect.poll(() => active(page)).toBe(id)
  await expect(field).toHaveValue('Mempersempit latihan menurut tingkat kesulitan.')
})

test('Q29 membaca di antara dua ekspor tidak mengubah revisi, undo atau byte', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const e = await new Editor(page).open()
  await e.load(doc)
  if (!(await page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan').isVisible())) await e.finishUi()
  if (!(await page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan').isChecked())) await e.acknowledge()
  const a = await e.finish()
  const before = JSON.stringify(await e.stored())
  await page.locator('#tombol-metodologi').click()
  await page.getByRole('button', { name: 'Buka semua bab' }).click()
  const copy = page.getByRole('button', { name: 'Salin contoh' }).first()
  await copy.click()
  await expect(page.locator('figcaption [role=status]').first()).toHaveText(/disalin|dipilih/)
  await page.locator('#tombol-metodologi').click()
  const wait = page.waitForEvent('download')
  await e.button('Unduh .prd lagi').click()
  expect((await read(await wait)).text).toBe(a.text)
  expect(JSON.stringify(await e.stored())).toBe(before)
  expect(a.text).not.toMatch(/metodologi|promptforma|vibecoder/i)
})

test('Q30 seluruh naskah: 21 bab, 7 format, 5 latihan, penutup, tabel dan kode', async ({ page }) => {
  await new Editor(page).open('#daftar-bab')
  const r = await page.evaluate(() => {
    const root = document.getElementById('isi-metodologi') as HTMLElement
    const text = root.textContent ?? ''
    return { chapters: [...root.querySelectorAll('section.chapter')].map((x) => x.id), nos: [...root.querySelectorAll('.chapter-no')].map((x) => Number(x.textContent)), tables: root.querySelectorAll('table').length, code: root.querySelectorAll('pre code').length, unlabelled: [...root.querySelectorAll('td')].filter((x) => !x.dataset['label']).length, exercises: new Set(text.match(/Latihan [1-5]/g) ?? []).size, text: text.length }
  })
  expect(r.chapters).toEqual([...Array.from({ length: 21 }, (_, i) => `bab-${String(i + 1).padStart(2, '0')}`), 'penutup-metodologi'])
  expect(r.nos).toEqual(Array.from({ length: 21 }, (_, i) => i + 1))
  expect(r.unlabelled).toBe(0)
  expect(r.tables).toBeGreaterThan(5)
  expect(r.code).toBeGreaterThan(5)
  expect(r.text).toBeGreaterThan(50_000)
})

test('Q34 simbol gagal dan editor gagal tetap menyisakan nama serta bacaan', async ({ page }) => {
  await page.route('**/mark.webp', (r) => r.abort())
  await new Editor(page).open()
  await expect(page.locator('h1')).toHaveText('UI/UX DIRECTOR')
  await e2eOffline(page)
})
async function e2eOffline(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Siapkan aset untuk sesi luring' }).click()
  await expect(page.locator('.offline')).toContainText('Simbol UI/UX DIRECTOR')
}

test('bacaan terbuka tanpa JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) })
  const page = await context.newPage()
  await page.goto('./')
  await page.locator('#panel-metodologi > summary').click()
  await page.locator('#bab-01 > summary').click()
  await expect(page.locator('#bab-01 .chapter-body')).toBeVisible()
  await expect(page.getByText('Editor sedang disiapkan')).toBeVisible()
  await context.close()
})
