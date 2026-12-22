import { circle, line, path, rect, text } from '../../src/design/svg.ts'

const INK = '#17171B', BLUE = '#3034C9', LIME = '#DAFA70', CORAL = '#FF826B', PAPER = '#F8F7F2', WHITE = '#FFFFFF', SKY = '#DfE1FA'.toUpperCase()
const F = "'DM Sans', system-ui, sans-serif"
const tx = (x: number, y: number, s: string, size = 12, fill = INK, anchor: 'start' | 'middle' | 'end' = 'start', weight = 600) => text(x, y, s, { size, fill, font: F, anchor, weight })
const p = (d: string, fill = 'none', stroke = INK, sw = 2.5) => path(d, fill, stroke, sw)
const box = (x: number, y: number, w: number, h: number, fill = WHITE, r = 6) => rect(x, y, w, h, fill, r, INK, 2.5)
const doc = (x: number, y: number, fill = WHITE, s = 1) => p(`M${x} ${y} h${34 * s} l${14 * s} ${14 * s} v${46 * s} h${-48 * s} Z M${x + 34 * s} ${y} v${14 * s} h${14 * s}`, fill) + [26, 36, 46].map((d) => line(x + 8 * s, y + d * s, x + (d === 46 ? 28 : 40) * s, y + d * s, INK, 2)).join('')
const person = (x: number, y: number, c: string, s = 1) => p(`M${x - 18 * s} ${y + 40 * s} c0 ${-26 * s} ${36 * s} ${-26 * s} ${36 * s} 0 Z`, c) + circle(x, y + 6 * s, 11 * s, WHITE, INK, 2.5)
const phone = (x: number, y: number, fill = WHITE, w = 50, h = 90) => rect(x, y, w, h, INK, 9) + rect(x + 4, y + 8, w - 8, h - 18, fill, 3) + circle(x + w / 2, y + h - 5, 2, WHITE)
const arrow = (x1: number, y1: number, x2: number, y2: number, c = INK) => {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const q = (d: number) => `${(x2 - 10 * Math.cos(a + d)).toFixed(1)} ${(y2 - 10 * Math.sin(a + d)).toFixed(1)}`
  return line(x1, y1, x2, y2, c, 3) + path(`M${q(0.55)} L${x2} ${y2} L${q(-0.55)}`, 'none', c, 3)
}
const tick = (x: number, y: number, r = 13, c = LIME) => circle(x, y, r, c, INK, 2.5) + p(`M${x - r * 0.45} ${y} l${r * 0.35} ${r * 0.38} l${r * 0.6} ${-r * 0.75}`)
const cross = (x: number, y: number, r = 13) => circle(x, y, r, CORAL, INK, 2.5) + p(`M${x - r * 0.4} ${y - r * 0.4} l${r * 0.8} ${r * 0.8} M${x + r * 0.4} ${y - r * 0.4} l${-r * 0.8} ${r * 0.8}`)
const cloud = (x: number, y: number, fill = WHITE) => p(`M${x} ${y + 34} c-22 0 -20 -28 2 -27 c4 -22 36 -22 40 -3 c22 -6 30 30 6 30 Z`, fill)
const lock = (x: number, y: number, c = LIME) => p(`M${x + 7} ${y} v-9 c0 -16 22 -16 22 0 v9`) + box(x, y, 36, 28, c) + circle(x + 18, y + 12, 3.5, INK) + line(x + 18, y + 12, x + 18, y + 20, INK, 3)
const cyl = (x: number, y: number, c: string) => p(`M${x} ${y} v44 c0 14 56 14 56 0 v-44 c0 14 -56 14 -56 0 c0 -14 56 -14 56 0 M${x} ${y + 22} c0 14 56 14 56 0`, c)

