import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { pecahan } from '../fixtures/pecahan.ts'
import { Editor } from '../e2e/driver.ts'

async function axe(page: Page, what: string): Promise<void> {
  const r = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  expect(r.violations.map((v) => `${what}: ${v.id} ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.failureSummary ?? ''}`).join(' | ')}`)).toEqual([])
}
/** Kontrol utama minimal 44 × 44 px. Tautan di dalam kalimat dikecualikan menurut WCAG 2.5.8. */
const small = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, select, input[type=text], textarea, summary, nav a')].filter((x) => x.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true }) && x.getClientRects().length > 0 && !x.closest('.chapter-end, [hidden]')).map((x) => ({ n: (x.textContent || x.id).slice(0, 40), h: Math.round(x.getBoundingClientRect().height) })).filter((x) => x.h < 44))

for (const [name, viewport] of [['desktop', { width: 1366, height: 768 }], ['ponsel', { width: 390, height: 844 }]] as const) {
  test(`axe dan ukuran sentuh sepanjang alur, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const e = await new Editor(page).open()
    await axe(page, 'awal')
    expect(await small(page)).toEqual([])
    await page.getByRole('link', { name: /Langsung susun PRD/ }).first().click()
    await e.button('Lanjut').click()
    await axe(page, 'galat tujuan')
    await e.purpose('Siswa berlatih.')
    await axe(page, 'galeri')
    expect(await small(page)).toEqual([])
    await e.button('Selesai UI').click()
    await expect(page.locator('#masalah-halaman')).toBeFocused()
    await axe(page, 'masalah')
    await e.load(pecahan().p)
    await e.button(/^Buka Pilih latihan/).click()
    await e.part('Pilih latihan', 'Filter tingkat')
    await axe(page, 'isian')
    expect(await small(page)).toEqual([])
    await e.button(/^Tutup dulu|^Ringkas Pilih latihan/).first().click()
    await e.finishUi()
    await e.button(/^Atur Perhitungan/).click()
    await axe(page, 'engine')
    await page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan').check()
    await e.finish()
    await axe(page, 'hasil')
    expect(await small(page)).toEqual([])
    await e.menu('Buka atau pulihkan')
    await axe(page, 'dialog')
    await page.keyboard.press('Escape')
  })
}

test('axe pada seluruh bacaan terbuka', async ({ page }) => {
  await new Editor(page).open('#bab-01')
  await page.getByRole('button', { name: 'Buka semua bab' }).click()
  await axe(page, 'bacaan')
})

test('Q18 alur dari tujuan sampai menulis fungsi hanya dengan keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await new Editor(page).open()
  const to = async (name: RegExp, max = 160): Promise<void> => {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press('Tab')
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        const r = el.getBoundingClientRect()
        const bar = document.querySelector('.bottom-bar')?.getBoundingClientRect()
        const label = el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent ?? ''
        const inBar = !!el.closest('.bottom-bar')
        return { label, outline: getComputedStyle(el).outlineStyle, covered: !inBar && !!bar && r.height < 300 && r.top >= bar.top - 1, below: r.top > innerHeight }
      })
      expect(info.covered || info.below, `${info.label} tertutup bilah`).toBe(false)
      if (info.label && !/^\s*$/.test(info.label)) expect(info.outline, info.label).not.toBe('none')
      if (name.test(info.label)) return
    }
    throw new Error(`Tidak tercapai dengan Tab: ${name}`)
  }
  await to(/^Lewati ke penyusun/)
  await page.keyboard.press('Enter')
  // Fokus pindah setelah browser memproses jangkar. Tab berikutnya baru bermakna sesudah itu.
  await expect(page.locator('#judul-tujuan')).toBeFocused()
  await to(/^Ceritakan apa yang dilakukan/)
  await page.keyboard.type('Siswa berlatih pecahan.')
  await to(/^Lanjut$/)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Nama halaman')).toBeFocused()
  await page.keyboard.type('Latihan')
  await to(/^Pilih desain Soal fokus/)
  await page.keyboard.press('Space')
  await expect(page.locator('article.page h3').first()).toBeFocused()
  await to(/belum lengkap$/)
  await page.keyboard.press('Enter')
  await to(/^Untuk apa bagian ini/)
  await page.keyboard.type('Dibaca siswa.')
  await expect(page.locator('p.save')).toContainText('Tersimpan')
})

test('menu tertutup dengan Escape, dialog mengembalikan fokus ke pemicu', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(pecahan().p)
  const menu = e.button('Menu proyek')
  await menu.click()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await e.menu('Titik perubahan besar')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
})

test('Q32 zoom 200%, lebar 320 dan gerak terbatas', async ({ browser, baseURL }) => {
  for (const o of [{ viewport: { width: 640, height: 384 }, deviceScaleFactor: 2 }, { viewport: { width: 320, height: 640 }, deviceScaleFactor: 1 }]) {
    const context = await browser.newContext({ ...o, reducedMotion: 'reduce', ...(baseURL ? { baseURL } : {}) })
    const page = await context.newPage()
    const e = await new Editor(page).open('#bab-08')
    await page.getByRole('button', { name: 'Buka semua bab' }).click()
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(await wide()).toBe(0)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto')
    await page.getByRole('button', { name: 'Tutup semua bab' }).click()
    await e.load(pecahan().p)
    await e.button(/^Buka Pilih latihan/).click()
    await e.part('Pilih latihan', 'Filter tingkat')
    await e.button(/^(Selesai UI|Periksa ulang UI)$/).scrollIntoViewIfNeeded()
    await e.finishUi()
    expect(await wide()).toBe(0)
    if (o.viewport.height < 420) expect(await page.locator('.bottom-bar').evaluate((x) => getComputedStyle(x).position)).toBe('static')
    await context.close()
  }
})

test('tombol Lanjut tersedia saat tujuan diisi tanpa menggulir', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const e = await new Editor(page).open()
  await page.locator('#f-purpose').click()
  await expect(e.button('Lanjut')).toBeVisible()
})

test('status simpan dibacakan singkat, bukan setiap ketukan', async ({ page }) => {
  await new Editor(page).open()
  await page.evaluate(() => { const w = window as unknown as { ucap: string[] }; w.ucap = []; const el = document.querySelector('.project-bar > [aria-live]'); if (el) new MutationObserver(() => w.ucap.push(el.textContent ?? '')).observe(el, { childList: true, characterData: true, subtree: true }) })
  await page.locator('#f-purpose').pressSequentially('Satu kalimat yang cukup panjang untuk beberapa kali simpan.', { delay: 25 })
  await expect(page.locator('p.save')).toContainText('Tersimpan')
  expect(await page.evaluate(() => (window as unknown as { ucap: string[] }).ucap)).toEqual(['Tersimpan di perangkat ini'])
})
