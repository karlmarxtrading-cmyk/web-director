import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { PECAHAN } from '../fixtures/pecahan.ts'
import { Editor, sansRevision } from './driver.ts'

const golden = readFileSync(new URL('../golden/pecahan.prd', import.meta.url), 'utf8')

test('§12 disusun penuh lewat UI, diunduh sama dengan golden, lalu dibuka ulang', async ({ page }) => {
  test.setTimeout(120_000)
  const outside: string[] = []
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:|blob:)/.test(r.url())) outside.push(r.url()) })
  const e = await new Editor(page).open()
  await page.getByText('Tambah konteks, boleh dilewati').click()
  await page.getByLabel('Larangan').fill(PECAHAN.prohibitions)
  await page.locator('#f-task').selectOption('latihan')
  await page.locator('#konteks').getByLabel('Akun di aplikasi ini').selectOption('forbidden')
  await page.locator('#konteks').getByLabel('Batas data').selectOption('device-only')
  await page.getByLabel('Nama proyek').fill(PECAHAN.name)
  await e.purpose(PECAHAN.purpose)

  await e.namePage('Pilih latihan', 'Daftar berfilter')
  const p1 = e.article('Pilih latihan')
  await p1.getByLabel('Fungsi halaman').selectOption({ label: 'Daftar pilihan' })
  await p1.locator('.style-option', { hasText: 'Matematika' }).click()
  await p1.getByText('Sesuaikan warna dan ukuran').click()
  for (const [k, v] of Object.entries({ canvas: '#FFFFFF', surface: '#FFFFFF', ink: '#17171B', muted: '#5A5A66', line: '#D9D9E3', primary: '#3034C9', onPrimary: '#FFFFFF', accent: '#E4E5FB', onAccent: '#17171B', bodySize: '18', headSize: '40', notationSize: '24', space: '8', radius: '8', maxWidth: '720', motionMs: '160' })) await page.locator(`#gaya-${k}`).fill(v)
  await page.locator('#gaya-elevation').selectOption('none')
  await p1.getByText('Alur dan akses halaman').click()
  await p1.getByLabel('Alur boleh berakhir di sini').check()
  await p1.getByLabel('Petunjuk keluar').fill('Tutup aplikasi kapan saja. Tidak ada riwayat yang disimpan.')

  await e.addPage('Kerjakan satu soal', 'Soal fokus penuh')
  const p2 = e.article('Kerjakan satu soal')
  await e.button(/^Buka Pilih latihan/, p1).click().catch(() => undefined)

  const c1 = await e.part('Pilih latihan', 'Penyaring koleksi')
  const id1 = await c1.locator('.component-head').getAttribute('id')
  const at = (id: string | null) => page.locator('section.component').filter({ has: page.locator(`[id="${id}"]`) })
  const A = at(id1)
  await A.locator('[id$="-label"]').first().fill('Filter tingkat')
  await e.fill(A, { 'Untuk apa bagian ini?': 'Mempersempit latihan menurut tingkat kesulitan.', 'Daftar isian dan tipenya': 'Tingkat (pilihan tunggal): Semua, Mudah, Sedang', 'Isian wajib dan opsional': 'Selalu ada satu pilihan, awalnya Semua', 'Aturan isian yang sah': 'Hanya tiga nilai tersebut', 'Penerima atau pemakai isian': 'Daftar latihan C002' })
  await e.button('Tambah tindakan', A).click()
  const act = async (box: ReturnType<typeof at>, kind: string | null, v: Record<string, string>) => {
    if (kind) await box.getByLabel('Apa yang terjadi?').selectOption(kind)
    await e.fill(box.locator('fieldset.action'), v)
  }
  await act(A, 'filter', { 'Nama tindakan': 'Saring latihan', 'Kapan ini terjadi?': 'Siswa memilih Semua, Mudah atau Sedang', 'Hasil jika berhasil': 'Daftar hanya memuat latihan pada tingkat terpilih', 'Pesan jika gagal': 'Tidak ada latihan pada tingkat ini', 'Cara memulihkan': 'Tampilkan Reset yang memilih Semua' })
  await page.screenshot({ path: 'test-results/shots/form.png' })

  const names = async (art: ReturnType<Editor['article']>) => art.locator('.component-name').allTextContents()
  const other = (await names(p1)).find((x) => x !== 'Filter tingkat') ?? ''
  const B = at(await (await e.part('Pilih latihan', other)).locator('.component-head').getAttribute('id'))
  await B.locator('[id$="-label"]').first().fill('Kartu latihan')
  await e.fill(B, { 'Untuk apa bagian ini?': 'Membuka soal yang dipilih siswa.', 'Yang ditampilkan': 'Latihan pecahan', 'Kolom atau keterangan tiap baris': 'Judul, tingkat, jumlah soal', 'Urutan awal': 'Tingkat dari mudah, lalu judul A–Z', 'Jika belum ada data': 'Belum ada latihan', 'Jika pencarian tidak menemukan apa pun': 'Tidak ada latihan pada tingkat ini. Tampilkan Reset', 'Saat memuat dan halaman berikutnya': 'Tidak ada, semua data termuat bersama paket' })
  await e.button('Tambah tindakan', B).click()
  await act(B, 'navigate', { 'Nama tindakan': 'Buka latihan', 'Kapan ini terjadi?': 'Siswa memilih satu kartu', 'Hasil jika berhasil': 'P002 terbuka dengan ID soal yang dipilih' })
  await B.getByLabel('Halaman tujuan').selectOption({ label: 'P002 Kerjakan satu soal' })
  await B.getByLabel('Tindakan ini bisa gagal').check()
  await act(B, null, { 'Pesan jika gagal': 'Latihan tidak ditemukan', 'Cara memulihkan': 'Tetap di P001 dan pilih latihan lain' })

  const heads = p2.locator('.component-head')
  const kinds: Record<string, ReturnType<typeof at>> = {}
  for (let i = 0; i < 3; i++) {
    await heads.nth(i).click()
    const box = at(await heads.nth(i).getAttribute('id'))
    kinds[((await box.locator('.kind-line').textContent()) ?? '').slice(0, 4)] = box
  }
  const [C, D, F] = [kinds['C003'], kinds['C004'], kinds['C005']]
  if (!C || !D || !F) throw new Error(`Bagian halaman kedua berbeda: ${Object.keys(kinds).join()}`)
  await C.locator('[id$="-label"]').first().fill('Periksa jawaban')
  await e.fill(C, { 'Untuk apa bagian ini?': 'Memeriksa pilihan dan menampilkan pembahasan.' })
  await e.button('Tambah tindakan', C).click()
  await act(C, 'validate', { 'Nama tindakan': 'Periksa jawaban', 'Kapan ini terjadi?': 'Siswa menekan Periksa', 'Hasil jika berhasil': 'Nilai 1 jika ID opsi sama dengan kunci, 0 jika berbeda, lalu pembahasan terlihat', 'Pesan jika gagal': 'Pilih satu jawaban', 'Cara memulihkan': 'Fokus pindah ke kelompok opsi, pembahasan tetap tersembunyi dan belum ada nilai' })
  await C.locator('summary', { hasText: /^Syarat/ }).click()
  await C.locator('[id$="-guards"]').fill('Tepat satu opsi dipilih')
  await D.locator('[id$="-label"]').first().fill('Pembahasan')
  await e.fill(D, { 'Untuk apa bagian ini?': 'Menjelaskan langkah penyelesaian.', 'Isi atau sumber data': 'Hasil teks, nilai dan langkah dari soal yang dijawab', 'Jika datanya kosong': 'Tersembunyi sebelum pemeriksaan sah' })
  await F.locator('[id$="-label"]').first().fill('Kembali ke daftar')
  await e.fill(F, { 'Untuk apa bagian ini?': 'Mengembalikan siswa ke daftar latihan.', 'Perilaku saat kembali': 'Filter dipertahankan selama sesi' })
  await e.button('Tambah item menu', F).click()
  await act(F, 'navigate', { 'Tulisan pada menu': 'Kembali ke daftar', 'Kapan ini terjadi?': 'Siswa menekan Kembali ke daftar', 'Hasil jika berhasil': 'P001 terbuka dengan filter yang sama' })
  await F.getByLabel('Halaman tujuan').selectOption({ label: 'P001 Pilih latihan' })

  await e.finishUi()
  await page.screenshot({ path: 'test-results/shots/engines.png' })
  await e.use('Saring dan urutkan', { 'Koleksi yang disaring': 'Koleksi latihan bawaan', 'Pilihan saringan': 'Semua, Mudah, Sedang', 'Urutan dan arah': 'Tingkat dari mudah, lalu judul A–Z', 'Jika nilainya sama': 'ID soal menaik', 'Cara mengembalikan': 'Tombol Reset memilih Semua' }, ['Saring latihan'])
  await e.use('Perhitungan', { 'Rumus dalam kalimat': '1 jika ID opsi sama dengan ID kunci, 0 jika berbeda', 'Satuan hasil': 'poin', 'Rentang yang sah': '0 sampai 1', Pembulatan: 'Tanpa pembulatan', 'Jika pembagi nol atau data kosong': 'Jawaban kosong tidak dinilai' }, ['Periksa jawaban'])
  await e.use('Pemeriksaan isian', { 'Bidang dan aturannya': 'Jawaban: tepat satu opsi', 'Nilai batas': 'Minimal satu, maksimal satu', 'Kapan diperiksa': 'Saat menekan Periksa', 'Pesan kesalahan': 'Pilih satu jawaban' }, ['Periksa jawaban'])
  const off = await e.use('Berjalan tanpa internet', { Cakupan: 'Penuh, semua fitur tanpa jaringan', 'Kapan siap luring': 'Setelah paket latihan selesai dimuat', 'Data yang tersedia': 'Soal, opsi, kunci dan pembahasan', 'Batas kapasitas': 'Seluruh koleksi bawaan' })
  await off.getByLabel('Seluruh aplikasi').check()
  await off.getByLabel('Alasan berlaku untuk seluruh aplikasi').fill('Latihan tetap berjalan setelah paket dimuat')

  await page.locator('#sumber-data > summary').click()
  await page.getByLabel('Data baru').fill('Koleksi latihan pecahan')
  await e.button('Tambah data').click()
  const data = page.locator('#sumber-data fieldset')
  await data.getByLabel('Asal').selectOption('bundled')
  await e.fill(data, { 'Isi atau bidang': 'ID, tingkat, soal, opsi, kunci, pembahasan', 'Masa simpan': 'Selama paket termuat', 'Pemilik dan izin': 'Dibaca semua siswa, diubah lewat rilis' })
  for (const box of [B, D]) await box.getByRole('checkbox', { name: /Koleksi latihan pecahan/ }).check()

  if (await e.button('Periksa ulang UI').isVisible()) await e.finishUi()
  await e.acknowledge()
  const out = await e.finish()
  expect(out.name).toBe('latihan-pecahan-satu-soal.prd')
  expect(sansRevision(out.text)).toBe(sansRevision(golden))
  await page.waitForTimeout(700)
  await page.screenshot({ path: 'test-results/shots/result.png' })
  await page.screenshot({ path: 'test-results/shots/all.png', fullPage: true })
  expect(outside).toEqual([])

  await e.saved()
  await page.reload()
  await e.button(/Latihan Pecahan/).click()
  await expect(page.locator('#f-purpose')).toHaveValue(PECAHAN.purpose)
  await e.acknowledge()
  const again = await e.finish()
  expect(sansRevision(again.text)).toBe(sansRevision(golden))
})
