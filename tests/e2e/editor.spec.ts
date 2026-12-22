import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { finalize } from '../../src/compiler/compile.ts'
import { serializeBackup } from '../../src/infra/backup.ts'
import { catalog } from '../../src/catalog/index.ts'
import { Build, must } from '../fixtures/build.ts'
import { pecahan } from '../fixtures/pecahan.ts'
import { Editor, ownServer, read } from './driver.ts'

const project = pecahan().p
const active = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '')
/** Memuat proyek lalu meloloskan tahap halaman. */
async function atEngines(page: Page, b: Build): Promise<Editor> {
  const e = await new Editor(page).open()
  await e.load(b.p)
  await e.finishUi()
  return e
}
const ack = async (e: Editor) => { const c = e.page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan'); if (!(await c.isChecked())) await c.check() }

test('Q01 tujuan spasi, tepat batas dan lewat batas', async ({ page }) => {
  const e = await new Editor(page).open()
  const f = page.locator('#f-purpose')
  await f.fill('   \n ')
  await e.button('Lanjut').click()
  await expect(page.locator('#f-purpose-error')).toBeVisible()
  await expect(f).toBeFocused()
  await f.fill('🙂'.repeat(2001))
  await e.button('Lanjut').click()
  await expect(page.locator('#judul-halaman')).toHaveCount(0)
  expect([...(await f.inputValue())]).toHaveLength(2001)
  await f.fill('🙂'.repeat(2000))
  await e.button('Lanjut').click()
  await expect(page.locator('#judul-halaman')).toBeVisible()
})

test('Q03 dan §12: ganti desain dengan pratinjau dampak, batal, setuju, urungkan', async ({ page }) => {
  const b = pecahan()
  const p1 = b.page('P001').id
  b.do({ op: 'component/addCustom', pageId: p1, anchor: b.comp('C001').slotKey, position: 'after', kind: 'card', label: 'Catatan' })
  const e = await new Editor(page).open()
  await e.load(project)
  await e.button(/^Buka Pilih latihan/).click()
  const before = JSON.stringify((await e.stored())[0]?.pages)
  await e.article('Pilih latihan').getByRole('button', { name: 'Ganti desain' }).click()
  const d = page.getByRole('dialog')
  await d.getByRole('button', { name: 'Pilih desain Galeri gambar' }).click()
  await expect(d.getByRole('heading', { name: /^Dampak memakai/ })).toBeFocused()
  await expect(d.getByRole('heading', { name: 'Dipertahankan' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(d).toHaveCount(0)
  expect(JSON.stringify((await e.stored())[0]?.pages)).toBe(before)
  await e.article('Pilih latihan').getByRole('button', { name: 'Ganti desain' }).click()
  await d.getByRole('button', { name: 'Pilih desain Galeri gambar' }).click()
  await e.button('Ganti desain', d).click()
  await expect(d).toHaveCount(0)
  await expect(e.article('Pilih latihan').locator('.design-name')).toContainText('Galeri gambar')
  await e.saved()
  const after = must((await e.stored())[0], 'proyek')
  const act = must(Object.values(after.actions).find((a) => a.key === 'A002'), 'A002')
  expect(act.target).toEqual({ type: 'page', pageId: after.pageOrder[1] })
  await e.button('Urungkan').click()
  await expect(e.article('Pilih latihan').locator('.design-name')).toContainText('Daftar berfilter')
})

test('Q05 hapus halaman menampilkan dampak, batal utuh, pindah tujuan sah', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(project)
  const art = e.article('Kerjakan satu soal')
  await e.button(/^Buka Kerjakan/).click()
  await art.getByRole('button', { name: 'Hapus halaman' }).click()
  const d = page.getByRole('dialog')
  await expect(d).toContainText('A002 Buka latihan')
  await expect(e.button('Hapus halaman', d)).toBeDisabled()
  await e.button('Batalkan', d).click()
  await expect(art).toBeVisible()
  await e.finishUi()
  await ack(e)
  const out = await e.finish()
  expect(out.text).toContain('Tujuan: halaman P002')
  await art.getByRole('button', { name: 'Hapus halaman' }).click()
  await d.getByLabel('Hapus juga tindakannya').check()
  await e.button('Hapus halaman', d).click()
  await expect(art).toHaveCount(0)
  await e.saved()
  const p = must((await e.stored())[0], 'p')
  expect(Object.values(p.actions).some((a) => a.target.type === 'page' && !p.pages[a.target.pageId])).toBe(false)
  await e.button('Urungkan').click()
  await expect(art).toBeVisible()
})

test('Q07 pembayaran dan cloud adalah dua konflik terpisah, keputusan mencatat alasan', async ({ page }) => {
  const b = pecahan().do({ op: 'constraints/update', patch: { data: 'services-allowed' } })
  b.engine('E21', { location: 'local' }, ['A003']).complete('E21')
  b.engine('E08', { mode: 'online' }, ['A003']).complete('E08')
  b.engine('E19', { channel: 'cloud' }, ['A003']).complete('E19')
  const e = await atEngines(page, b)
  await e.button('Selesai engine').click()
  const list = page.locator('#masalah-engine')
  await expect(list).toContainText('R07')
  await expect(list).toContainText('R08')
  const pay = list.locator('li.problem').filter({ hasText: 'R07' })
  await pay.getByRole('button', { name: 'Latihan tetap luring, pembayaran hanya saat online' }).click()
  await expect(e.button('Setujui pilihan ini', pay)).toBeDisabled()
  await pay.getByLabel(/^Alasan memilih/).fill('Belajar tidak boleh terhenti')
  await e.button('Setujui pilihan ini', pay).click()
  await expect(list).not.toContainText('R07')
  await expect(list).toContainText('R08')
  await e.saved()
  expect(Object.values(must((await e.stored())[0], 'p').decisions).map((d) => d.reason)).toEqual(['Belajar tidak boleh terhenti'])
})

test('§12 akun wajib memicu R23, dibatalkan, PRD tidak menyebut login', async ({ page }) => {
  const e = await atEngines(page, pecahan())
  await e.button('Pakai Masuk dan keluar akun').click()
  await e.engine('Masuk dan keluar akun').getByLabel('Apakah wajib masuk?').selectOption({ label: 'Wajib sebelum memakai fitur utama' })
  await e.button('Selesai engine').click()
  const p = page.locator('#masalah-engine li.problem').filter({ hasText: 'R23' })
  await p.getByRole('button', { name: 'Lepaskan Masuk dan keluar akun' }).click()
  await p.getByLabel(/^Alasan memilih/).fill('Tujuan menyebut tanpa akun')
  await e.button('Setujui pilihan ini', p).click()
  await ack(e)
  const out = await e.finish()
  expect(out.text).not.toMatch(/REQ-E01|E01 Masuk/)
})

test('Q09 satu halaman tanpa engine', async ({ page }) => {
  const b = new Build('Profil').do({ op: 'project/update', patch: { purpose: 'Orang membaca profil studio.', purposeDone: true } })
  b.addPage('Profil', 'T09')
  for (const c of Object.values(b.p.components)) b.do({ op: 'component/update', componentId: c.id, patch: { purpose: 'Dibaca', states: Object.fromEntries(['source', 'empty', 'alt', 'fallback', 'returning', 'entity', 'columns', 'order', 'noResult', 'loading'].map((k) => [k, 'Diisi'])) } })
  for (const c of Object.values(b.p.components)) if (c.kind === 'nav' || c.kind === 'button') { b.do({ op: 'action/add', componentId: c.id, kind: 'display', label: 'Lihat' }) }
  for (const a of Object.values(b.p.actions)) b.do({ op: 'action/update', actionId: a.id, patch: { trigger: 'Ditekan', success: 'Rincian terlihat' } })
  const e = await atEngines(page, b)
  await page.getByLabel('Tidak memerlukan engine tambahan').check()
  await ack(e)
  expect((await e.finish()).name).toBe('profil.prd')
})

test('Q11 dan Q33 luring setelah persiapan: desain baru, bab baru, ekspor tanpa permintaan', async ({ browser, browserName }) => {
  // Server sendiri dimatikan sungguhan, sehingga setiap permintaan yang tersisa pasti gagal.
  const { server, url } = await ownServer(browserName)
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(url)
  const e = new Editor(page)
  await e.load(project)
  await e.button('Siapkan aset untuk sesi luring').click()
  await expect(page.locator('.offline')).toContainText('Siap luring', { timeout: 20_000 })
  server.closeAllConnections()
  await new Promise((ok) => server.close(ok))
  // Emulasi luring WebKit di Playwright juga menolak blob: lokal, jadi di sana cukup server yang mati.
  if (browserName !== 'webkit') await context.setOffline(true)
  const lost: string[] = []
  page.on('requestfailed', (r) => lost.push(r.url()))
  await e.addPage('Halaman luring', 'Papan status')
  await expect(e.article('Halaman luring').locator('.canvas img')).toHaveJSProperty('complete', true)
  expect(await e.article('Halaman luring').locator('.canvas img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  await e.button('Urungkan').click()
  for (let i = 0; i < 6 && (await e.article('Halaman luring').count()) + (await page.getByRole('heading', { name: 'Halaman tanpa nama' }).count()) > 0; i++) await e.button('Urungkan').click()
  await page.locator('#tombol-metodologi').click()
  await page.getByRole('button', { name: /^Buka bab 17,/ }).click()
  await expect(page.locator('#bab-17-isi p').first()).toBeVisible()
  await page.locator('#bab-17 .chapter-end').getByRole('link', { name: 'Langsung susun PRD' }).click()
  await e.finishUi()
  await ack(e)
  const out = await e.finish()
  expect(out.text).toContain('## 12 Ketertelusuran')
  expect(lost).toEqual([])
  await context.close()
})

test('Q12 refresh memulihkan, penyimpanan ditolak memakai memori', async ({ page, browser, baseURL }) => {
  const e = await new Editor(page).open()
  await page.locator('#f-purpose').fill('Tersimpan sebelum refresh')
  await e.saved()
  await page.reload()
  await page.locator('.project-list button').first().click()
  await expect(page.locator('#f-purpose')).toHaveValue('Tersimpan sebelum refresh')

  const context = await browser.newContext(baseURL ? { baseURL } : {})
  await context.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get: () => { throw new DOMException('ditolak', 'SecurityError') } }) })
  const p2 = await context.newPage()
  const m = await new Editor(p2).open()
  await p2.locator('#f-purpose').fill('Hanya di memori')
  await expect(p2.locator('p.save')).toContainText('Hanya di memori. Unduh cadangan sebelum menutup.')
  const wait = p2.waitForEvent('download')
  await m.button('Unduh cadangan').click()
  expect((await read(await wait)).text).toContain('Hanya di memori')
  await context.close()
})

test('Q13 dua tab: tab kedua tidak menimpa, tersedia salinan', async ({ page, context }) => {
  const a = await new Editor(page).open()
  await page.locator('#f-purpose').fill('Dasar')
  await a.saved()
  const p2 = await context.newPage()
  const b = await new Editor(p2).open()
  await p2.locator('.project-list button').first().click()
  await expect(p2.locator('#f-purpose')).toHaveValue('Dasar')
  await page.locator('#f-purpose').fill('Dari tab pertama')
  await a.saved()
  await expect(p2.locator('p.save')).toContainText('berubah di tab lain')
  await p2.locator('#f-purpose').fill('Dari tab kedua')
  expect((await b.stored()).map((x) => x.purpose)).toEqual(['Dari tab pertama'])
  await b.button('Simpan perubahanku sebagai salinan').click()
  await b.saved()
  expect((await b.stored()).map((x) => x.purpose).sort()).toEqual(['Dari tab kedua', 'Dari tab pertama'])
})

test('Q14 cadangan buruk tidak mengubah proyek aktif', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(project)
  const before = JSON.stringify(await e.stored())
  await e.menu('Buka atau pulihkan')
  const input = page.getByLabel('Berkas .director.json')
  const good = serializeBackup(project)
  const future = JSON.parse(good) as { schemaVersion: number; project: Record<string, unknown> }
  for (const [text, message] of [['{rusak', /rusak/], [good.replace('Siswa', 'Orang'), /berubah atau terpotong/], [' '.repeat(10 * 1024 * 1024 + 5), /10 MiB/]] as const) {
    await input.setInputFiles({ name: 'x.director.json', mimeType: 'application/json', buffer: Buffer.from(text) })
    await expect(page.getByRole('dialog')).toContainText(message)
  }
  expect(future.schemaVersion).toBe(2)
  await page.keyboard.press('Escape')
  expect(JSON.stringify(await e.stored())).toBe(before)
})

