# Laporan QA

**Status aktual:** kandidat statis `1.0.0-rc.1` lulus uji lokal, menunggu CI. Belum diterbitkan, belum diuji manusia, belum siap dijual.

## Identitas kandidat

| Hal | Nilai |
|---|---|
| Commit yang diuji lokal | `896be05ee3640b85f295deef4e3d9337971e7fc7` |
| Cabang | `feature/ui-ux-director-static` |
| Repositori | https://github.com/karlmarxtrading-cmyk/web-director (publik) |
| Sidik `dist/` | `73c369fed6294a071e624a5f7b78dbf25aba61fcd64fa2aa76df0f25d6e86733` (95 berkas) |
| URL host, ID deployment, mode akses | belum tersedia |

Commit sesudahnya pada cabang ini menambah laporan. Sidik `dist/` membuktikan hasil build tidak berubah.

## Uji yang dijalankan

Dari salinan bersih dengan `npm ci`, Linux, Node 22.24.0.

| Kelompok | Jumlah | PASS | FAIL |
|---|---|---|---|
| Unit | 241 | 241 | 0 |
| Integrasi | 32 | 32 | 0 |
| Dokumen acuan | 1 | 1 | 0 |
| Alur browser, Chromium | 34 | 34 | 0 |
| Aksesibilitas otomatis | 8 | 8 | 0 |
| Performa | 3 | 3 | 0 |

Lint, tipe, validasi konten, validasi matriks dan pemeriksaan `dist/` juga lolos. Daftar kasus: [hasil-uji.json](artifacts/1.0.0-rc.1/hasil-uji.json).

### GitHub Actions



| Pekerjaan | Hasil |
|---|---|
| Semua | NOT_RUN, menunggu GitHub Actions |

## Status persyaratan

| Kelompok | Jumlah | PASS | FAIL | BLOCKED | NOT_RUN | N/A |
|---|---|---|---|---|---|---|
| Persyaratan REQ | 458 | 408 | 3 | 30 | 16 | 1 |
| Kriteria AC | 332 | 291 | 3 | 26 | 12 | 0 |
| Keputusan D01–D18 | 18 | 18 | 0 | 0 | 0 | 0 |
| Bacaan B01–B10 | 10 | 10 | 0 | 0 | 0 | 0 |
| Alur F01–F10 | 10 | 10 | 0 | 0 | 0 | 0 |
| Desain T01–T24 | 24 | 24 | 0 | 0 | 0 | 0 |
| Modul M01–M12 | 12 | 12 | 0 | 0 | 0 | 0 |
| Engine E01–E24 | 24 | 24 | 0 | 0 | 0 | 0 |
| Aturan R01–R23 | 23 | 23 | 0 | 0 | 0 | 0 |
| Skenario Q01–Q34 | 34 | 31 | 0 | 2 | 1 | 0 |
| Pustaka G01–G24 | 24 | 24 | 0 | 0 | 0 | 0 |

Status AC memakai hasil terlemah dari persyaratan yang dicakupnya. PASS bermetode "tinjauan" dalam [matriks](docs/traceability.json) berarti isi diperiksa, tanpa uji otomatis.

## Gerbang

| Gerbang | Hasil | Dasar |
|---|---|---|
| GATE-01 Sumber | PASS | Paket cocok sidiknya, simbol cocok, keputusan tercatat |
| GATE-02 Konten dan UI | PASS | 21 bab, 7 format, 5 latihan, 81 aset, 24 pasangan, B01–B10, F01–F10 |
| GATE-03 Model dan engine | PASS | M01–M12, E01–E24, R01–R23 dengan kasus pemicu, bersih dan pemulihan |
| GATE-04 Ketahanan | PASS | Simpan, pulihkan, migrasi, batas, dua tab |
| GATE-05 Keluaran | PASS | Golden, byte identik, rujukan dua arah, masukan berbahaya, unduhan, CTA |
| GATE-06 QA | BLOCKED | Q18 dan Q32 menunggu pembaca layar dan perangkat nyata. Bagian otomatis lulus |
| GATE-07 GitHub | FAIL | Syarat privat tidak dipenuhi karena pemilik memilih repo tetap publik |
| GATE-08 Privasi host | BLOCKED | Akun dan kebijakan akses Cloudflare belum ada |
| GATE-09 Operasi | BLOCKED | Belum ada deployment |
| GATE-10 Manusia | NOT_RUN | Belum ada sesi. Protokol siap |
| GATE-11 Serah terima | BLOCKED | Build reproduktif, tetapi pemilik belum menerima batas penggunaan |

