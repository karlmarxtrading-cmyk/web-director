# Arsitektur

Aplikasi statis satu dokumen: React 19, TypeScript strict, Vite, CSS custom properties, Zustand, Dexie, dan validator Ajv yang dikompilasi saat build. Node hanya dipakai untuk membangun dan menguji.

## Modul

| Lokasi | Tanggung jawab |
|---|---|
| `content/` | Sumber: naskah bacaan, katalog desain, engine, aturan, profil, ilustrasi, skema |
| `scripts/` | Membangkitkan SVG, bacaan dan validator, memeriksa konten serta `dist/` |
| `src/domain` | Tipe, perintah, reducer murni, batas teks, port. Tidak mengimpor UI atau browser |
| `src/design` | Geometri, token, komposisi SVG dan pemetaan pergantian desain |
| `src/catalog` | Indeks katalog dan pemeriksaan mutunya |
| `src/rules` | Graf halaman, penyelesai ketergantungan, 23 aturan, pemeringkatan, modul M01–M11 |
| `src/compiler` | Snapshot menjadi struktur dokumen, lalu Markdown (M12) |
| `src/infra` | IndexedDB, cadangan, migrasi, unduhan, clipboard, aset, pengelola worker |
| `src/workers` | Pemeriksaan dan kompilasi di dedicated worker |
| `src/app`, `src/features` | Store tunggal, antrean simpan, dan layar |
| `src/reading` | Buka/tutup bab dan navigasi. Terpisah dari editor |

Arah impor dijaga ESLint di `eslint.config.js`. Domain, desain, aturan dan compiler tidak dapat mengimpor React, Dexie atau `src/app`.

## Aliran perubahan

1. Isian menghasilkan perintah bertipe berisi ID proyek dan revisi dasar.
2. Reducer memeriksa bentuk, menerapkan semuanya atau menolak semuanya, lalu menaikkan revisi satu kali hanya bila isi berubah.
3. Tampilan berubah, snapshot masuk antrean simpan, temuan dihitung dari model.
4. **Selesai engine** membekukan snapshot. Worker memeriksa, mengompilasi dan memeriksa ulang rujukan. Revisi dicocokkan lagi sebelum Blob dibuat.

Tidak ada aturan kedua di UI. Layar dan compiler memakai `evaluate()` yang sama.

## Sumber state

- **Proyek** ada di satu store Zustand. Riwayat 30 langkah menyimpan snapshot. Undo menghasilkan revisi baru, tidak memundurkan nomor.
- **State tampilan** (panel, fokus, filter) ada di `src/app/ui.ts`. Ini tidak pernah menaikkan revisi.
- **Tahap** `purpose → pages → engines → review → ready` terpisah dari **simpan** `dirty / saving / saved / memory-only / conflict`.

## Graf

Halaman dan rutenya membentuk graf berarah. Keterjangkauan dihitung per peran dari halaman awal dan titik masuk luar. Alur wajib harus punya jalur ke halaman terminal; siklus boleh selama ada jalan keluar. Ketergantungan engine memakai operator `requires`, `anyOf`, `allOf`, `excludes`, `when`, `suggests`. Penyelesai memakai himpunan yang sudah dikunjungi, sehingga siklus tidak berputar tanpa henti, dan hanya menawarkan pilihan.

## Penyimpanan

`DexieRepository` memakai basis data `ui-ux-director` dengan store `projects`, `snapshots`, `settings`, `catalogRefs`. Kepala proyek dan snapshot ditulis dalam satu transaksi yang membandingkan revisi tersimpan. Bila berbeda, hasilnya `conflict` dan penulisan berhenti. Status **Tersimpan** muncul setelah transaksi untuk revisi yang tampil selesai. Ketikan digabung 300 ms, paling lama 1,5 detik. Sepuluh titik pulih terakhir disimpan per proyek.

## Kegagalan

| Kegagalan | Perilaku |
|---|---|
| Worker rusak atau diam | Langkah murni yang sama berjalan bertahap di thread utama |
| Jawaban worker untuk revisi lama | Dibuang berdasarkan ID permintaan, revisi dan versi katalog |
| Kuota penuh, izin ditolak | Tetap di memori, peringatan menetap, coba lagi dan unduh cadangan |
| Pindah proyek saat gagal simpan | Ditahan sampai revisi itu dicadangkan |
| Gambar gagal atau rusak | Coba lagi, uraian teks, isian tetap dapat disunting |
| Editor gagal dimulai | Bacaan tetap dapat dibuka karena ada di HTML |

## Format berkas

- `<nama>.prd` dan `.md`: Markdown UTF-8 tanpa BOM, LF, satu baris akhir. Tidak memuat jam ekspor, sehingga snapshot yang sama menghasilkan byte yang sama.
- `<nama>.director.json`: format cadangan 1 dengan versi skema, katalog, aturan, compiler, dan checksum. Checksum mendeteksi kerusakan, bukan pemalsuan.

Impor diperiksa berurutan: ukuran maksimal 10 MiB, kedalaman 32, bentuk JSON, kunci terlarang, versi, skema, rujukan. Baru setelah itu ditawarkan sebagai salinan. Proyek aktif tidak disentuh.

## Migrasi

`src/infra/migrate.ts` naik satu versi setiap langkah pada salinan, menampilkan ringkasan, lalu meminta persetujuan. Versi yang lebih baru atau katalog yang tidak dikenal hanya dibuka sebagai ringkasan baca. Menambah versi skema berarti menambah satu entri migrasi dan satu berkas uji versi lama.

## Desain

Satu komposisi per desain menghasilkan geometri, gambar statis dan pratinjau proyek. Karena itu nomor bagian selalu berada di atas area yang benar. Nomor mengikuti urutan susunan lebar pada kedua ukuran, sehingga satu nomor selalu menunjuk satu bagian.

## Batas

Kode, katalog dan aturan dapat dibaca oleh siapa pun yang menerima build. Perlindungan komersial memerlukan arsitektur lain dan belum diputuskan.