test('Q16 unduhan identik, .md identik, clipboard ditolak, tekan ganda satu berkas', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('ditolak')) } }) })
  const e = await atEngines(page, pecahan())
  await ack(e)
  const files: Promise<{ name: string; text: string }>[] = []
  page.on('download', (d) => files.push(read(d)))
  await e.button('Selesai engine').dblclick()
  await expect(page.locator('#judul-hasil')).toBeVisible()
  await page.waitForTimeout(500)
  expect(files).toHaveLength(1)
  await e.button('Unduh sebagai .md').click()
  await e.button('Unduh .prd lagi').click()
  await expect.poll(() => files.length).toBe(3)
  const all = await Promise.all(files)
  expect(new Set(all.map((x) => x.text)).size).toBe(1)
  expect(all.map((x) => x.name)).toEqual(['latihan-pecahan-satu-soal.prd', 'latihan-pecahan-satu-soal.md', 'latihan-pecahan-satu-soal.prd'])
  await e.button('Salin isi').click()
  await expect(page.locator('#isi-prd')).toBeFocused()
  await expect(page.locator('#isi-prd')).toHaveValue(all[0]?.text ?? '')
  expect(await page.evaluate(() => { const t = document.getElementById('isi-prd') as HTMLTextAreaElement; return t.selectionEnd - t.selectionStart === t.value.length })).toBe(true)
})