## Pengukuran

| Ukuran | Hasil | Batas | Sampel |
|---|---|---|---|
| JS awal (gzip) | 191.3 KiB | 250 KiB | build |
| Muat awal | 292.3 KiB | 800 KiB | build |
| LCP, median | 1.20 dtk | 2,5 dtk | 5 |
| CLS, median | 0.011 | 0,1 | 5 |
| Memilih desain, p95 | 27 ms | 150 ms | 50 |
| Mengetik, proyek 1.000 bagian, p95 | 78 ms | 150 ms | 50 |
| Membuka bagian, proyek 1.000 bagian, p95 | 25 ms | 150 ms | 50 |
| Periksa dan kompilasi, 50 halaman, 1.000 bagian, 2.000 tindakan, p95 | 361 ms | 1.000 ms | 20 |

Pemeriksaan dan kompilasi berjalan dalam satu panggilan worker, jadi nilai gabungannya dibandingkan dengan batas yang lebih ketat. Pembuatan Blob tidak termasuk; ukurannya puluhan kilobita. Diukur di mesin lab, bukan ponsel nyata. Sampel mentah: [performa.json](artifacts/1.0.0-rc.1/performa.json).

## Cacat yang ditemukan dan diperbaiki

| Tingkat | Cacat | Uji yang menjaga |
|---|---|---|
| P1 | Berpindah proyek saat penyimpanan gagal dapat menghilangkan pekerjaan | `app.test.tsx` |
| P1 | Mengubah jenis tindakan mematikan pencegahan klik ganda, sehingga kriteria gagal hilang dari dokumen | `model.test.ts` |
| P1 | Pada ponsel, tombol Lanjut tidak muncul bila tujuan diisi tanpa menggulir | `a11y.spec.ts` |
| P2 | Nomor bagian di ponsel berbeda dari nomor formulir (T06) | `editor.spec.ts` Q02 |
| P2 | Tautan bab langsung kehilangan fokus setelah muat | `reading.spec.ts` Q27 |
| P2 | "Kembali ke pekerjaan saya" gagal untuk sebagian isian | `reading.spec.ts` Q28 |
| P2 | Tata letak bergeser saat editor dimuat, CLS 0,131 menjadi 0.011 | `budget.spec.ts` |
| P2 | Nama tombol bagi pembaca layar berbeda dari teks yang terlihat | `a11y.spec.ts` |

Tidak ada P0 atau P1 yang diketahui masih terbuka.

## Yang tersisa

| Tingkat | Hal | Dampak | Tindakan |
|---|---|---|---|
| Wajib | Perangkat nyata (Android, iOS, Windows), NVDA, VoiceOver | GATE-06 tertahan | Ikuti [protokol](docs/uat/protokol.md) |
| Wajib | Uji manusia, termasuk membangun varian gambar B | GATE-10 tertahan | Pemilik mengundang penguji |
| Wajib | Repositori privat | GATE-07 FAIL | Ubah visibilitas repo, atau pemilik mengubah kontraknya |
| Wajib | Host privat | GATE-08 dan 09 tertahan | Tentukan akun Cloudflare dan daftar orang yang diizinkan |
| P3 | `css-what` melalui `svgo` memiliki 3 peringatan npm audit tingkat sedang | Hanya alat build, masukannya SVG milik proyek | Perbarui saat `svgo` merilis perbaikan |
| P3 | Gulir halus pada dokumen panjang | Perpindahan ke daftar masalah pada proyek panjang memakan sekitar 1–2 detik animasi | Pantau dalam uji manusia |

## Bukti

- [Kontak visual 48 gambar desain](artifacts/1.0.0-rc.1/kontak-desain.jpg)
- [Contoh berkas unduhan](artifacts/1.0.0-rc.1/contoh-unduhan.prd)
- [Perubahan](docs/CHANGELOG.md), [cara pengembalian](docs/release-runbook.md), [serah terima](HANDOFF.md)
