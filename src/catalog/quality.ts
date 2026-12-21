/** Target mutu yang dapat dipilih untuk aplikasi target. Hanya pilihan aktif masuk dokumen. */
export const QUALITY: { id: string; label: string; text: string; check: string }[] = [
  { id: 'wcag22aa', label: 'Aksesibilitas WCAG 2.2 AA', text: 'Antarmuka menargetkan WCAG 2.2 tingkat AA.', check: 'Pemeriksaan otomatis ditambah uji keyboard, zoom 200% dan pembaca layar.' },
  { id: 'browser', label: 'Browser utama versi terbaru', text: 'Chrome, Firefox, Safari dan Edge dua versi terakhir didukung.', check: 'Jalankan tugas utama pada setiap browser dan catat versinya.' },
  { id: 'low-end', label: 'Ponsel kelas bawah', text: 'Tugas utama tetap lancar pada ponsel dengan memori 3 GB.', check: 'Ukur waktu dari ketukan sampai tampilan berubah pada perangkat nyata.' },
  { id: 'slow-net', label: 'Jaringan lambat', text: 'Isi pertama terlihat dalam 2,5 detik pada 4 Mbps.', check: 'Median lima kali muat dengan cache kosong dan jaringan yang dibatasi.' },
  { id: 'privacy', label: 'Data pribadi seminimal mungkin', text: 'Hanya data yang disebut dalam bagian Data yang dikumpulkan.', check: 'Bandingkan data tersimpan dan permintaan jaringan dengan daftar data.' },
]
