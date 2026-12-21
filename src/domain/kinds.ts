import type { ComponentKind } from '../design/types.ts'
import type { ActionKind } from './types.ts'

export interface KindField { key: string; label: string; hint: string; required: boolean }
export interface KindContract { name: string; needsAction: boolean; question: string; fields: KindField[]; access: string }

const f = (key: string, label: string, hint: string, required = true): KindField => ({ key, label, hint, required })

/** Kontrak UX per jenis komponen menurut PRD §3. */
export const KIND_CONTRACTS: Record<ComponentKind, KindContract> = {
  card: { name: 'Kartu informasi', needsAction: false, question: 'Informasi apa yang harus dipahami orang dari bagian ini?', access: 'Dibaca sebagai teks biasa. Tidak tampak dapat ditekan bila tidak punya aksi.', fields: [f('source', 'Isi atau sumber data', 'Misalnya: nilai dan langkah dari soal yang dijawab'), f('empty', 'Jika datanya kosong', 'Bedakan nilai 0 dari data yang belum ada')] },
  nav: { name: 'Navigasi', needsAction: true, question: 'Ke mana saja orang bisa berpindah dari sini?', access: 'Berupa daftar tautan. Tujuan aktif ditandai dengan teks dan aria-current.', fields: [f('returning', 'Perilaku saat kembali', 'Misalnya: saringan tetap sama selama sesi')] },
  button: { name: 'Tombol', needsAction: true, question: 'Apa yang terjadi setelah ditekan?', access: 'Berupa tombol asli dengan nama yang menyebut tindakannya.', fields: [] },
  form: { name: 'Formulir', needsAction: true, question: 'Apa yang diisi dan siapa yang memerlukannya?', access: 'Setiap isian berlabel. Pesan kesalahan tertaut ke isian terkait.', fields: [f('fields', 'Daftar isian dan tipenya', 'Misalnya: tingkat (pilihan), nama (teks pendek)'), f('required', 'Isian wajib dan opsional', 'Sebut mana yang boleh kosong'), f('validation', 'Aturan isian yang sah', 'Misalnya: tepat satu pilihan'), f('receiver', 'Penerima atau pemakai isian', 'Misalnya: daftar latihan di halaman ini')] },
  list: { name: 'Daftar atau tabel', needsAction: false, question: 'Kumpulan apa yang ditampilkan dan untuk apa?', access: 'Memakai daftar atau tabel semantik. Tiap baris punya nama yang jelas.', fields: [f('entity', 'Yang ditampilkan', 'Misalnya: latihan pecahan'), f('columns', 'Kolom atau keterangan tiap baris', 'Misalnya: judul, tingkat, jumlah soal'), f('order', 'Urutan awal', 'Misalnya: tingkat lalu judul'), f('empty', 'Jika belum ada data', 'Misalnya: tampilkan “Belum ada latihan”'), f('noResult', 'Jika pencarian tidak menemukan apa pun', 'Misalnya: tampilkan tombol Reset'), f('loading', 'Saat memuat dan halaman berikutnya', 'Tulis “tidak ada” bila semua data langsung tersedia')] },
  chart: { name: 'Grafik', needsAction: false, question: 'Pertanyaan apa yang dijawab grafik ini?', access: 'Disertai ringkasan teks atau tabel yang setara.', fields: [f('metric', 'Ukuran yang ditampilkan', 'Misalnya: jawaban benar pertama'), f('unit', 'Satuan', 'Misalnya: persen'), f('period', 'Periode', 'Misalnya: 7 hari terakhir'), f('source', 'Sumber data', 'Misalnya: hasil latihan di perangkat ini'), f('textEquivalent', 'Ringkasan teks atau tabel pengganti', 'Misalnya: tabel nilai per hari di bawah grafik'), f('stale', 'Jika data sudah usang', 'Misalnya: tampilkan waktu pembaruan terakhir')] },
  dialog: { name: 'Dialog', needsAction: true, question: 'Keputusan apa yang harus dibuat di sini?', access: 'Fokus masuk ke dialog lalu kembali ke pemicunya. Escape membatalkan.', fields: [f('opener', 'Yang membuka dialog', 'Misalnya: tombol Hapus di tabel'), f('decision', 'Keputusan yang diminta', 'Misalnya: hapus dua pesanan'), f('cancel', 'Jika dibatalkan', 'Misalnya: tidak ada yang berubah'), f('consequence', 'Akibat jika disetujui', 'Misalnya: pesanan hilang permanen')] },
  media: { name: 'Media', needsAction: false, question: 'Apa yang disampaikan gambar atau karya ini?', access: 'Punya teks alternatif sesuai tujuannya.', fields: [f('source', 'Sumber media', 'Misalnya: foto milik studio'), f('alt', 'Teks pengganti', 'Tulis apa yang perlu diketahui orang yang tidak melihatnya'), f('fallback', 'Jika gagal dimuat', 'Misalnya: judul dan tombol tetap tampil')] },
  toolbar: { name: 'Header atau toolbar', needsAction: true, question: 'Perintah apa saja yang tersedia di sini?', access: 'Tiap perintah berupa tombol bernama. Status aktif juga ditulis.', fields: [f('scope', 'Berlaku untuk apa', 'Misalnya: baris yang sedang dipilih'), f('activeState', 'Tanda status aktif', 'Misalnya: teks “2 dipilih” dan garis bawah')] },
}

