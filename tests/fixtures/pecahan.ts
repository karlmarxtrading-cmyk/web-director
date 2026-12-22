import { Build } from './build.ts'

/** Isian contoh kerja PRD §12. Dipakai uji golden dan ditik ulang lewat UI pada uji E2E. */
export const PECAHAN = {
  name: 'Latihan Pecahan — Satu Soal',
  purpose: 'Siswa memilih satu latihan pecahan, menjawab, dan melihat pembahasan tanpa akun.',
  prohibitions: 'Tidak menyimpan riwayat setelah sesi.',
}

export function pecahan(): Build {
  const b = new Build(PECAHAN.name)
  b.do({ op: 'project/update', patch: { purpose: PECAHAN.purpose, purposeDone: true } }, { op: 'constraints/update', patch: { account: 'forbidden', data: 'device-only', prohibitions: PECAHAN.prohibitions, task: 'latihan' } })
  const p1 = b.addPage('Pilih latihan', 'T08', 'core', 'daftar')
  b.do({
    op: 'profile/set',
    profile: { id: 'matematika', source: 'Profil Matematika, disesuaikan pemilik', tokens: { canvas: '#FFFFFF', surface: '#FFFFFF', ink: '#17171B', muted: '#5A5A66', line: '#D9D9E3', primary: '#3034C9', onPrimary: '#FFFFFF', accent: '#E4E5FB', onAccent: '#17171B', fontHead: "'Space Grotesk', system-ui, sans-serif", fontBody: "'DM Sans', system-ui, sans-serif", bodySize: 18, headSize: 40, notationSize: 24, space: 8, radius: 8, maxWidth: 720, elevation: 'none', motionMs: 160, textBackground: 'solid' } },
  })
  const p2 = b.addPage('Kerjakan satu soal', 'T11')
  b.do({ op: 'page/update', pageId: p1.id, patch: { terminal: true, terminalNote: 'Tutup aplikasi kapan saja. Tidak ada riwayat yang disimpan.' } })

  b.do({ op: 'data/add', name: 'Koleksi latihan pecahan' })
  const d = Object.values(b.p.dataSources)[0]
  if (!d) throw new Error('data')
  b.do({ op: 'data/update', dataId: d.id, patch: { origin: 'bundled', fields: 'ID, tingkat, soal, opsi, kunci, pembahasan', retention: 'Selama paket termuat', owner: 'Dibaca semua siswa, diubah lewat rilis' } })

  const [c1, c2, c3, c4, c5] = ['C001', 'C002', 'C003', 'C004', 'C005'].map((k) => b.comp(k)) as [ReturnType<Build['comp']>, ReturnType<Build['comp']>, ReturnType<Build['comp']>, ReturnType<Build['comp']>, ReturnType<Build['comp']>]
  b.do(
    { op: 'component/update', componentId: c1.id, patch: { label: 'Filter tingkat', purpose: 'Mempersempit latihan menurut tingkat kesulitan.', states: { fields: 'Tingkat (pilihan tunggal): Semua, Mudah, Sedang', required: 'Selalu ada satu pilihan, awalnya Semua', validation: 'Hanya tiga nilai tersebut', receiver: 'Daftar latihan C002' } } },
    { op: 'action/add', componentId: c1.id, kind: 'filter', label: 'Saring latihan' },
    { op: 'component/update', componentId: c2.id, patch: { label: 'Kartu latihan', purpose: 'Membuka soal yang dipilih siswa.', dataRefs: [d.id], states: { entity: 'Latihan pecahan', columns: 'Judul, tingkat, jumlah soal', order: 'Tingkat dari mudah, lalu judul A–Z', empty: 'Belum ada latihan', noResult: 'Tidak ada latihan pada tingkat ini. Tampilkan Reset', loading: 'Tidak ada, semua data termuat bersama paket' } } },
    { op: 'action/add', componentId: c2.id, kind: 'navigate', label: 'Buka latihan' },
    { op: 'component/update', componentId: c3.id, patch: { label: 'Periksa jawaban', purpose: 'Memeriksa pilihan dan menampilkan pembahasan.' } },
    { op: 'action/add', componentId: c3.id, kind: 'validate', label: 'Periksa jawaban' },
    { op: 'component/update', componentId: c4.id, patch: { label: 'Pembahasan', purpose: 'Menjelaskan langkah penyelesaian.', dataRefs: [d.id], states: { source: 'Hasil teks, nilai dan langkah dari soal yang dijawab', empty: 'Tersembunyi sebelum pemeriksaan sah' } } },
    { op: 'component/update', componentId: c5.id, patch: { label: 'Kembali ke daftar', purpose: 'Mengembalikan siswa ke daftar latihan.', states: { returning: 'Filter dipertahankan selama sesi' } } },
    { op: 'action/add', componentId: c5.id, kind: 'navigate', label: 'Kembali ke daftar' },
  )
  b.do(
    { op: 'action/update', actionId: b.action('A001').id, patch: { trigger: 'Siswa memilih Semua, Mudah atau Sedang', success: 'Daftar hanya memuat latihan pada tingkat terpilih', failure: 'Tidak ada latihan pada tingkat ini', recovery: 'Tampilkan Reset yang memilih Semua' } },
    { op: 'action/update', actionId: b.action('A002').id, patch: { trigger: 'Siswa memilih satu kartu', target: { type: 'page', pageId: p2.id }, success: 'P002 terbuka dengan ID soal yang dipilih', canFail: true, failure: 'Latihan tidak ditemukan', recovery: 'Tetap di P001 dan pilih latihan lain' } },
    { op: 'action/update', actionId: b.action('A003').id, patch: { trigger: 'Siswa menekan Periksa', guards: 'Tepat satu opsi dipilih', success: 'Nilai 1 jika ID opsi sama dengan kunci, 0 jika berbeda, lalu pembahasan terlihat', failure: 'Pilih satu jawaban', recovery: 'Fokus pindah ke kelompok opsi, pembahasan tetap tersembunyi dan belum ada nilai' } },
    { op: 'action/update', actionId: b.action('A004').id, patch: { trigger: 'Siswa menekan Kembali ke daftar', target: { type: 'page', pageId: p1.id }, success: 'P001 terbuka dengan filter yang sama' } },
  )
  b.engine('E05', { source: 'Koleksi latihan bawaan', keys: 'Semua, Mudah, Sedang', order: 'Tingkat dari mudah, lalu judul A–Z', tie: 'ID soal menaik', reset: 'Tombol Reset memilih Semua' }, ['A001'])
  b.engine('E06', { formula: '1 jika ID opsi sama dengan ID kunci, 0 jika berbeda', unit: 'poin', range: '0 sampai 1', rounding: 'Tanpa pembulatan', edge: 'Jawaban kosong tidak dinilai' }, ['A003'])
  b.engine('E07', { rules: 'Jawaban: tepat satu opsi', limits: 'Minimal satu, maksimal satu', timing: 'Saat menekan Periksa', message: 'Pilih satu jawaban' }, ['A003'])
  b.engine('E18', { mode: 'full', start: 'Setelah paket latihan selesai dimuat', data: 'Soal, opsi, kunci dan pembahasan', capacity: 'Seluruh koleksi bawaan' }, [], 'Latihan tetap berjalan setelah paket dimuat')
  return b.ack()
}