test('F10 revisi setelah ekspor menandai hasil lama dan mempertahankan engine', async ({ page }) => {
  const e = await atEngines(page, pecahan())
  await ack(e)
  await e.finish()
  await e.button(/^Buka Pilih latihan/).click()
  const c = await e.part('Pilih latihan', 'Filter tingkat')
  await c.getByLabel('Untuk apa bagian ini?').fill('Fungsi baru')
  await expect(page.locator('#judul-hasil')).toHaveText('PRD ini belum memuat perubahan terakhir')
  await expect(e.button('Unduh .prd lagi')).toBeDisabled()
  await expect(e.button('Periksa ulang UI')).toBeVisible()
  await expect(page.locator('.engine.active')).toHaveCount(4)
  await e.finishUi()
  await ack(e)
  expect((await e.finish()).text).toContain('Fungsi baru')
})

test('Q20 CTA tanpa muatan dan tanpa permintaan luar sebelum ditekan', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:|blob:)/.test(r.url())) outside.push(r.url()) })
  const e = await atEngines(page, pecahan())
  await ack(e)
  await e.finish()
  const cta = page.getByRole('link', { name: 'PROMPTFORMA' })
  expect([await cta.getAttribute('href'), await cta.getAttribute('target'), await cta.getAttribute('rel')]).toEqual(['https://vibecoder.laravel.cloud/', '_blank', 'noopener noreferrer'])
  await expect(page.locator('.cta')).toHaveText('Ingin prompt Anda terarah sampai 100% production ready?Gunakan PROMPTFORMA.Kesiapan rilis tetap memerlukan implementasi, pengujian dan audit.')
  expect(outside).toEqual([])
})

