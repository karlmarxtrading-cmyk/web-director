# Register keputusan

## Keputusan produk

| ID | Keputusan yang berlaku | Bagian terdampak |
|---|---|---|
| D01 | Produk berbayar. Tidak ada label atau janji gratis di aplikasi. | bacaan, CTA |
| D02 | Hanya aplikasi statis. Akun, tagihan, tim, server dan sinkronisasi proyek ditunda. | seluruh aplikasi |
| D03 | Panduan di atas boleh dibuka, diringkas atau dilewati. Tidak ada syarat tamat. | src/reading, index.html |
| D04 | Editor adalah satu dokumen vertikal. Halaman yang bertambah adalah halaman rancangan pengguna. | src/features/Pages.tsx |
| D05 | Pilihan gambar dan isian fungsi berada di blok halaman yang sama. Navigasi bersama dipakai ulang secara eksplisit. | src/features, src/domain |
| D06 | Setiap bagian bermakna yang dipakai wajib punya fungsi. Area opsional dapat dikeluarkan. | src/features/ComponentForm.tsx, R02 |
| D07 | Mesin mengusulkan. Perubahan maksud dan pengecualian berlaku setelah pengguna menyetujui. | src/rules, Problems.tsx |
| D08 | Perhitungan deterministik dan lokal, juga di jalur cadangan worker. | src/compiler, src/infra/checker.ts |
| D09 | Unduhan utama .prd berupa Markdown. Salin dan .md berisi sama. Pemulihan hanya dari .director.json. | src/infra/exporter.ts, backup.ts |
| D10 | CTA ke PROMPTFORMA sukarela setelah hasil ada, tanpa mengirim data. | src/features/Result.tsx |
| D11 | Editor ekspresif, rancangan pengguna bebas bergaya lain. | content/catalog/profiles.ts |
| D12 | Satu identitas, antarmuka berbahasa Indonesia. | index.html, src/features |
| D13 | Status lolos hanya mencakup aturan yang dijalankan. Tidak ada sertifikat siap rilis. | Result.tsx, compile.ts |
| D14 | Luring dijanjikan untuk tab yang sudah disiapkan, bukan untuk membuka ulang host jarak jauh. | src/infra/assets.ts |
| D15 | Satu tombol utama mengikuti tahap. Tidak ada unduhan diam-diam. | src/app/App.tsx, store.ts |
| D16 | Simbol lama dipakai bersama nama baru sebagai teks. Logo horizontal lama tidak dipakai. | index.html, content/assets |
| D17 | Membaca dan menyunting satu dokumen, dengan state terpisah. | src/reading, src/app/ui.ts |
| D18 | Contoh dalam bacaan dan contoh uji adalah dua hal berbeda dan bukan batas bagi proyek pengguna. | tests/golden, content/reading |

Tidak ada keputusan produk yang diubah pada versi 1.0.0-rc.1.

## Keputusan teknis

| ID | Keputusan | Alasan |
|---|---|---|
| K01 | Ajv dikompilasi saat build menjadi modul mandiri | CSP tidak mengizinkan evaluasi kode |
| K02 | Gambar digambar dari kode oleh satu fungsi komposisi | Geometri, nomor dan gambar tidak bisa berselisih; hak pakai jelas |
| K03 | SVG tampil sebagai gambar, tombol HTML di atasnya | Tidak ada SVG aktif di dokumen dan tombol tetap terbaca pembaca layar |
| K04 | Nomor bagian mengikuti urutan susunan lebar di kedua ukuran | Pada T06 nomor di ponsel semula berbeda dari nomor formulir |
| K05 | Undo menghasilkan revisi baru | Hasil lama tidak pernah tampak mutakhir |
| K06 | Pindah proyek ditahan bila penyimpanan gagal dan belum dicadangkan | Mencegah kehilangan pekerjaan yang hanya ada di memori |
| K07 | Bacaan dimasukkan ke HTML saat build | Tetap terbaca bila JavaScript gagal, dapat dicari browser |
| K08 | Checksum cadangan bukan tanda tangan | Hanya mendeteksi kerusakan; dinyatakan demikian ke pengguna |
| K09 | Repositori tetap publik | Keputusan pemilik 2026-12-22 sesudah diberi tahu bahwa kontrak meminta privat. GATE-07 dicatat FAIL untuk syarat itu |
| K10 | Bilah bawah juga muncul saat kolom tujuan mendapat fokus | Pada ponsel kolom dapat diisi tanpa menggulir, sehingga tombol Lanjut tidak terlihat |

## Pustaka yang dipertimbangkan

Versi pasti dan sidik paket ada di `package-lock.json`. Lisensi komponen yang ikut terkirim ada di `licenses.txt` pada hasil build.

| ID | Paket | Versi | Keputusan |
|---|---|---|---|
| G01 | react | 19.3.1 | dipakai |
| G02 | typescript | 6.0.3 | dipakai |
| G03 | vite | 8.4.5 | dipakai |
| G04 | zustand | 5.1.0 | dipakai, tanpa middleware persist |
| G05 | dexie | 4.4.7 | dipakai, tanpa layanan cloud |
| G06 | ajv | 8.20.0 | dipakai saat build |
| G07 | svgo | 4.1.0 | dipakai saat build |
| G08 | lucide | — | tidak dipakai; ikon yang diperlukan cukup teks dan tanda +/− |
| G09 | @fontsource/dm-sans | 5.3.1 | dipakai: DM Sans dan Space Grotesk, OFL |
| G10 | culori | — | tidak dipakai; rumus kontras WCAG ditulis sendiri dan diuji |
| G11 | vitest | 5.1.2 | dipakai |
| G12 | @playwright/test | 1.63.0 | dipakai |
| G13 | @axe-core/playwright | 4.14.1 | dipakai |
| G14 | fast-check | 5.0.1 | dipakai |
| G15 | @testing-library/react | 16.3.3 | dipakai |
| G16 | xstate | — | tidak dipakai; lima tahap cukup dengan reducer |
| G17 | remark-parse | 11.0.0 | dipakai: membuat bacaan dan memeriksa dokumen hasil |
| G18 | eslint | 10.17.0 | dipakai, termasuk batas modul |
| G19 | prettier | — | tidak dipakai; ESLint dan tinjauan menjaga konsistensi |
| G20 | web-vitals | — | tidak dipakai; LCP dan CLS diukur langsung di uji |
| G21 | lighthouse | — | tidak dipakai; anggaran diuji lewat Playwright |
| G22 | storybook | — | tidak dipakai; keadaan diperiksa di alur nyata |
| G23 | radix-ui | — | tidak dipakai; elemen dialog bawaan browser mencukupi |
| G24 | i18next | — | tidak dipakai; tidak ada mandat bahasa lain |