const wrap = (w: number, h: number, body: string, bg = PAPER) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg === 'none' ? '' : rect(0, 0, w, h, bg)}${body}</svg>`

const engines: Record<string, [string, string]> = {
  E01: ['Seseorang menunjukkan kunci dan pintu terbuka untuknya', person(58, 58, BLUE) + p('M84 78 h26 m-8 0 v8 m-8 -8 v6') + circle(84, 78, 7, LIME, INK, 2.5) + p('M140 122 V26 h58 v96') + p('M140 26 l34 14 v96 l-34 -14 Z', CORAL) + circle(166, 86, 3.5, INK)],
  E02: ['Dua orang di depan pintu yang sama, satu diterima dan satu ditolak', person(52, 24, BLUE, 0.8) + person(52, 82, CORAL, 0.8) + arrow(80, 46, 128, 46) + arrow(80, 104, 114, 104) + cross(130, 104) + box(150, 20, 64, 110, SKY) + tick(182, 46) + lock(164, 92)],
  E03: ['Satu baris data ditambah, diubah, dan dihapus dalam daftar', box(46, 18, 148, 114) + [0, 1, 2, 3].map((i) => line(46, 46 + i * 28, 194, 46 + i * 28, INK, 2)).join('') + rect(48, 48, 144, 25, LIME) + tx(58, 37, 'Soal 1') + tx(58, 65, 'Soal 2') + tx(58, 93, 'Soal 3') + p('M160 68 l18 -18 l6 6 l-18 18 l-8 2 Z', CORAL) + p('M58 114 h12 M64 108 v12', 'none', BLUE, 3) + tx(76, 120, 'Baru', 12, BLUE) + p('M166 82 l12 12 M178 82 l-12 12')],
  E04: ['Kaca pembesar menemukan satu kartu di antara banyak kartu', [0, 1, 2, 3, 4, 5].map((i) => box(30 + (i % 3) * 62, 20 + Math.floor(i / 3) * 58, 50, 46, i === 4 ? LIME : WHITE)).join('') + circle(118, 98, 32, 'none', BLUE, 6) + p('M141 121 l24 20', 'none', BLUE, 9) + tx(117, 105, 'topik', 14, INK, 'middle')],
  E05: ['Kartu acak melewati saringan lalu keluar berurutan', [[26, 24, CORAL, 30], [40, 62, LIME, 14], [22, 96, BLUE, 22]].map(([x, y, c, h]) => rect(Number(x), Number(y), Number(h) + 18, 22, String(c), 4, INK, 2.5)).join('') + p('M100 24 h52 l-18 42 v44 l-16 14 v-58 Z', SKY) + [[LIME, 32], [BLUE, 44], [CORAL, 56]].map(([c, w], i) => rect(170, 30 + i * 34, Number(w), 22, String(c), 4, INK, 2.5)).join('')],
  E06: ['Dua angka digabung menjadi satu hasil', box(22, 48, 48, 54, SKY) + tx(46, 84, '3', 28, INK, 'middle') + tx(86, 84, '×', 28, INK, 'middle') + box(102, 48, 48, 54, SKY) + tx(126, 84, '4', 28, INK, 'middle') + tx(166, 84, '=', 28, INK, 'middle') + box(180, 42, 48, 66, LIME) + tx(204, 85, '12', 28, INK, 'middle')],
  E07: ['Isian yang tepat pada batas lolos dan yang melewati batas ditolak', box(28, 24, 132, 40) + tx(42, 50, 'Nilai 100', 16) + tick(186, 44) + box(28, 84, 132, 40, '#FFE3DD') + tx(42, 110, 'Nilai 101', 16) + cross(186, 104) + tx(208, 109, 'Maks', 10) + tx(208, 49, 'Sah', 10)],
  E08: ['Uang ditukar dengan tanda terima yang memiliki satu nomor pesanan', box(20, 52, 84, 50, LIME) + circle(62, 77, 14, WHITE, INK, 2.5) + tx(62, 82, 'Rp', 13, INK, 'middle') + arrow(112, 77, 142, 77) + p('M154 18 h66 v112 l-11 -8 l-11 8 l-11 -8 l-11 8 l-11 -8 l-11 8 Z', WHITE) + tx(164, 42, 'Lunas', 15) + line(164, 54, 210, 54, INK, 2) + line(164, 66, 198, 66, INK, 2) + tick(187, 94)],
  E09: ['Ponsel berbunyi ketika tugas selesai', phone(40, 26, SKY, 58, 104) + p('M58 84 c0 -34 22 -34 22 0 l5 8 h-32 Z', CORAL) + circle(69, 97, 4, INK) + p('M108 58 c8 10 8 24 0 34 M120 48 c13 18 13 36 0 54', 'none', BLUE, 3.5) + box(142, 50, 82, 46, LIME) + tx(152, 70, 'Tugas', 13) + tx(152, 87, 'selesai', 13)],
  E10: ['Dokumen bergerak dari draf, diperiksa, sampai disetujui', [[16, SKY, 'Draf'], [94, LIME, 'Diperiksa'], [172, WHITE, 'Disetujui']].map(([x, c, l]) => doc(Number(x), 28, String(c)) + tx(Number(x) + 24, 116, String(l), 12, INK, 'middle')).join('') + arrow(68, 58, 88, 58) + arrow(146, 58, 166, 58) + tick(212, 90, 11)],
  E11: ['Titik peristiwa dihitung menjadi tren yang naik', p('M32 20 V122 H216') + [[52, 96], [84, 84], [116, 88], [148, 58], [180, 44]].map(([x, y], i) => rect(Number(x) - 9, Number(y), 18, 122 - Number(y), i === 4 ? BLUE : SKY, 0, INK, 2)).join('') + p('M52 82 L84 68 L116 74 L148 42 L180 28', 'none', CORAL, 4) + circle(180, 28, 6, LIME, INK, 2.5)],
  E12: ['Beberapa berkas masuk ke satu map dengan batas ukuran', doc(60, 12, SKY, 0.9) + doc(112, 6, LIME, 0.9) + p('M36 54 h48 l10 12 h108 v68 h-166 Z', CORAL) + box(140, 92, 48, 26) + tx(164, 110, '5 MB', 12, INK, 'middle')],
  E13: ['Baris tabel keluar dari aplikasi menjadi satu berkas unduhan', box(20, 24, 92, 102) + [0, 1, 2].map((i) => line(20, 50 + i * 25, 112, 50 + i * 25, INK, 2)).join('') + line(62, 24, 62, 126, INK, 2) + arrow(122, 75, 154, 75, BLUE) + doc(166, 36, LIME, 1.1) + tx(192, 122, 'CSV', 14, INK, 'middle')],
  E14: ['Isi berkas diperiksa sebelum masuk, baris rusak disisihkan', doc(16, 36, WHITE, 1.1) + arrow(76, 70, 104, 70, BLUE) + p('M110 26 h20 v96 h-20 Z', LIME) + arrow(138, 56, 160, 56) + box(168, 26, 56, 60, SKY) + line(176, 44, 214, 44, INK, 2) + line(176, 58, 214, 58, INK, 2) + line(176, 72, 204, 72, INK, 2) + arrow(120, 122, 156, 122, CORAL) + cross(178, 122, 12)],
  E15: ['Satu isi yang sama tampil dalam dua bahasa', p('M20 26 h96 v58 h-60 l-16 18 v-18 h-20 Z', SKY) + tx(68, 62, 'Simpan', 18, INK, 'middle') + p('M224 56 h-96 v58 h60 l16 18 v-18 h20 Z', LIME) + tx(176, 92, 'Save', 18, INK, 'middle')],
  E16: ['Salinan disimpan lalu dipulihkan ke perangkat baru', phone(22, 24, SKY, 54, 100) + arrow(84, 62, 104, 62, BLUE) + box(110, 40, 36, 44, LIME) + rect(117, 40, 20, 14, WHITE, 0, INK, 2) + rect(117, 64, 22, 20, WHITE, 0, INK, 2) + arrow(152, 62, 172, 62, BLUE) + phone(178, 24, SKY, 54, 100) + tick(205, 66, 12)],
  E17: ['Urutan jejak perubahan lengkap dengan pelaku dan waktu', line(44, 20, 44, 130, INK, 3) + [[32, BLUE, 'Rani · 08.10'], [74, CORAL, 'Bayu · 08.42'], [116, LIME, 'Rani · 09.05']].map(([y, c, l]) => circle(44, Number(y), 9, String(c), INK, 2.5) + box(66, Number(y) - 15, 142, 30) + tx(78, Number(y) + 5, String(l), 13)).join('')],
  E18: ['Aplikasi tetap bekerja ketika sinyal terputus', phone(34, 22, LIME, 60, 106) + tick(64, 72, 15) + cloud(152, 40, SKY) + p('M136 26 l78 72', 'none', CORAL, 6) + p('M106 68 h10 M122 68 h10', 'none', INK, 3) + tx(172, 122, 'Tetap jalan', 14, INK, 'middle')],
  E19: ['Dua salinan data berhadapan dan perbedaannya diputuskan', doc(28, 34, SKY, 1.15) + doc(158, 34, LIME, 1.15) + tx(54, 128, 'v7', 14, INK, 'middle') + tx(184, 128, 'v8', 14, INK, 'middle') + arrow(92, 56, 148, 56, BLUE) + arrow(148, 82, 92, 82, CORAL) + circle(120, 69, 0.1, INK)],
  E20: ['Catatan harian diringkas menjadi satu laporan bulanan', [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => rect(20 + (i % 3) * 26, 36 + Math.floor(i / 3) * 26, 20, 20, i % 4 === 0 ? CORAL : SKY, 3, INK, 2)).join('') + arrow(104, 72, 132, 72, BLUE) + box(144, 18, 78, 114) + tx(154, 40, 'Oktober', 13) + [22, 36, 28].map((h, i) => rect(156 + i * 20, 94 - h, 14, h, i === 1 ? BLUE : LIME, 0, INK, 2)).join('') + line(154, 106, 210, 106, INK, 2) + line(154, 118, 196, 118, INK, 2)],
  E21: ['Progres disimpan ke wadah dan bisa dibaca lagi', doc(28, 40, LIME, 1.1) + arrow(90, 62, 128, 62, BLUE) + arrow(128, 86, 90, 86, CORAL) + cyl(144, 48, SKY) + tx(172, 128, 'Isi 40%', 12, INK, 'middle')],
  E22: ['Aplikasi meneruskan pesanan ke layanan lain lewat sambungan', box(20, 40, 68, 66, LIME) + tx(54, 78, 'Kamu', 14, INK, 'middle') + box(152, 40, 68, 66, SKY) + tx(186, 78, 'Mitra', 14, INK, 'middle') + p('M88 73 h18 M152 73 h-18', 'none', INK, 4) + p('M106 62 h10 v22 h-10 Z M124 62 h10 v22 h-10 Z', CORAL)],
  E23: ['Pekerjaan berjalan pada jam yang sudah ditentukan', box(26, 34, 90, 90) + rect(27, 35, 88, 24, CORAL) + tx(71, 53, 'Senin', 13, INK, 'middle') + tx(71, 102, '07.00', 24, INK, 'middle') + arrow(126, 78, 152, 78, BLUE) + doc(166, 42, LIME, 1.1) + p('M46 26 v14 M96 26 v14', 'none', INK, 4)],
  E24: ['Dua orang mengubah catatan yang sama dan melihat perubahan masing-masing', person(36, 66, BLUE, 0.9) + person(204, 66, CORAL, 0.9) + box(72, 22, 96, 102) + rect(82, 38, 64, 12, SKY) + rect(82, 60, 76, 12, LIME) + rect(82, 82, 52, 12, '#FFD0C6') + p('M146 38 v14', 'none', BLUE, 3) + p('M134 82 v14', 'none', CORAL, 3)],
}

const mini = (x: number, y: number, w: number, h: number, kind: 0 | 1 | 2) =>
  rect(x + 6, y + 7, w, h, INK, 10) + rect(x, y, w, h, WHITE, 10, INK, 3) + rect(x + 14, y + 16, 14, 14, kind === 0 ? CORAL : kind === 1 ? BLUE : LIME, 3) + rect(x + w - 60, y + 20, 46, 6, INK, 3) +
  (kind === 0
    ? [0, 1, 2].map((i) => rect(x + 14, y + 48 + i * 38, w - 28, 29, i === 1 ? LIME : PAPER, 6, INK, 2) + rect(x + 26, y + 60 + i * 38, w * 0.4, 6, INK, 3)).join('')
    : kind === 1
      ? rect(x + 14, y + 46, w - 28, 54, SKY, 6, INK, 2) + tx(x + w / 2, y + 82, '¾', 32, INK, 'middle') + rect(x + 14, y + 114, w - 28, 30, BLUE, 6) + rect(x + w / 2 - 24, y + 126, 48, 6, WHITE, 3)
      : circle(x + w / 2, y + 82, 30, LIME, INK, 3) + p(`M${x + w / 2 - 13} ${y + 83} l9 10 l18 -21`, 'none', INK, 5) + rect(x + 30, y + 128, w - 60, 7, INK, 3) + rect(x + 46, y + 142, w - 92, 7, INK, 3))

const hero = wrap(720, 560,
  circle(150, 120, 92, LIME) + rect(470, 330, 210, 190, CORAL, 24) + p('M60 420 c60 -50 110 30 170 -10', 'none', CORAL, 10) +
  mini(48, 92, 190, 172, 0) + mini(268, 44, 176, 168, 1) + mini(482, 104, 184, 170, 2) +
  p('M242 170 c14 -34 12 -40 22 -42', 'none', BLUE, 5) + p('M448 128 c18 6 20 30 30 44', 'none', BLUE, 5) + circle(242, 172, 7, BLUE) + circle(448, 128, 7, BLUE) +
  p('M143 272 C143 350 250 330 262 366 M356 220 V336 M574 282 C574 350 470 336 456 366', 'none', INK, 4) +
  rect(236, 346, 250, 196, INK, 8) + rect(228, 338, 250, 196, WHITE, 8, INK, 3) + tx(250, 372, 'PRD', 24) + rect(304, 358, 84, 14, LIME) +
  [0, 1, 2, 3].map((i) => circle(258, 402 + i * 32, 8, [CORAL, BLUE, LIME, SKY][i] ?? '', INK, 2) + rect(278, 396 + i * 32, [160, 120, 172, 96][i] ?? 0, 5, INK, 2) + rect(278, 406 + i * 32, [110, 150, 90, 130][i] ?? 0, 5, '#9A9AA4', 2)).join('') +
  p('M530 380 l64 26 l-26 10 l24 32 l-13 9 l-24 -32 l-17 21 Z', WHITE, INK, 4), 'none')

const states: Record<string, [string, string]> = {
  'empty-project': ['Lembar kosong dengan pensil siap dipakai', rect(94, 28, 136, 164, INK, 8) + rect(86, 20, 136, 164, WHITE, 8, INK, 3) + p('M108 52 h70 M108 76 h40', 'none', '#B9B9C2', 5) + p('M150 150 l92 -92 l18 18 l-92 92 l-26 8 Z M242 58 l18 18', CORAL, INK, 3) + circle(62, 66, 22, LIME)],
  'empty-filter': ['Saringan tanpa kartu yang lolos dan tombol untuk mengulang', p('M92 34 h136 l-48 66 v56 l-40 24 v-80 Z', SKY, INK, 3) + p('M52 60 h20 M46 84 h30 M250 60 h20 M246 84 h30', 'none', CORAL, 6) + circle(238, 156, 24, LIME, INK, 3) + p('M228 156 a10 10 0 1 1 4 8 M228 146 v10 h10', 'none', INK, 3)],
  conflict: ['Dua pilihan bertabrakan pada satu jalur', box(34, 74, 104, 56, SKY) + tx(86, 108, 'Luring penuh', 15, INK, 'middle') + box(184, 74, 104, 56, CORAL) + tx(236, 108, 'Bayar daring', 15, INK, 'middle') + p('M161 44 l-12 44 h22 l-14 60', 'none', INK, 6) + p('M161 44 l-12 44 h22 l-14 60', 'none', LIME, 3) + circle(161, 26, 14, LIME, INK, 3) + tx(161, 32, '!', 17, INK, 'middle')],
  recovery: ['Salinan lama kembali menjadi lembar kerja', doc(60, 62, SKY, 1.6) + doc(186, 44, LIME, 1.9) + p('M146 160 c20 30 60 30 74 6 M220 166 l-16 0 M220 166 l2 16', 'none', BLUE, 5) + tx(98, 182, 'Cadangan', 13, INK, 'middle')],
  'export-ready': ['Dokumen PRD siap berada di baki unduhan', p('M52 128 v52 h216 v-52', 'none', INK, 5) + rect(108, 22, 104, 128, WHITE, 6, INK, 3) + tx(124, 52, 'PRD', 20) + rect(124, 64, 70, 5, INK) + rect(124, 78, 52, 5, INK) + rect(124, 92, 64, 5, INK) + tick(206, 138, 22)],
}

const diagrams: Record<string, [string, string, string]> = {
  'page-flow': ['Diagram perpindahan halaman', 'Pengguna mulai di Daftar latihan. Memilih satu latihan membuka Soal. Tombol kembali membawa pengguna ke Daftar latihan tanpa menghapus saringan.',
    box(30, 76, 160, 84, LIME) + tx(110, 112, 'Daftar latihan', 17, INK, 'middle') + tx(110, 136, 'halaman awal', 13, INK, 'middle', 400) + box(370, 76, 160, 84, SKY) + tx(450, 112, 'Soal', 17, INK, 'middle') + tx(450, 136, 'tujuan', 13, INK, 'middle', 400) + arrow(200, 100, 360, 100, BLUE) + tx(280, 88, 'pilih latihan', 14, INK, 'middle') + arrow(360, 138, 200, 138, INK) + tx(280, 160, 'kembali', 14, INK, 'middle')],
  dependency: ['Diagram dependensi kemampuan', 'Impor data terstruktur memerlukan Validasi. Kelola data memerlukan tempat menyimpan, yaitu Penyimpanan atau layanan lewat Integrasi. Jika ada dua pilihan, kamu yang memutuskan.',
    box(20, 30, 140, 56, LIME) + tx(90, 63, 'Impor', 16, INK, 'middle') + box(400, 30, 140, 56, SKY) + tx(470, 63, 'Validasi', 16, INK, 'middle') + arrow(168, 58, 392, 58, BLUE) + tx(280, 48, 'perlu', 14, INK, 'middle') + box(20, 146, 140, 56, LIME) + tx(90, 179, 'Kelola data', 16, INK, 'middle') + box(400, 118, 140, 46, SKY) + tx(470, 146, 'Penyimpanan', 15, INK, 'middle') + box(400, 184, 140, 46, SKY) + tx(470, 212, 'Integrasi', 15, INK, 'middle') + circle(284, 174, 24, CORAL, INK, 3) + tx(284, 179, 'atau', 13, INK, 'middle') + line(168, 174, 258, 174, BLUE, 3) + arrow(308, 168, 392, 143, BLUE) + arrow(308, 180, 392, 205, BLUE)],
  'local-network': ['Diagram cakupan lokal dan jaringan', 'Latihan, penyimpanan lokal dan ekspor berkas berada di perangkat sehingga dapat berjalan luring. Pembayaran daring dan sinkronisasi cloud melewati batas perangkat dan membutuhkan jaringan.',
    rect(20, 24, 290, 206, LIME, 14, INK, 3) + tx(38, 52, 'Di perangkat', 17) + ['Latihan', 'Penyimpanan lokal', 'Ekspor berkas'].map((l, i) => box(42, 68 + i * 50, 200, 38) + tx(56, 92 + i * 50, l, 15)).join('') + rect(362, 24, 178, 206, SKY, 14, INK, 3) + tx(380, 52, 'Lewat jaringan', 17) + ['Bayar daring', 'Sinkron cloud'].map((l, i) => box(380, 68 + i * 50, 142, 38) + tx(392, 92 + i * 50, l, 15)).join('') + p('M336 30 v12 m0 10 v12 m0 10 v12 m0 10 v12 m0 10 v12 m0 10 v12 m0 10 v12 m0 10 v12', 'none', CORAL, 5) + arrow(250, 112, 370, 112, BLUE)],
}

export interface Illustration { id: string; category: 'hero' | 'engine' | 'state' | 'diagram'; title: string; description: string; width: number; height: number; svg: string }

export const ILLUSTRATIONS: Illustration[] = [
  { id: 'hero-studio', category: 'hero', title: 'Tiga layar menjadi satu dokumen', description: 'Kolase tiga layar aplikasi yang garisnya bertemu pada satu lembar PRD, dengan penunjuk di sampingnya.', width: 720, height: 560, svg: hero },
  ...Object.entries(engines).map(([id, [d, b]]): Illustration => ({ id: `engine-${id}`, category: 'engine', title: id, description: d, width: 240, height: 150, svg: wrap(240, 150, b) })),
  ...Object.entries(states).map(([id, [d, b]]): Illustration => ({ id: `state-${id}`, category: 'state', title: id, description: d, width: 320, height: 210, svg: wrap(320, 210, b, 'none') })),
  ...Object.entries(diagrams).map(([id, [t, d, b]]): Illustration => ({ id: `diagram-${id}`, category: 'diagram', title: t, description: d, width: 560, height: 250, svg: wrap(560, 250, b) })),
]
