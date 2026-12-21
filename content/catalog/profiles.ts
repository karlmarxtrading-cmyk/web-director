import type { ProfileDef } from '../../src/design/types.ts'

const HEAD = "'Space Grotesk', system-ui, sans-serif"
const BODY = "'DM Sans', system-ui, sans-serif"
const SERIF = "Georgia, 'Times New Roman', serif"
const MONO = "ui-monospace, 'DejaVu Sans Mono', Consolas, monospace"

export const PROFILES: ProfileDef[] = [
  {
    id: 'editorial', version: 1, name: 'Editorial mewah', focus: 'Citra dan judul',
    rules: ['Ruang lapang di sekitar citra dan judul', 'Hierarki editorial dengan satu judul dominan', 'Navigasi eksploratif yang tidak memaksa urutan'],
    principle: 'Citra dan judul memimpin. Keterangan mengikuti dalam ukuran yang jauh lebih kecil.',
    decoration: 'Garis tipis dan satu warna aksen. Tidak ada bayangan tebal atau stiker.',
    good: 'Satu foto besar dengan judul pendek dan ruang kosong di sekelilingnya.',
    bad: 'Enam kartu kecil dengan judul berukuran sama dan bersaing.',
    reason: 'Pembaca datang untuk mendapatkan kesan sebelum memilih arah.',
    tokens: { canvas: '#F6F1E7', surface: '#FFFDF8', ink: '#1E1A16', muted: '#635A4E', line: '#D8CDBB', primary: '#7A2E1D', onPrimary: '#FFFFFF', accent: '#D9C3A0', onAccent: '#1E1A16', fontHead: SERIF, fontBody: BODY, bodySize: 18, headSize: 72, notationSize: 24, space: 32, radius: 2, maxWidth: 1280, elevation: 'none', motionMs: 220, textBackground: 'solid' },
  },
  {
    id: 'terminal', version: 1, name: 'Terminal data', focus: 'Nilai, unit dan perubahan',
    rules: ['Angka tabular dengan kolom sejajar', 'Satuan selalu terlihat di dekat nilai', 'Dekorasi rendah agar perubahan mudah ditemukan'],
    principle: 'Nilai, satuan dan perubahan dibaca dalam satu gerakan mata.',
    decoration: 'Hanya garis pemisah. Warna dipakai untuk arah perubahan dan selalu disertai tanda.',
    good: '+4,2% dengan panah dan pembanding minggu lalu pada kolom yang sejajar.',
    bad: 'Angka berwarna tanpa satuan atau penjelasan pembanding.',
    reason: 'Pengguna membandingkan banyak nilai dalam waktu singkat.',
    tokens: { canvas: '#0E1412', surface: '#151D1A', ink: '#E4EFE9', muted: '#9DB3A8', line: '#2F403A', primary: '#63E6A0', onPrimary: '#08130D', accent: '#F2C14E', onAccent: '#17120A', fontHead: MONO, fontBody: MONO, bodySize: 16, headSize: 40, notationSize: 24, space: 16, radius: 4, maxWidth: 1440, elevation: 'none', motionMs: 140, textBackground: 'solid' },
  },
  {
    id: 'matematika', version: 1, name: 'Matematika', focus: 'Notasi dan langkah',
    rules: ['Area rumus luas dan tidak berdesakan', 'Tindakan sekunder tampil tenang', 'Pecahan tidak boleh terpotong pada lebar apa pun'],
    principle: 'Notasi menjadi pusat halaman. Satu tindakan utama mengikuti jawaban.',
    decoration: 'Tanpa ornamen di sekitar rumus. Warna hanya menandai pilihan dan tindakan.',
    good: 'Pecahan 24 px di tengah ruang kosong dengan satu tombol Periksa.',
    bad: 'Rumus sejajar dengan iklan, poin dan tiga tombol berwarna.',
    reason: 'Perhatian siswa perlu tetap pada soal dan langkahnya.',
    tokens: { canvas: '#FFFFFF', surface: '#FFFFFF', ink: '#17171B', muted: '#5A5A66', line: '#D9D9E3', primary: '#3034C9', onPrimary: '#FFFFFF', accent: '#E4E5FB', onAccent: '#17171B', fontHead: HEAD, fontBody: BODY, bodySize: 18, headSize: 40, notationSize: 24, space: 24, radius: 8, maxWidth: 720, elevation: 'none', motionMs: 160, textBackground: 'solid' },
  },
  {
    id: 'personal', version: 1, name: 'Personal', focus: 'Rutinitas dan progres',
    rules: ['Modul ramah dengan kalimat sehari-hari', 'Warna ekspresif selalu disertai label', 'Urutan mengikuti tugas hari ini'],
    principle: 'Hal yang perlu dikerjakan sekarang berada paling atas.',
    decoration: 'Bentuk membulat dan warna hangat. Ilustrasi kecil boleh menemani progres.',
    good: '“2 dari 3 selesai” dengan tugas berikutnya tepat di bawahnya.',
    bad: 'Lingkaran warna tanpa label yang harus ditebak artinya.',
    reason: 'Pengguna kembali setiap hari dan perlu cepat mengenali langkah berikutnya.',
    tokens: { canvas: '#FFF6EE', surface: '#FFFFFF', ink: '#2B1D33', muted: '#6A5872', line: '#EBD9CC', primary: '#7A3FA0', onPrimary: '#FFFFFF', accent: '#FFC857', onAccent: '#2B1D33', fontHead: HEAD, fontBody: BODY, bodySize: 17, headSize: 44, notationSize: 24, space: 20, radius: 20, maxWidth: 1120, elevation: 'tipis', motionMs: 200, textBackground: 'solid' },
  },
  {
    id: 'operasional', version: 1, name: 'Operasional', focus: 'Keputusan berulang',
    rules: ['Filter tetap mudah dijangkau', 'Penanda status memakai teks dan bentuk', 'Aksi massal terpisah dari aksi per baris'],
    principle: 'Keputusan yang diulang harus selalu berada di tempat yang sama.',
    decoration: 'Permukaan datar. Warna status terbatas dan selalu berlabel.',
    good: 'Aksi massal muncul di atas tabel dengan jumlah baris terpilih.',
    bad: 'Tombol hapus massal di antara tombol edit setiap baris.',
    reason: 'Kesalahan kecil yang berulang mahal, sehingga letak perlu dapat diprediksi.',
    tokens: { canvas: '#F3F5F7', surface: '#FFFFFF', ink: '#1B2733', muted: '#556472', line: '#D3DAE1', primary: '#0B6E66', onPrimary: '#FFFFFF', accent: '#F2B84B', onAccent: '#1B2733', fontHead: HEAD, fontBody: BODY, bodySize: 16, headSize: 36, notationSize: 24, space: 16, radius: 8, maxWidth: 1360, elevation: 'tipis', motionMs: 140, textBackground: 'solid' },
  },
  {
    id: 'kreatif', version: 1, name: 'Kreatif', focus: 'Karya pengguna',
    rules: ['Kanvas dominan dan bebas gangguan', 'Alat muncul sesuai objek yang dipilih', 'Jalan kembali dari mode fokus selalu terlihat'],
    principle: 'Karya pengguna menempati ruang terbesar. Alat berada di tepi.',
    decoration: 'Antarmuka gelap dan tenang agar warna karya tidak terpengaruh.',
    good: 'Panel sifat hanya menampilkan pengaturan objek terpilih.',
    bad: 'Kanvas tertutup lima panel alat yang selalu terbuka.',
    reason: 'Pengguna menilai karya, sehingga alat tidak boleh mendominasi.',
    tokens: { canvas: '#1D1B26', surface: '#282536', ink: '#F4F1FA', muted: '#BBB4CC', line: '#45405A', primary: '#FF8A5B', onPrimary: '#2A0F04', accent: '#8EE3C8', onAccent: '#10241D', fontHead: HEAD, fontBody: BODY, bodySize: 16, headSize: 36, notationSize: 24, space: 16, radius: 12, maxWidth: 1440, elevation: 'sedang', motionMs: 180, textBackground: 'solid' },
  },
]