test('Q21 cadangan diunduh dan dibuka sebagai salinan setara', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(project)
  const wait = page.waitForEvent('download')
  await e.menu('Cadangkan ke berkas')
  const f = await wait
  expect(f.suggestedFilename()).toBe('latihan-pecahan-satu-soal.director.json')
  const text = await readFile(await f.path(), 'utf8')
  await e.restore(text)
  await e.button('Buka sebagai salinan baru').click()
  await e.saved()
  const [a, b] = (await e.stored()).map(({ id: _, ...x }) => x)
  expect(a).toEqual(b)
})

test('Q23 gambar gagal: isian tetap, uraian teks memungkinkan memilih', async ({ page }) => {
  await page.route('**/T01-wide.*.svg', (r) => r.abort())
  const e = await new Editor(page).open()
  await e.purpose('Memperkenalkan studio.')
  const card = page.locator('li.design').filter({ hasText: 'Sampul editorial' })
  await card.scrollIntoViewIfNeeded()
  await expect(card).toContainText('gagal dimuat')
  await expect(card.getByRole('button', { name: /^Pilih desain/ })).toBeDisabled()
  await card.locator('summary').click()
  await card.getByRole('button', { name: /^Pilih desain/ }).click()
  await expect(page.locator('.workspace')).toBeVisible()
  await expect(page.locator('#f-purpose')).toHaveValue('Memperkenalkan studio.')
})

test('Q24 hapus proyek menuntut nama dan tidak menyentuh proyek lain', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(project)
  await e.load({ ...project, name: 'Proyek lain' })
  await e.menu('Hapus proyek')
  const d = page.getByRole('dialog')
  await expect(e.button('Hapus permanen', d)).toBeDisabled()
  await d.getByLabel(/^Ketik nama proyek/).fill('proyek lain')
  await e.button('Hapus permanen', d).click()
  await expect(page.locator('#judul-lanjut')).toBeVisible()
  expect((await e.stored()).map((p) => p.name)).toEqual([project.name])
})

