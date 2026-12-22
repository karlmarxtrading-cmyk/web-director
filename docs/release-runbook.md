# Panduan rilis

Belum ada langkah hosting yang pernah dijalankan. Akun, project dan alamat Cloudflare belum ditetapkan pemilik.

## 1. Kandidat

1. Dari checkout bersih: `npm ci && npm run verify`.
2. Pastikan `docs/dist-inventory.json` tidak berubah.
3. Kerjakan di cabang, buka pull request, tunggu enam pemeriksaan **Pemeriksaan** hijau.
4. Setelah merge, tunggu pemeriksaan pada SHA `main` yang baru. SHA itulah kandidat, bukan SHA cabang.

Jangan force push. Jangan menggabungkan saat pemeriksaan merah.

## 2. Kontrol akses sebelum isi

Repositori yang publik atau privat tidak menentukan privasi hasil hosting. Preview Pages dapat terbuka secara bawaan.

1. Pilih akun dan project bersama pemilik. Beri aplikasi GitHub Cloudflare akses hanya ke repo ini.
2. Nonaktifkan preview otomatis dan batasi cabang.
3. Bila project perlu satu deploy dulu, pakai commit awal netral di cabang `bootstrap/netral` yang hanya berisi halaman generik.
4. Pasang Cloudflare Access untuk hostname produksi, alamat preview, dan tiap alias secara terpisah. Izinkan hanya pemilik dan penguji yang disebut.
5. Dari profil browser baru tanpa login, uji `/`, `/index.html`, satu berkas di `/assets/app/`, satu SVG, satu font, URL ber-hash dan alias cabang. Tidak satu pun boleh mengembalikan isi produk. Halaman login dengan status 200 bukan bukti aplikasi terbuka; periksa isi jawabannya.

Bila satu alamat saja terbuka, berhenti di halaman netral.

## 3. Deploy

| Setelan | Nilai |
|---|---|
| Pengendali | Integrasi GitHub Cloudflare Pages, satu-satunya |
| Build | `npm run build` |
| Keluaran | `dist` |
| Node | 22, sama dengan `.nvmrc` |
| Variabel | Tidak ada |

Catat URL, ID deployment, cabang, SHA dan waktu. Bandingkan inventaris dengan `docs/dist-inventory.json`.

## 4. Smoke test sebagai penguji berizin

- Buka bab 8 lewat tautan langsung, lalu **Langsung susun PRD**.
- Buat halaman, pilih desain, isi satu bagian, muat ulang, pastikan isian kembali.
- Pakai satu engine, picu satu konflik, selesaikan, unduh `.prd`.
- Unduh cadangan, buka sebagai salinan.
- Siapkan luring, putuskan jaringan, buka bab yang belum dikunjungi.
- Periksa header: CSP, `nosniff`, `no-referrer`, `noindex`.
- Ulangi uji tanpa login pada HTML dan aset, termasuk URL deployment lama.

## 5. Pengembalian

1. Jika ada kebocoran, tutup akses dulu.
2. Kembalikan ke deployment **produksi** terakhir yang baik. Untuk rilis pertama, targetnya halaman netral yang tertutup. Preview bukan target pengembalian.
3. Buat commit revert di GitHub agar push berikutnya tidak menerbitkan ulang cacat.
4. Uji ulang akses dan pembukaan proyek lama. Jangan menghapus IndexedDB pengguna.
5. Bila skema naik di versi yang ditarik, proyek yang sudah dimigrasikan akan terbuka sebagai ringkasan baca. Beri tahu penguji agar memakai cadangan sebelum migrasi.

Simpan matriks hostname × identitas × path × hasil di penyimpanan privat, bukan di repo publik.
