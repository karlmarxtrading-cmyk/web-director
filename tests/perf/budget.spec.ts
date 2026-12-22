import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { besar } from '../fixtures/besar.ts'
import { pecahan } from '../fixtures/pecahan.ts'
import { Editor } from '../e2e/driver.ts'

const quantile = (v: number[], q: number): number => [...v].sort((a, b) => a - b)[Math.max(0, Math.ceil(v.length * q) - 1)] ?? NaN
/** Menyimpan sampel mentah agar ambang dapat diperiksa ulang. */
function record(name: string, samples: number[], budget: number, q: number): void {
  mkdirSync('test-results/perf', { recursive: true })
  const value = quantile(samples, q)
  writeFileSync(`test-results/perf/${name}.json`, `${JSON.stringify({ name, unit: name === 'cls' ? 'skor' : 'ms', method: q === 0.5 ? 'median' : 'p95 peringkat terdekat', value, budget, cpu: cpus()[0]?.model, cores: cpus().length, samples })}\n`)
  console.log(`${name}: ${value.toFixed(3)} (batas ${budget}), n=${samples.length}`)
  expect(value, name).toBeLessThanOrEqual(budget)
}
/** Dari peristiwa klik sampai bingkai yang memuat keadaan baru selesai digambar. */
const clickToPaint = (page: Page, selector: string, index: number): Promise<number> => page.locator(selector).nth(index).evaluate((el) => new Promise<number>((ok) => {
  el.addEventListener('click', (e) => { const t = e.timeStamp; requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(performance.now() - t); c.port2.postMessage(0) }) }, { capture: true, once: true })
  ;(el as HTMLElement).click()
}))

test('muat awal: LCP dan CLS, median lima kali', async ({ browser, baseURL }) => {
  const lcp: number[] = []
  const cls: number[] = []
  for (let i = 0; i < 5; i++) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...(baseURL ? { baseURL } : {}) })
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 500_000, uploadThroughput: 500_000 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.addInitScript(() => {
      const m = { lcp: 0, cls: 0 }
      ;(window as unknown as { ukur: typeof m }).ukur = m
      new PerformanceObserver((l) => { for (const e of l.getEntries()) m.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) m.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto('./', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const m = await page.evaluate(() => (window as unknown as { ukur: { lcp: number; cls: number } }).ukur)
    lcp.push(m.lcp)
    cls.push(m.cls)
    await context.close()
  }
  record('lcp', lcp, 2500, 0.5)
  record('cls', cls, 0.1, 0.5)
})

test('respons memilih desain, p95 dari 50 klik', async ({ page }) => {
  const e = await new Editor(page).open()
  await e.load(pecahan().p)
  await e.button(/^Buka Pilih latihan/).click()
  await e.article('Pilih latihan').getByRole('button', { name: 'Ganti desain' }).click()
  await expect(page.locator('dialog .design')).toHaveCount(24)
  const t: number[] = []
  for (let i = 0; i < 50; i++) t.push(await clickToPaint(page, 'dialog .design > button', (i * 7) % 24))
  record('pilih-desain', t, 150, 0.95)
})

test('proyek skala §8: buka bagian, periksa dan kompilasi', async ({ page }) => {
  test.setTimeout(170_000)
  page.setDefaultTimeout(30_000)
  const e = await new Editor(page).open()
  await e.load(besar().p)
  await page.locator('.page-tools button').first().click()
  await expect(page.locator('.component-head').first()).toBeVisible()
  // Mengetik di proyek besar: dari ketukan sampai huruf tergambar.
  const type = await page.locator('#f-purpose').evaluate(async (el) => {
    const t: number[] = []
    for (let i = 0; i < 50; i++) t.push(await new Promise<number>((ok) => {
      const a = performance.now()
      ;(el as HTMLTextAreaElement).focus()
      document.execCommand('insertText', false, 'a')
      requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(performance.now() - a); c.port2.postMessage(0) })
    }))
    return t
  })
  record('mengetik-skala-besar', type, 150, 0.95)
  const open: number[] = []
  for (let i = 0; i < 50; i++) open.push(await clickToPaint(page, '.component-head', i % 20))
  await e.button('Selesai UI').click()
  await expect(e.button('Selesai engine')).toBeEnabled({ timeout: 30_000 })
  const c = page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan')
  if (!(await c.isChecked())) await c.check()
  for (let i = 0; i < 22; i++) {
    const wait = page.waitForEvent('download')
    await e.button('Selesai engine').click()
    await wait
  }
  const runs = (await page.evaluate(() => performance.getEntriesByName('periksa-lengkap').map((x) => x.duration))).slice(2)
  expect(runs).toHaveLength(20)
  record('buka-bagian-skala-besar', open, 150, 0.95)
  // Satu jalur worker mencakup pemeriksaan, kompilasi dan pengiriman data, sehingga memenuhi ambang yang lebih ketat.
  record('periksa-dan-kompilasi-skala-besar', runs, 1000, 0.95)
})