test('Q31 hanya satu identitas pada DOM, metadata dan ekspor', async ({ page }) => {
  const e = await atEngines(page, pecahan())
  await ack(e)
  const out = await e.finish()
  const html = await page.content()
  expect(html).not.toMatch(/dynanca/i)
  expect(out.text).not.toMatch(/dynanca|promptforma/i)
  expect(await page.title()).toBe('UI/UX DIRECTOR')
  expect(await page.locator('meta[name="application-name"], meta[property="og:site_name"]').evaluateAll((l) => l.map((m) => m.getAttribute('content')))).toEqual(['UI/UX DIRECTOR', 'UI/UX DIRECTOR'])
})

test('masukan HTML tampil sebagai teks dan tidak dijalankan', async ({ page }) => {
  const evil = '<img src=x onerror="window.kena=1"><script>window.kena=1</script>'
  const b = pecahan().do({ op: 'project/update', patch: { name: evil, purpose: evil } })
  const e = await atEngines(page, b)
  await ack(e)
  const r = finalize(must((await e.stored())[0], 'p'))
  expect(r.ok).toBe(true)
  await e.finish()
  expect(await page.evaluate(() => (window as unknown as { kena?: number }).kena)).toBeUndefined()
})

test('tahap terkunci mengarah ke prasyarat dengan keterangan', async ({ page }) => {
  await new Editor(page).open('#hasil')
  await expect.poll(() => active(page)).toBe('f-purpose')
  await expect(page.locator('.notice')).toContainText('Hasil muncul setelah')
  await expect(page.locator('#hasil')).toHaveCount(0)
})

test('server rilis mengirim seluruh header keamanan', async ({ request }) => {
  const h = (await request.get('http://127.0.0.1:4173/')).headers()
  expect(h['content-security-policy']).toContain("script-src 'self'")
  expect(h['content-security-policy']).toContain("object-src 'none'")
  expect([h['cross-origin-opener-policy'], h['x-content-type-options'], h['referrer-policy'], h['x-frame-options']]).toEqual(['same-origin', 'nosniff', 'no-referrer', 'DENY'])
})

test('pemasangan pada subpath', async ({ browser, browserName }) => {
  const { server: s, url } = await ownServer(browserName, '/lab/alat/')
  const page = await browser.newPage()
  const bad: string[] = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()) })
  await page.goto(url)
  await expect(page.locator('#f-purpose')).toBeVisible()
  await expect(page.locator('.hero-art img')).toHaveJSProperty('complete', true)
  expect(bad).toEqual([])
  await page.close()
  s.close()
})

test.describe('Q02', () => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`24 desain pada ${width} px: nomor tepat dan tanpa gulir mendatar`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.setViewportSize({ width, height: 900 })
      const b = new Build('Semua desain').do({ op: 'project/update', patch: { purpose: 'Menguji semua desain.', purposeDone: true } })
      for (const t of catalog.templates) b.addPage(`${t.id} ${t.name}`, t.id, 'all')
      const e = await new Editor(page).open()
      await e.load(b.p)
      for (const [i, t] of catalog.templates.entries()) {
        const art = page.locator('article.page').nth(i)
        await art.locator('.page-tools button').first().click()
        // Pesan gagal menyebut keadaan gambar, karena jejak CI tidak selalu dapat diunduh.
        const state = () => art.evaluate((el) => { const x = el.querySelector<HTMLImageElement>('.canvas img'); return x ? (x.naturalWidth > 0 ? 'tampil' : `belum tampil, selesai=${x.complete}, ${x.src.slice(0, 5)}`) : el.querySelector('.canvas .asset-failed') ? 'gagal dimuat' : el.querySelector('.canvas') ? 'tanpa gambar' : 'halaman tertutup' })
        await expect.poll(state, t.id).toBe('tampil')
        const r = await art.evaluate((el) => ({
          form: [...el.querySelectorAll('.component-head .num')].map((x) => x.textContent), marks: [...el.querySelectorAll('.mark text')].map((x) => x.textContent), slots: el.querySelectorAll('.mark').length,
          names: [...el.querySelectorAll('.component-name')].map((x) => x.textContent), alt: el.querySelector('.canvas img')?.getAttribute('alt') ?? '', over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }))
        expect(r.over, `${t.id} melebar`).toBe(0)
        expect(r.slots, t.id).toBe(t.slots.length)
        expect([...r.marks].sort(), t.id).toEqual([...r.form].sort())
        for (const [k, n] of r.form.entries()) expect(r.alt, t.id).toContain(`${n}, ${r.names[k]}`)
        await art.locator('.page-tools button').first().click()
      }
    })
  }
})