/** Bidang yang harus terisi agar komponen dihitung lengkap. */
export interface ActionKindDef {
  name: string
  target: 'none' | 'page' | 'url' | 'component' | 'history'
  /** Salah satu engine berikut harus aktif dan terhubung. Kosong berarti tidak perlu engine. */
  anyOf: string[]
  canFail: boolean
  /** Tujuan halaman boleh ditambahkan setelah aksi berhasil. */
  optionalPage?: boolean
}

const a = (name: string, anyOf: string[] = [], canFail = anyOf.length > 0, target: ActionKindDef['target'] = 'none', optionalPage = false): ActionKindDef => ({ name, anyOf, canFail, target, optionalPage })

export const ACTION_KINDS: Record<ActionKind, ActionKindDef> = {
  display: a('Tampilkan rincian'),
  navigate: a('Pindah halaman', [], false, 'page'),
  external: a('Buka alamat luar', [], true, 'url'),
  anchor: a('Ke bagian di halaman ini', [], false, 'component'),
  back: a('Kembali', [], false, 'history'),
  select: a('Pilih item'),
  filter: a('Saring atau urutkan', ['E05']),
  search: a('Cari', ['E04']),
  compute: a('Hitung', ['E06']),
  validate: a('Periksa isian', ['E07']),
  save: a('Simpan', ['E21', 'E03', 'E22'], true, 'none', true),
  create: a('Tambah data', ['E03'], true, 'none', true),
  update: a('Ubah data', ['E03'], true, 'none', true),
  delete: a('Hapus data', ['E03', 'E12'], true, 'none', true),
  approve: a('Setujui atau ubah status', ['E10'], true, 'none', true),
  import: a('Impor data', ['E14']),
  export: a('Ekspor data', ['E13']),
  upload: a('Tambah berkas', ['E12']),
  backup: a('Cadangkan atau pulihkan', ['E16']),
  sync: a('Sinkronkan', ['E19']),
  login: a('Masuk', ['E01'], true, 'none', true),
  logout: a('Keluar', ['E01'], true, 'none', true),
  pay: a('Bayar', ['E08'], true, 'none', true),
  notify: a('Kirim pemberitahuan', ['E09']),
  schedule: a('Jadwalkan', ['E23']),
  report: a('Buat laporan', ['E20']),
  language: a('Ganti bahasa', ['E15']),
  integrate: a('Teruskan ke layanan lain', ['E22']),
  custom: a('Tindakan khusus', ['X']),
}

export const PAGE_ROLES: Record<string, string> = {
  awal: 'Pembuka', daftar: 'Daftar pilihan', tugas: 'Tempat mengerjakan', hasil: 'Hasil', informasi: 'Informasi', pengaturan: 'Pengaturan',
}
