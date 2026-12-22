# Serah terima

## Keadaan

| Hal | Nilai |
|---|---|
| Tahap terakhir yang terbukti | Implementasi dan uji otomatis lengkap. CI hijau di GitHub. |
| Commit yang diuji | `3bfe4ae5672a51559234f77317819903180546ff` |
| Repositori | `karlmarxtrading-cmyk/web-director`, publik, cabang kerja `feature/ui-ux-director-static` |
| Host | Tidak ada. Tidak ada deployment yang pernah dibuat |
| Perubahan lokal yang belum selesai | Tidak ada |
| Hasil uji | [QA_REPORT.md](QA_REPORT.md) |

## Tahap

| Tahap | Status | Catatan |
|---|---|---|
| M00–M08 | PASS | Baseline, fondasi, bacaan, alur pertama, visual, editor, engine, penyimpanan, keluaran |
| M09 | BLOCKED | Uji otomatis lulus. Perangkat nyata dan pembaca layar belum |
| M10 | FAIL | Kode dan CI di GitHub, repo publik sementara syaratnya privat |
| M11 | BLOCKED | Target Cloudflare dan izin deploy belum ada |
| M12 | BLOCKED | Dokumen siap. Uji manusia dan penerimaan pemilik belum |

Yang tidak diperiksa: pengait deploy pada setelan repo (akses API ditolak dari lingkungan kerja). Saat diperiksa sebelum push, daftar deployment dan cabang kosong.

## Langkah berikut paling kecil

1. Tinjau dan gabungkan pull request.
2. Putuskan: jadikan repo privat, atau ubah syarat GATE-07.
3. Hapus cabang `diagnosa/webkit`. Isinya hanya alur kerja sementara untuk mencari uji yang tidak stabil dan tidak perlu digabungkan.
4. Tentukan akun Cloudflare dan email yang boleh masuk, lalu mulai dari bagian 2 di [panduan rilis](docs/release-runbook.md).
5. Jalankan satu putaran mandiri dengan [protokol uji](docs/uat/protokol.md).

## Meneruskan pekerjaan

Periksa `git status`, `git log -1` dan pull request sebelum bertindak. Jangan mengulang push atau pengaturan berdasarkan catatan ini saja. Keputusan tetap ada di [docs/decisions.md](docs/decisions.md). Setelah mengubah kode: `npm run verify`, lalu perbarui matriks, laporan dan manifest untuk commit yang baru.
