import { readFile } from 'node:fs/promises'
import type { Server } from 'node:http'
import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { serializeBackup } from '../../src/infra/backup.ts'
import type { Project } from '../../src/domain/types.ts'

/** Pengemudi UI yang memakai label dan peran seperti pengguna. */
export class Editor {
  readonly page: Page
  constructor(page: Page) { this.page = page }

  async open(hash = ''): Promise<this> {
    const log: string[] = []
    const t0 = Date.now()
    for (const k of ['request', 'requestfinished', 'requestfailed'] as const) this.page.on(k, (r) => log.push(`${Date.now() - t0} ${k} ${r.url().slice(-40)}`))
    for (const k of ['domcontentloaded', 'load'] as const) this.page.on(k, () => log.push(`${Date.now() - t0} ${k}`))
    try { await this.page.goto(`./${hash}`, { timeout: 40_000 }) } catch (e) {
      const state = await Promise.race([this.page.evaluate(() => `${document.readyState} ${location.href} ${performance.getEntriesByType('resource').length}`), new Promise((ok) => setTimeout(() => ok('evaluate macet'), 5000))])
      throw new Error(`DIAG ${String(state)}\nDIAG ${log.join('\nDIAG ')}\n${String(e)}`)
    }
    await expect(this.page.locator('#f-purpose, #judul-lanjut').first()).toBeVisible()
    return this
  }
  button(name: string | RegExp, within: Locator | Page = this.page): Locator { return within.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }) }
  async purpose(text: string): Promise<void> {
    await this.page.locator('#f-purpose').fill(text)
    await this.button('Lanjut').click()
    await expect(this.page.locator('#judul-halaman')).toBeVisible()
  }
  article(name: string): Locator { return this.page.locator('article.page').filter({ has: this.page.getByRole('heading', { level: 3, name }) }) }
  /** Mengisi halaman terbuka yang belum bernama lalu memilih desain. */
  async namePage(name: string, design: string, core = true): Promise<void> {
    const field = this.page.locator('article.page').getByLabel('Nama halaman', { exact: true }).last()
    await field.fill(name)
    const art = this.article(name)
    if (core) await art.getByLabel('Area inti saja').check()
    await this.button(`Pilih desain ${design}`, art).click()
    await expect(art.locator('.workspace')).toBeVisible()
  }
  async addPage(name: string, design: string, core = true): Promise<void> {
    await this.button('Tambah halaman').click()
    await this.namePage(name, design, core)
  }
  /** Membuka satu bagian menurut kunci C001 dan seterusnya. */
  async part(pageName: string, label: string): Promise<Locator> {
    const art = this.article(pageName)
    const box = art.locator('section.component').filter({ has: this.page.locator('.component-name', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) })
    const head = box.locator('.component-head')
    if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click()
    return art.locator('section.component.open').filter({ has: this.page.locator('.component-name', { hasText: label }) })
  }
  async fill(within: Locator, values: Record<string, string>): Promise<void> { for (const [label, v] of Object.entries(values)) await within.getByLabel(label, { exact: false }).first().fill(v) }
  engine(name: string): Locator { return this.page.locator('li.engine').filter({ has: this.page.getByRole('heading', { level: 3, name, exact: true }) }) }
  async use(name: string, config: Record<string, string>, links: string[] = []): Promise<Locator> {
    const card = this.engine(name)
    await this.button(`Pakai ${name}`, card).click()
    for (const [label, v] of Object.entries(config)) {
      const f = card.getByLabel(label, { exact: true })
      if ((await f.evaluate((e) => e.tagName)) === 'SELECT') await f.selectOption({ label: v })
      else await f.fill(v)
    }
    for (const l of links) await card.getByRole('checkbox', { name: l }).check()
    return card
  }
  async saved(): Promise<void> { await expect(this.page.locator('p.save')).toContainText('Tersimpan di perangkat ini') }
  async finishUi(): Promise<void> {
    await this.button(/^(Selesai UI|Periksa ulang UI)$/).click()
    await expect(this.button('Selesai engine')).toBeVisible()
  }
  async acknowledge(): Promise<void> { await this.page.getByLabel('Saya sudah memeriksa kesesuaian dengan tujuan').check() }
  /** Menekan tombol akhir dan membaca berkas yang benar-benar diunduh. */
  async finish(): Promise<{ name: string; text: string }> {
    const wait = this.page.waitForEvent('download')
    await this.button('Selesai engine').click()
    return read(await wait)
  }
  async menu(item: string): Promise<void> { await this.button('Menu proyek').click(); await this.button(item).click() }
  async restore(content: string | Buffer, name = 'uji.director.json'): Promise<void> {
    const list = this.page.locator('#judul-lanjut')
    if (await list.isVisible()) await this.page.getByText('Punya berkas cadangan?').click()
    else await this.menu('Buka atau pulihkan')
    await this.page.getByLabel('Berkas .director.json').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) })
  }
  /** Memuat proyek lewat jalur cadangan yang sama dengan pengguna. */
  async load(p: Project): Promise<void> {
    await this.restore(serializeBackup(p))
    await this.button('Buka sebagai salinan baru').click()
    await expect(this.page.locator('#f-project-name')).toHaveValue(p.name)
    await this.saved()
  }
  /** Model tersimpan, dibaca langsung dari penyimpanan browser. */
  async stored(): Promise<Project[]> {
    return this.page.evaluate(async () => {
      const [info] = await indexedDB.databases()
      const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(info?.name ?? ''); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
      const rows = await new Promise<unknown[]>((ok, no) => { const r = db.transaction('snapshots').objectStore('snapshots').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
      db.close()
      return (rows as { kind: string; data: unknown }[]).filter((x) => x.kind === 'head').map((x) => x.data)
    }) as Promise<Project[]>
  }
}
export async function read(d: { path(): Promise<string>; suggestedFilename(): string }): Promise<{ name: string; text: string }> { return { name: d.suggestedFilename(), text: await readFile(await d.path(), 'utf8') } }
/** Nomor revisi bergantung pada jumlah ketukan, sehingga disamakan sebelum dibandingkan. */
export const sansRevision = (s: string): string => s.replace(/^\| Revisi \| \d+ \|$/m, '| Revisi | - |')

/** Menjalankan server dist terpisah pada porta bebas. */
export async function ownServer(base = '/'): Promise<{ server: Server; url: string }> {
  // @ts-expect-error skrip server ditulis dalam JavaScript
  const { serve } = (await import('../../scripts/serve-dist.mjs')) as { serve: (o: object) => Promise<Server> }
  const server = await serve({ port: 0, base })
  return { server, url: `http://127.0.0.1:${(server.address() as { port: number }).port}${base}` }
}
