# UI/UX DIRECTOR

Aplikasi web statis untuk menyusun spesifikasi antarmuka: pilih satu dari 24 desain layar, jelaskan fungsi tiap bagian, tentukan kemampuan teknis, lalu unduh satu berkas `.prd`. Di bagian atas ada panduan 21 bab yang boleh dibaca atau dilewati.

Semua perhitungan berjalan di browser. Tidak ada akun, server aplikasi, analitik atau AI.

**Status:** kandidat `1.0.0-rc.1`. Lihat [QA_REPORT.md](QA_REPORT.md) untuk hasil uji dan yang belum diuji, serta [HANDOFF.md](HANDOFF.md) untuk langkah berikutnya. Aplikasi belum diterbitkan ke host mana pun.

## Prasyarat

- Node.js 22.12 atau lebih baru dan npm 10 atau lebih baru.
- Untuk uji browser: `npx playwright install --with-deps chromium firefox webkit`.

## Menjalankan

```bash
npm ci
npm run dev        # server pengembangan di 127.0.0.1
npm run build      # validasi konten lalu build ke dist/
npm run preview    # sajikan dist/ di http://127.0.0.1:4173 dengan header produksi
```

`src/generated/`, `public/assets/` dan `public/licenses.txt` dibuat oleh `npm run generate`, yang dipanggil otomatis. Jangan sunting isinya.

## Memeriksa

| Perintah | Yang diperiksa |
|---|---|
| `npm run lint`, `npm run typecheck` | Aturan kode, batas modul, tipe strict |
| `npm run validate:content` | 24 desain, 24 engine, 23 aturan, 81 aset, 21 bab |
| `npm run validate:trace` | Berkas dan kasus yang dirujuk matriks memang ada |
| `npm run test:unit`, `test:integration`, `test:golden` | Aturan, model, penyimpanan, dokumen acuan |
| `npm run verify:dist` | Daftar isi `dist/`, ukuran, bahan yang dilarang |
| `npm run test:e2e` | Alur pengguna di Chromium. `test:e2e:all` menambah Firefox dan WebKit |
| `npm run test:a11y`, `test:perf` | axe, keyboard, zoom dan anggaran performa |
| `npm run verify` | Semua di atas. Gagal bila satu saja gagal |

Uji browser memakai `dist/`, jadi jalankan `npm run build` lebih dulu.

## Penyimpanan dan batas luring

- Proyek disimpan di IndexedDB browser. Datanya terikat pada alamat, profil browser dan perangkat. Pindah port, pindah host, mode privat atau pembersihan data dapat membuatnya tidak terlihat.
- Untuk pindah perangkat atau berjaga-jaga, unduh cadangan `.director.json` dari menu proyek. Hanya berkas ini yang dapat memulihkan proyek. Berkas `.prd` untuk dibaca, bukan dipulihkan.
- Isian disimpan sebagai teks biasa. Jangan menulis kata sandi atau rahasia.
- Setelah menekan **Siapkan aset untuk sesi luring**, tab yang tetap terbuka dapat dipakai tanpa jaringan. Membuka ulang alamat jarak jauh saat luring tidak dijanjikan.

## GitHub dan hosting

- Repositori: `karlmarxtrading-cmyk/web-director`. Repositori ini **publik** atas keputusan pemilik.
- Setiap pull request menjalankan alur kerja **Pemeriksaan**. Tidak ada kunci layanan dan tidak ada deploy dari GitHub Actions.
- Untuk Cloudflare Pages: perintah build `npm run build`, keluaran `dist`, Node 22. Akses privat harus terbukti sebelum aplikasi diunggah. Ikuti [docs/release-runbook.md](docs/release-runbook.md).

## Pemecahan masalah

| Gejala | Penyebab dan tindakan |
|---|---|
| `Cannot find module '../generated/…'` | Jalankan `npm run generate` |
| Uji browser gagal membuka alamat | `dist/` belum ada, atau port 4173 dipakai program lain |
| "Hanya di memori" di aplikasi | Browser menolak penyimpanan. Unduh cadangan sebelum menutup tab |
| Proyek berubah di tab lain | Simpan sebagai salinan atau buka revisi terbaru. Tab kedua tidak menimpa |
| `git diff` pada `docs/dist-inventory.json` | Isi `dist/` berubah. Tinjau selisihnya lalu ikutkan dalam commit |

## Dokumen

[Arsitektur](docs/architecture.md) · [Keputusan](docs/decisions.md) · [Perubahan](docs/CHANGELOG.md) · [Panduan rilis](docs/release-runbook.md) · [Matriks persyaratan](docs/traceability.json) · [Register aset](docs/asset-register.json) · [Uji pengguna](docs/uat/protokol.md)

Spesifikasi pembangunan adalah berkas privat pemilik dan tidak disertakan.
