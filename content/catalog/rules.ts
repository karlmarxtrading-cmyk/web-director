import type { Cond } from '../../src/catalog/types.ts'
import type { Severity } from '../../src/domain/types.ts'

export interface RuleDef {
  id: string
  title: string
  severity: Severity
  /** 1 bentuk, 2 referensi, 3 keterjangkauan, 4 dependensi, 5 larangan, 6 kualitas, 7 tinjauan. */
  phase: 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** Kondisi struktural bila dapat dinyatakan sebagai data. Lainnya memakai evaluator graf bertipe. */
  when?: Cond
  explanation: string
  resolution: string
}

export const RULES: RuleDef[] = [
  { id: 'R01', title: 'Tujuan atau halaman awal belum ditentukan', severity: 'block', phase: 1, explanation: 'Dokumen memerlukan satu tujuan dan satu halaman awal.', resolution: 'Tulis tujuan lalu pilih tepat satu halaman awal.' },
  { id: 'R02', title: 'Bagian belum punya fungsi', severity: 'block', phase: 1, explanation: 'Setiap bagian aktif harus menjelaskan untuk apa ia ada.', resolution: 'Tulis fungsi, pakai definisi bersama, atau keluarkan area opsional.' },
  { id: 'R03', title: 'Tujuan aksi belum sah', severity: 'block', phase: 2, explanation: 'Aksi perpindahan harus menunjuk target yang ada dan sesuai jenisnya.', resolution: 'Pilih target yang sah atau ubah jenis aksi.' },
  { id: 'R04', title: 'Halaman tidak dapat dicapai', severity: 'block', phase: 3, explanation: 'Tidak ada jalur dari halaman awal atau titik masuk luar.', resolution: 'Tambah jalur, ubah peran, atau jelaskan titik masuk luar.' },
  { id: 'R05', title: 'Alur wajib tidak punya akhir', severity: 'block', phase: 3, explanation: 'Halaman yang harus diselesaikan perlu jalur menuju halaman akhir.', resolution: 'Tambah jalur penyelesaian atau ubah kewajiban alur.' },
  { id: 'R06', title: 'Hak akses akun tanpa identitas', severity: 'block', phase: 4, explanation: 'Hak akses berbasis akun memerlukan sumber identitas tepercaya.', resolution: 'Pilih E01 atau nyatakan identitas tepercaya lewat E22.' },
  { id: 'R07', title: 'Pembayaran online bertentangan dengan luring', severity: 'block', phase: 5, explanation: 'Pembayaran online memerlukan jaringan, sedangkan cakupan luring tidak mengecualikannya.', resolution: 'Jadikan luring sebagian dengan pengecualian pembayaran, hapus pembayaran, atau catat manual.' },
  { id: 'R08', title: 'Kebutuhan jaringan bertentangan dengan luring', severity: 'block', phase: 5, explanation: 'Kemampuan ini memerlukan jaringan, sedangkan cakupan luring tidak mengecualikannya.', resolution: 'Ubah cakupan luring, pakai pertukaran lokal, atau hapus kebutuhan jaringan.' },
  { id: 'R09', title: 'Data keluar dari perangkat', severity: 'block', phase: 5, explanation: 'Batas proyek melarang data keluar perangkat, tetapi kemampuan ini mengirimkannya.', resolution: 'Hapus tujuan luar atau ubah batas data secara sadar.' },
  { id: 'R10', title: 'Penyimpanan permanen belum ada', severity: 'block', phase: 4, explanation: 'Aksi ini menyimpan permanen, tetapi tidak ada tempat penyimpanan permanen.', resolution: 'Tentukan E21 yang permanen atau penyimpanan lewat E22.' },
  { id: 'R11', title: 'Impor belum punya aturan', severity: 'block', phase: 4, explanation: 'Impor terstruktur memerlukan validasi, pemetaan dan perilaku saat data rusak.', resolution: 'Aktifkan E07 lalu isi pemetaan dan perilaku berkas rusak.' },
  { id: 'R12', title: 'Aksi belum dilayani kemampuan', severity: 'block', phase: 4, explanation: 'Jenis aksi ini memerlukan kemampuan yang aktif dan terhubung.', resolution: 'Hubungkan kemampuan yang sesuai atau ubah aksi.' },
  { id: 'R13', title: 'Kemampuan belum punya cakupan', severity: 'review', phase: 7, explanation: 'Kemampuan dipilih tetapi belum terhubung ke aksi atau dinyatakan global.', resolution: 'Hubungkan ke aksi, tulis alasan global, atau lepaskan.' },
  { id: 'R14', title: 'Halaman menyimpang dari gaya proyek', severity: 'review', phase: 6, explanation: 'Halaman ini mengganti token gaya proyek.', resolution: 'Warisi gaya proyek atau konfirmasi pengecualian dengan alasan.' },
  { id: 'R15', title: 'Teks sulit dibaca', severity: 'block', phase: 6, explanation: 'Kontras pasangan warna teks kurang dari 4,5:1.', resolution: 'Pilih pasangan warna lain.' },
  { id: 'R16', title: 'Tindakan merusak tanpa pengaman', severity: 'block', phase: 6, explanation: 'Tindakan yang menghapus atau merusak memerlukan konfirmasi atau pembatalan yang memulihkan.', resolution: 'Pilih konfirmasi, atau undo beserta cara pemulihannya.' },
  { id: 'R17', title: 'Jadwal tanpa pelaksana', severity: 'block', phase: 4, when: { config: ['E23', 'whenClosed'], in: ['yes'] }, explanation: 'Pekerjaan harus berjalan saat aplikasi tertutup, tetapi pelaksananya belum ada.', resolution: 'Tentukan pelaksana luar atau jalankan saat aplikasi dibuka.' },
  { id: 'R18', title: 'Keputusan lama perlu ditinjau', severity: 'review', phase: 7, explanation: 'Fakta yang menjadi dasar keputusan ini sudah berubah.', resolution: 'Konfirmasi ulang keputusan atau perbaiki sumber masalahnya.' },
  { id: 'R19', title: 'Kesesuaian dengan tujuan belum diperiksa', severity: 'review', phase: 7, explanation: 'Pemeriksa otomatis tidak memahami maksud tulisan bebas atau kemampuan khusus.', resolution: 'Bandingkan tujuan dengan ringkasan lalu centang bila sesuai.' },
  { id: 'R20', title: 'Desain kurang sesuai dengan tugas', severity: 'suggest', phase: 6, explanation: 'Tugas halaman berbeda dari tugas yang didukung desain.', resolution: 'Bandingkan alternatif. Pilihan tetap milikmu.' },
  { id: 'R21', title: 'Data proyek atau katalog tidak konsisten', severity: 'block', phase: 2, explanation: 'Rujukan versi, aset atau struktur tidak dikenali.', resolution: 'Unduh cadangan, lalu perbaiki bagian yang ditandai.' },
  { id: 'R22', title: 'Perilaku saat jaringan putus belum ditentukan', severity: 'block', phase: 4, when: { config: ['E18', 'mode'], in: ['partial'] }, explanation: 'Luring sebagian harus menyebut operasi yang dikecualikan dan perilakunya.', resolution: 'Pilih operasi, lalu tentukan ditunda, dibatalkan atau dapat dicoba ulang.' },
  { id: 'R23', title: 'Akun dilarang tetapi login diwajibkan', severity: 'block', phase: 5, when: { all: [{ constraint: 'account', in: ['forbidden'] }, { config: ['E01', 'required'], in: ['required'] }] }, explanation: 'Batas proyek melarang akun, tetapi login akun diwajibkan.', resolution: 'Hilangkan kewajiban login atau ubah kebijakan akun.' },
]
