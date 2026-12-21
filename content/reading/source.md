<!-- READING-START -->

### Metodologi Vibe Coding

#### Dari ide yang masih kabur hingga keputusan rilis yang dapat dipertanggungjawabkan

**Panduan kerja dan bahan ajar · Edisi 1.0**

> Jika dua orang dapat membaca instruksi yang sama, membangun dua perilaku yang saling bertentangan, lalu sama-sama merasa sudah memenuhi permintaan, keputusan apa yang belum kita buat?

Seorang guru meminta aplikasi latihan matematika. Ia menulis, “Siswa boleh mencoba lagi sampai benar. Tolong simpan nilainya.” Seorang siswa menjawab salah, lalu benar. Ketika guru membuka hasilnya, **apakah nilainya 0 atau 1?**

Kedua jawaban bisa masuk akal. Nilai 0 mengukur penguasaan pada percobaan pertama. Nilai 1 menunjukkan bahwa siswa akhirnya berhasil. Guru mungkin memerlukan keduanya. Menambah kalimat “hitung secara akurat” tidak akan menentukan ukuran yang dimaksud.

Keputusan itu memengaruhi label pada layar, data yang disimpan, cara menghitung hasil, perilaku tombol, laporan, dan pengujian. Jika baru ditemukan setelah semuanya terhubung, satu kalimat yang kabur dapat memicu revisi di banyak tempat.

Inilah pokok buku ini. **Manusia menentukan makna keberhasilan. AI membantu mengerjakan dan memeriksa konsekuensi keputusan tersebut. Bukti menentukan seberapa jauh hasilnya dapat dipercaya.**

##### Cara menggunakan panduan

- **Pemula** dapat mengikuti kisah aplikasi Latihan Pecahan dari awal sampai akhir. Kerjakan latihan terakhir sebelum membaca pembahasannya.
- **Pemilik produk** dapat langsung memakai bagian 4–8 untuk menyiapkan pekerjaan dan bagian 13–16 untuk menerima atau menolak hasil.
- **Pengajar** dapat memperlihatkan dua jawaban yang sama-sama masuk akal di atas, meminta murid berdebat, lalu meminta mereka menulis aturan dan pengujian yang mengakhiri perdebatan.
- **Pengguna berpengalaman** dapat memakai bagian 17–20 untuk mengaudit biaya, memilih tingkat dokumentasi, dan menyalin format kerja.

Semua nama berkas, versi, angka biaya, dan hasil simulasi di sini merupakan contoh metodologis. Panduan ini tidak menetapkan aturan resmi suatu platform atau melaporkan pengujian aplikasi nyata.

##### Peta isi

| Bagian | Pertanyaan yang dijawab |
|---|---|
| 1–3 · Dasar metode | Bagaimana membedakan eksplorasi, keputusan produk, dan eksekusi? |
| 4–6 · Kebutuhan | Bagaimana mengubah gagasan menjadi PRD, perilaku UI/UX, dan aturan yang konsisten? |
| 7–9 · Pengarahan | Siapa berwenang memutuskan apa, dokumen mana yang berlaku, dan bagaimana membagi tanggung jawab sistem? |
| 10–12 · Eksekusi | Bagaimana menyusun milestone, memberi konteks secukupnya, dan menjalankan pekerjaan? |
| 13–16 · Penerimaan | Bagaimana membuktikan hasil, memeriksa perubahan, mengatur revisi, dan memutuskan rilis? |
| 17–18 · Efisiensi | Bagaimana mengukur pemborosan serta menghindari dokumentasi berlebihan? |
| 19–21 · Praktik | Bagaimana memakai UI/UX DIRECTOR dan alat pengarahan, menyalin format kerja, dan berlatih? |

---

#### 1. Apa yang dimaksud dengan metodologi Vibe Coding?

Dalam panduan ini, *Vibe Coding* dipakai dalam arti praktis yang luas. Seseorang mengarahkan pembangunan perangkat lunak melalui bahasa sehari-hari, contoh, referensi visual, dan umpan balik. AI membantu menerjemahkannya menjadi perubahan pada perangkat lunak. Istilah ini juga sering dipakai lebih sempit untuk cara kerja yang sangat mengandalkan hasil yang terlihat dan sedikit memeriksa implementasi. Pendekatan dalam buku ini menambahkan disiplin pemeriksaan ketika konsekuensi kesalahan meningkat.

**Metodologi** menjawab bagaimana pekerjaan diputuskan, dijalankan, diperiksa, dan diperbaiki. Prompt merupakan salah satu alat komunikasi di sepanjang proses itu. Menilai metodologi dari satu prompt sama sulitnya dengan menilai mutu pembelajaran dari satu pertanyaan ujian.

Dalam *contract-driven AI development*, keputusan penting dinyatakan dalam kesepakatan kerja yang dapat diperiksa. Kata “kontrak” di sini berarti spesifikasi operasional. Bentuknya bisa lima baris untuk perbaikan kecil atau beberapa dokumen berversi untuk proyek besar.

Kontrak yang berguna menjawab enam pertanyaan.

1. Hasil apa yang dibutuhkan pengguna?
2. Dalam keadaan apa aturan itu berlaku?
3. Bagian mana yang boleh berubah dan apa yang harus tetap sama?
4. Siapa yang berhak menyelesaikan ketidakpastian?
5. Bukti apa yang akan diterima?
6. Apa yang terjadi jika bukti tidak tersedia atau keputusan berubah?

##### Kapan kebebasan bereksperimen diperlukan?

Misalkan guru belum tahu apakah siswa lebih nyaman mengerjakan satu soal per layar atau melihat lima soal sekaligus. Mengunci salah satu desain sebelum mencobanya akan memberi kepastian semu. Buat dua prototipe kecil dengan isi dan tugas setara. Amati kesalahan, waktu, dan alasan siswa. Setelah keputusan diambil, catat perilaku yang harus dipertahankan.

| Mode kerja | Pertanyaan inti | Hasil yang benar-benar diperlukan | Saatnya berhenti |
|---|---|---|---|
| Eksplorasi | Pilihan apa yang layak? | Alternatif dan pengetahuan baru | Ketidakpastian utama cukup terjawab |
| Penetapan | Apa yang kita pilih? | Keputusan, alasan, batas dan contoh | Dua pembaca dapat memprediksi hasil yang sama |
| Implementasi | Bagaimana mewujudkannya? | Perubahan terbatas yang bisa diperiksa | Kriteria tahap terpenuhi atau ada hambatan nyata |
| Verifikasi | Apa yang benar-benar terjadi? | Bukti dan kekurangan | Klaim punya bukti atau ditandai belum terverifikasi |
| Operasi | Apa yang terjadi setelah dipakai? | Observasi, koreksi, pemulihan | Ada keputusan lanjut, tahan atau pulihkan |

Perpindahan antarmode boleh berulang. Kegagalan uji coba bisa mengembalikan tim ke tahap penetapan. Yang penting, pembaca tahu kapan sebuah gagasan masih berupa eksperimen dan kapan ia sudah mengikat pekerjaan berikutnya.

#### 2. Mengapa pekerjaan bisa membengkak sebelum kode pertama ditulis?

Bayangkan tiga instruksi yang datang pada waktu berbeda.

> “Simpan hasil siswa.”  
> “Jangan simpan data setelah latihan ditutup.”  
> “Guru harus bisa membaca hasil tadi malam.”

Ketiganya dapat berjalan bersama jika ada mekanisme ekspor yang disepakati dan guru menerima berkas tersebut. Jika guru mengharapkan laporan otomatis dari perangkat lain, batas rancangan berubah. Mengganti framework tidak menyelesaikan pertanyaan siapa yang menyimpan hasil, di mana, dan untuk berapa lama.

Ketidakjelasan menjadi mahal melalui rangkaian yang bisa diamati. Pelaksana memilih tafsir sementara. Tafsir itu masuk ke layar dan struktur data. Pengujian dibuat berdasarkan tafsir yang sama. Pemilik baru melihat perbedaannya setelah aplikasi bisa dipakai. Sekarang perbaikannya menyentuh tampilan, data, pengujian, dan dokumentasi sekaligus.

##### Sebelas pola masalah yang perlu didiagnosis

Tabel ini mengelompokkan persoalan dalam pembahasan menjadi sebelas gejala operasional. Gunakan sebagai panduan diagnosis, bukan urutan yang harus terjadi di semua proyek.

| No. | Gejala | Pertanyaan diagnosis | Tindakan yang dapat diperiksa |
|---|---|---|---|
| 1 | Prompt dipenuhi kata “bagus”, “modern”, “sempurna” | Apa yang akan terlihat berbeda bila berhasil? | Tulis perilaku dan contoh hasil yang dapat diamati |
| 2 | Permintaan memuat tuntutan yang tidak mungkin dipenuhi bersamaan | Apakah syaratnya berlaku pada waktu, data, dan perangkat yang sama? | Perjelas cakupan atau pilih kompromi |
| 3 | PRD memiliki dua aturan yang sama-sama dianggap aktif | Mana yang disetujui dan versi berapa? | Catat keputusan pengganti dan perbarui pemakainya |
| 4 | Tidak ada ketentuan kerja atau TnC | Perubahan apa yang memerlukan keputusan pemilik? | Tetapkan ruang lingkup, larangan, dan kondisi berhenti |
| 5 | Tidak ada inventaris komponen penting | Apa yang harus ada, tetap, atau berubah? | Buat inventaris sederhana atau manifest yang bisa divalidasi |
| 6 | Seluruh aplikasi diminta dalam satu langkah | Bagian terkecil apa yang sudah memberi manfaat? | Pilih satu alur utuh yang dapat didemonstrasikan |
| 7 | Milestone ada, tetapi hubungan kerjanya kabur | Apa yang diterima tahap berikutnya? | Nyatakan masukan, keluaran, dependensi, dan bukti serah terima |
| 8 | Nama engine banyak, fungsinya tumpang tindih | Siapa yang berwenang menghitung nilai? | Tetapkan satu pemilik aturan dan contoh input-output |
| 9 | Framework dipilih tanpa batas tanggung jawab | Keputusan produk mana yang terikat pada pustaka itu? | Pisahkan logika produk dari alat presentasi dan penyimpanan |
| 10 | Tes diulang tanpa hipotesis | Apakah ada perubahan, ketidakstabilan, atau bukti baru yang dicari? | Catat alasan pengulangan, hasil, dan langkah sesudahnya |
| 11 | Penugasan melebihi sarana yang tersedia | Apakah pelaksana dapat membaca proyek, mengedit, menjalankan, dan membuktikan hasil? | Cocokkan lingkungan dan alat dengan tugas. Nyatakan bagian yang belum diuji |

Ketika hasil mengecewakan, cari titik pertama tempat makna mulai berubah. Jika tujuan sudah ambigu, memperhalus laporan QA saja tidak menyelesaikan masalah. Jika tujuannya jelas tetapi versi yang diuji salah, menulis ulang PRD juga tidak membantu.

#### 3. Membagi pekerjaan antara manusia, AI, dan alat pemeriksa

Satu orang boleh merangkap pemilik produk, desainer dan penguji. Ia tetap perlu memisahkan waktu ketika memilih kebijakan dari waktu ketika memeriksa hasil. Keputusan yang dibuat sendiri pun bisa keliru.

| Jenis keputusan | Pemegang keputusan | Kontribusi AI | Cara memeriksa |
|---|---|---|---|
| Tujuan belajar dan arti nilai | Guru atau pemilik produk | Mengusulkan pilihan dan menjelaskan akibatnya | Contoh murid yang salah lalu benar |
| Komposisi layar | Pemilik atau desainer yang diberi mandat | Membuat alternatif dan menerjemahkan pilihan | Pengguna menjalankan tugas pada prototipe |
| Detail implementasi lokal | Pelaksana dalam batas kontrak | Memilih struktur fungsi dan menulis perubahan | Pemeriksaan perubahan dan tes |
| Perubahan penyimpanan, biaya, dan cakupan | Pemilik atau pihak yang diberi kewenangan | Menjelaskan dampak dan alternatif | Catatan keputusan dan tes dampak |
| Kelayakan rilis | Penanggung jawab rilis | Mengumpulkan bukti dan menunjukkan celah | Daftar syarat, hasil uji, risiko, dan keputusan tertulis |

**Uji kewenangan.** Apabila suatu pilihan mengubah apa yang dijanjikan kepada pengguna, siapa yang bisa mengakses data, berapa biaya yang timbul, apa yang hilang, atau tindakan eksternal yang akan terjadi, pastikan kewenangannya jelas. Bila sebuah pilihan hanya mengubah nama fungsi internal, aman dibalik, dan tidak mengubah perilaku yang disepakati, pelaksana biasanya dapat melanjutkan.

Contoh perintah peran yang berguna ialah “Bertindak sebagai peninjau. Telusuri aturan skor sampai ke layar hasil. Laporkan temuan beserta cara reproduksi. Jangan mengubah proyek.” Peran tersebut berguna karena menyebut pekerjaan, objek, bukti dan batas. Gelar “senior” saja tidak menetapkan keempatnya.

---

#### 4. Dari gagasan menuju kebutuhan yang bisa diuji

##### 4.1 Mulai dari peristiwa nyata

Seorang guru ingin mengetahui soal mana yang langsung dipahami siswa dan tetap memberi kesempatan belajar dari kesalahan. Pertanyaan pertama adalah keputusan apa yang hendak diambil guru setelah melihat hasil.

- Jika ia ingin mengetahui penguasaan awal, simpan hasil percobaan pertama.
- Jika ia ingin mengetahui siapa yang akhirnya menguasai materi, catat keberhasilan setelah pengulangan.
- Jika ia ingin mengukur proses, jumlah percobaan mungkin berguna.
- Jika ia hanya ingin memberi umpan balik sesaat, laporan permanen mungkin tidak diperlukan.

Untuk studi kasus ini, guru dan siswa melihat ringkasan bersama pada perangkat yang sama. Versi uji tidak menyediakan akun atau riwayat permanen. Kami memilih dua ukuran terpisah agar kemajuan tidak menghapus informasi tentang kemampuan awal.

##### 4.2 PRD mini yang menjadi acuan studi kasus

| Unsur | Keputusan versi 1.0 |
|---|---|
| Nama | Latihan Pecahan |
| Pengguna | Siswa yang mengerjakan latihan dan guru yang meninjau layar bersama siswa |
| Masalah | Satu skor tunggal menyamarkan perbedaan antara langsung benar dan benar setelah mencoba lagi |
| Hasil utama | Siswa melihat pembahasan dan guru dapat membedakan dua ukuran keberhasilan |
| Isi | Tiga soal tetap Q1, Q2, Q3. Masing-masing mempunyai satu opsi benar |
| Batas sesi | Mulai saat menekan Mulai. Berakhir saat reset disetujui, dokumen dimuat ulang atau tab ditutup. Kembali ke daftar di dalam aplikasi mempertahankan sesi |
| Penyimpanan | Memori halaman aktif. Tidak ada akun, histori lintas sesi, pengiriman hasil atau sinkronisasi |
| Selesai | Ringkasan akhir tersedia setelah tiap soal memiliki sedikitnya satu jawaban sah. Siswa tetap boleh kembali ke soal yang belum dikuasai |
| Di luar cakupan | Peringkat, timer, soal acak, guru jarak jauh, pembayaran, analitik, penyimpanan permanen |
| Tujuan rilis | Demonstrasi privat dengan data contoh. Keputusan rilis komersial terpisah |

##### 4.3 Aturan operasional

| ID | Aturan aktif |
|---|---|
| REQ-01 | Pada awal sesi, ketiga soal belum dijawab. Tampilkan jumlah soal yang sudah dijawab secara terpisah dari nilai. |
| REQ-02 | Pemeriksaan tanpa pilihan memberi pesan dan tidak menghasilkan percobaan. |
| REQ-03 | Jawaban sah pertama untuk setiap soal menetapkan hasil awal sekali saja. |
| REQ-04 | Setelah jawaban salah, siswa dapat memulai percobaan berikutnya. Jawaban benar pertama menandai soal dikuasai dan mengakhiri percobaan pada soal itu. |
| REQ-05 | Pengiriman ganda untuk percobaan yang sama hanya dihitung sekali. Memilih opsi yang sama sesudah menekan Coba lagi adalah percobaan baru. |
| REQ-06 | Pembahasan tampil setelah jawaban sah. Kembali ke daftar dan membuka ulang soal mempertahankan hasil yang sudah diperiksa. |
| REQ-07 | Ringkasan akhir menampilkan “Benar pada percobaan pertama” dan “Sudah dikuasai”, masing-masing dari tiga soal. |
| REQ-08 | Reset dengan konfirmasi menghapus sesi. Membatalkan reset mempertahankan seluruh keadaan. Muat ulang memulai dari layar awal, dengan peringatan tentang sifat sementara sesi sebelum latihan dimulai. |

Perhatikan bahwa dokumen ini memisahkan kebutuhan, keputusan ukuran, dan batas rilis. Seorang pembaca dapat memperdebatkan kebijakan pendidikan yang dipilih. Ia tetap dapat memprediksi apa yang semestinya terjadi dalam versi ini.

##### 4.4 Hitung dengan tangan sebelum meminta implementasi

Guru memberikan rangkaian berikut. Simbol B berarti jawaban benar dan S berarti jawaban salah. Entri kosong tidak termasuk percobaan.

| Soal | Urutan percobaan sah | Benar pertama | Dikuasai | Jumlah percobaan |
|---|---|---:|---:|---:|
| Q1 | S, B | 0 | 1 | 2 |
| Q2 | B | 1 | 1 | 1 |
| Q3 | S, S | 0 | 0 | 2 |
| **Total** | **Tiga soal telah dijawab** | **1/3** | **2/3** | **5** |

Jika siswa kembali ke Q3 dan menjawab benar, hasil awal tetap 1/3, penguasaan menjadi 3/3, dan jumlah percobaan menjadi 6. Contoh ini adalah acuan hasil independen untuk menguji implementasi. Jangan menghitung jawaban yang diharapkan menggunakan fungsi yang sedang diuji.

#### 5. Menyusun UI dan UX secara bersamaan

Sebuah gambar memberi informasi mengenai bentuk, hierarki dan hubungan spasial. Untuk membuat spesifikasi interaksi, ajukan pertanyaan pada setiap bagian bermakna. Apa gunanya? Apa yang memicunya? Apa yang berubah? Apa yang tetap? Ke mana pengguna kembali? Apa yang terjadi jika operasi gagal?

| Layar dan elemen | Maksud | Perilaku normal | Keadaan khusus |
|---|---|---|---|
| Awal · Mulai | Memulai sesi | Buat sesi dan tampilkan daftar | Tampilkan pemberitahuan hasil bersifat sementara sebelum mulai |
| Daftar · Kartu soal | Membuka satu soal | Gunakan ID soal tetap | Saat kembali, status berasal dari sesi yang sama |
| Soal · Pilihan | Menyatakan jawaban | Hanya satu pilihan aktif | Pilihan dapat diubah sebelum diperiksa |
| Soal · Periksa | Menilai satu percobaan | Catat satu jawaban dan tampilkan pembahasan | Jika kosong, fokus menuju kelompok opsi dan beri pesan |
| Soal · Coba lagi | Membuka percobaan baru | Kosongkan pilihan dan tutup pembahasan sebelumnya | Hanya tersedia setelah salah. Nilai awal tetap |
| Soal · Kembali | Melihat daftar | Pertahankan hasil sah | Pilihan yang belum diperiksa dibuang. Jelaskan bila ada perubahan belum dikirim |
| Ringkasan · Dua hasil | Menjawab dua pertanyaan belajar | Tampilkan label lengkap dan penyebut | Sebelum semua dijawab, tampilkan progres dan tautan soal tersisa |
| Ringkasan · Ulang sesi | Memulai dari nol | Konfirmasi mengembalikan layar awal | Batal mengembalikan fokus tanpa mengubah nilai |

##### 5.1 Arah visual yang dapat diuji

“Premium” dapat berarti ketenangan dan ketepatan bagi aplikasi matematika, sementara untuk alat analisis angka dapat berarti banyak informasi yang cepat dibandingkan. Tanyakan tugas visual terpenting. Dalam contoh ini mata siswa harus menemukan ekspresi matematika, opsi, dan tindakan berikutnya tanpa terganggu elemen lain.

Untuk layar sempit, urutkan soal, opsi, tombol dan pembahasan secara vertikal. Untuk layar lebar, pembahasan dapat muncul di sisi soal selama urutan baca dan fokus tetap masuk akal. Uji pecahan bertingkat, teks panjang, navigasi keyboard dan pembesaran. Gunakan kata “Benar” atau “Belum tepat” bersama indikator visual.

##### 5.2 Menulis keadaan dan transisi

| Keadaan sebelum | Peristiwa | Keadaan sesudah | Efek data |
|---|---|---|---|
| Belum memilih | Periksa | Belum memilih, pesan terlihat | Tidak ada |
| Sudah memilih | Periksa jawaban salah | Umpan balik salah | Tambah satu percobaan sah |
| Umpan balik salah | Periksa ulang tanpa Coba lagi | Tetap | Tidak ada |
| Umpan balik salah | Coba lagi | Belum memilih pada percobaan baru | Hasil sebelumnya tetap |
| Sudah memilih | Periksa jawaban benar | Dikuasai | Tandai berhasil satu kali |
| Dikuasai | Buka kembali | Dikuasai | Tidak ada |

Keadaan dan transisi membuat tim dapat memeriksa seluruh jalur, termasuk tindakan yang seharusnya tidak mengubah data. Banyak kesalahan baru terlihat saat dua tindakan terjadi berurutan.

#### 6. Menyelesaikan konflik sebelum dan selama implementasi

Konflik yang tampak serupa dapat membutuhkan perlakuan berbeda. “Boleh mencoba lagi” dan “nilai pertama tidak berubah” sepenuhnya cocok jika kedua aturan mengatur hal yang berbeda. Menghapus salah satunya justru akan merusak tujuan guru.

| Bentuk masalah | Contoh | Cara menyelesaikan |
|---|---|---|
| Istilah ambigu | “Hasil terakhir” dapat berarti jawaban terakhir atau sesi terakhir | Definisikan objek, waktu, dan satuan |
| Kontradiksi langsung | Nilai pertama harus tetap dan harus diganti setelah pengulangan | Tentukan ukuran berbeda atau minta pemilik memilih satu kebijakan |
| Dependensi hilang | Pengguna diminta membuka laporan tanpa sumber hasil | Tentukan sumber, masa berlaku, dan perilaku ketika data kosong |
| Cakupan kabur | “Bekerja offline” dapat mencakup saat pertama dibuka atau hanya setelah dimuat | Sebutkan operasi dan kapan koneksi diputus |
| Benturan versi | Prototipe lama menampilkan satu nilai, PRD terbaru memuat dua | Tetapkan versi aktif dan tandai contoh yang telah digantikan |
| Keputusan mustahil diuji | “Semua siswa pasti suka” | Rumuskan hipotesis dan cara mengumpulkan umpan balik |
| Kekurangan informasi | Belum ada keputusan tentang nilai setelah reset | Tambahkan pertanyaan dan pemilik keputusan. Jangan menganggapnya sudah diputuskan |

##### Prosedur resolusi

1. Salin dua aturan yang dipersoalkan bersama ID dan versinya.
2. Samakan subjek, peristiwa, kondisi, waktu, dan keluaran. Cari satu contoh ketika keduanya benar-benar berbenturan.
3. Tunjukkan minimal dua alternatif jika tersedia, termasuk hal yang harus dikorbankan.
4. Lihat siapa yang punya kewenangan. Hentikan hanya pekerjaan yang bergantung pada keputusan itu jika mandat belum jelas.
5. Catat keputusan yang berlaku, alasan dan hal yang digantikan. Perbarui PRD, contoh, aturan, tes dan dokumen serah terima yang terkena dampak.
6. Ulangi contoh pemicu konflik. Jika dua pembaca masih mengharapkan perilaku berbeda, definisi belum cukup rinci.

**Contoh keputusan DEC-01.** Ketika Q1 dijawab salah lalu benar, hasil pertama tetap salah dan penguasaan berubah menjadi benar. Label “Nilai” tunggal ditarik dari rancangan. REQ-03, REQ-04 dan REQ-07 harus tetap sejalan. Jika laporan baru ditambahkan kelak, kedua hasil harus tetap dapat dibedakan.

**Batas otomatisasi.** Aturan lokal dapat membuktikan bahwa dua nilai konfigurasi eksplisit saling bertentangan, tautan tidak punya tujuan, atau referensi hilang. Teks “saya ingin siswa merasa bebas mencoba” belum menentukan berapa banyak percobaan yang diizinkan. Pemeriksa dapat meminta keputusan tambahan. Lolos validasi struktur tidak membuktikan bahwa seluruh makna manusia sudah dipahami.

---

#### 7. PRD, kontrak kerja, dan sumber keputusan yang berlaku

**PRD** menjelaskan perilaku produk yang dibutuhkan. **Kontrak eksekusi** mengatur pekerjaan saat ini. **Kriteria penerimaan** menentukan apa yang harus terbukti. **Laporan QA** merekam apa yang telah diperiksa. Menyatukannya dalam satu dokumen kecil sah selama fungsi masing-masing bagian tetap jelas.

##### 7.1 Satu sumber kebenaran untuk setiap jenis keputusan

| Objek | Acuan utama | Hal yang tidak boleh disimpulkan darinya |
|---|---|---|
| Makna skor | PRD aktif dan keputusan yang sudah diratifikasi | Kode lama otomatis benar |
| Aturan kerja global | MASTER.md versi aktif | Semua milestone boleh dikerjakan sekaligus |
| Lingkup satu tahap | Instruksi milestone yang merujuk kontrak global | Tahap boleh meniadakan larangan global tanpa perubahan resmi |
| Isi proyek saat ini | Berkas aktual dan revisi dasar | Semua perilaku lama masih diinginkan |
| Berkas yang boleh diubah | Daftar cakupan atau manifest pekerjaan | Sistem otomatis mencegah semua perubahan di luar daftar |
| Hasil pemeriksaan | Bukti uji terhadap versi tertentu | Hasil tetap berlaku setelah perubahan relevan |

*Single source of truth* berarti setiap keputusan memiliki tempat rujukan yang jelas. Mengulang seluruh persyaratan di lima dokumen membuat revisi sulit dijaga. Gunakan ID dan ringkasan singkat. Bila kontrak global menyebut tiga soal dan instruksi tahap tiba-tiba menyebut lima, jangan menyelesaikannya dengan memilih berkas yang paling baru disimpan. Periksa otorisasi perubahan dan dokumen mana yang mengatur jumlah soal.

##### 7.2 Ketentuan kerja atau TnC

Kontrak yang baik memisahkan keputusan wajib dari kebebasan teknis. Berikut contoh ringkas untuk proyek latihan.

> **Tujuan.** Wujudkan REQ-01 sampai REQ-08 pada versi uji privat.  
> **Ruang lingkup.** Satu sesi, tiga soal, penyimpanan memori, tanpa akun.  
> **Tetap.** Hasil pertama tidak berubah, satu percobaan dihitung sekali, dan kembali ke daftar mempertahankan sesi.  
> **Delegasi.** Pelaksana boleh menamai fungsi, memilih struktur data internal, dan menambah tes yang relevan.  
> **Batas.** Jangan mengubah makna skor, menambah layanan luar, mengubah konfigurasi publik, menimpa pekerjaan pengguna, atau melakukan deployment.  
> **Kondisi berhenti.** Jika dua aturan aktif saling bertentangan atau perubahan melewati kewenangan, jelaskan dampak dan lanjutkan pekerjaan independen yang aman.  
> **Bukti.** Laporkan revisi, daftar perubahan, cara pengujian, hasil aktual, batas verifikasi, dan cara pemulihan.

Kata “kerjakan langsung” dapat memberi kewenangan mengeksekusi tugas dalam lingkup yang jelas. Ia tidak menjawab pilihan kebijakan yang belum ditetapkan. Sebaliknya, keputusan lokal yang sudah didelegasikan tidak perlu ditanyakan berulang kali.

##### 7.3 Menjaga instruksi lintas sesi

Simpan arahan tetap di tempat yang memang dibaca oleh alat kerja yang digunakan. Arahan proyek, pesan pembuka, dan instruksi tingkat sistem memiliki mekanisme berbeda. Menamai sebuah berkas “system prompt” tidak otomatis membuatnya berlaku permanen. Saat pindah sesi, pastikan pelaksana dapat menyebut versi, batas, dan tugas yang relevan sebelum membuat perubahan penting.

#### 8. Manifest JSON yang benar-benar berguna

Manifest adalah inventaris terstruktur. Ia berguna bila ada pemeriksa yang membandingkan daftar dengan keadaan sebenarnya. Pada tugas kecil, tabel perubahan dapat lebih mudah dipelihara. Pada proyek berulang, JSON memudahkan pemeriksaan konsisten.

##### 8.1 Contoh manifest untuk satu milestone

Nama berkas dan revisi berikut bersifat ilustratif. Isi bidang revisi harus diganti dengan identitas dasar yang benar-benar diperiksa ketika dipakai.

```json
{
  "schemaVersion": 1,
  "project": "Latihan Pecahan",
  "contractVersion": "1.0",
  "milestone": "M02",
  "baseRevision": "contoh-revisi-dasar",
  "requirements": ["REQ-02", "REQ-03", "REQ-04", "REQ-05"],
  "readOnly": ["docs/PRD.md", "data/questions.json"],
  "editable": ["src/scoring.ts", "tests/scoring.test.ts"],
  "creatable": ["tests/scoring.boundary.test.ts"],
  "deletable": [],
  "allowUnlistedChanges": false,
  "acceptance": ["AC-02", "AC-03", "AC-04", "AC-05"],
  "delivery": {
    "includeChangeReport": true,
    "includeTestEvidence": true,
    "deploy": false
  }
}
```

Contoh ini mengasumsikan struktur berkas sudah tersedia pada akhir M01. Jika hasil inspeksi menunjukkan nama atau lokasi berbeda, jangan menciptakan salinan paralel hanya agar cocok dengan manifest. Selaraskan manifest dengan struktur aktual melalui prosedur perubahan.

##### 8.2 Cara memvalidasi manifest

1. **Bentuk.** Pastikan JSON dapat diparsing, semua bidang wajib tersedia, tipe benar, dan versi skema didukung.
2. **Makna.** Pastikan setiap ID kebutuhan dan uji benar-benar ada. Path yang sama tidak boleh sekaligus beku dan dapat diubah. Perlakukan rename sebagai perubahan pada lokasi lama dan baru.
3. **Dasar.** Periksa revisi aktual dan perubahan lokal yang sudah ada, termasuk berkas baru yang belum terlacak. Catat keadaan sebelum agen bekerja.
4. **Cakupan.** Bandingkan hasil akhir dengan kondisi awal. Periksa edit, penambahan, penghapusan, perpindahan, dan perubahan konfigurasi. Tinjau lokasi akhir yang dirujuk oleh path.
5. **Isi.** Baca perubahan substantif. Mengedit berkas yang diizinkan masih bisa mengubah aturan yang dilarang.
6. **Bukti.** Tunjukkan status setiap cek. Jika pemeriksa manifest tidak dijalankan, tulis “belum diperiksa”.

Untuk aset beku, inventaris dapat mencatat ukuran dan checksum dari baseline yang disetujui. Kecocokan menunjukkan bahwa isi yang dibandingkan sama menurut pemeriksaan tersebut. Ia tidak menjamin isi awal memang benar. Ketika perubahan aset disetujui, buat baseline baru setelah revisi ditinjau. Jangan memperbarui angka acuan untuk menutupi kegagalan.

#### 9. Menempatkan engine, framework, dan data pada tanggung jawab yang tepat

Sebelum meminta teknologi tertentu, uraikan urutan kejadian. Siswa memilih B. Tombol mengirim jawaban. Aturan menentukan apakah percobaan sah. Sesi menyimpan hasil. Ringkasan membaca keadaan terbaru. Tampilan memperlihatkan dua ukuran. Setiap langkah punya alasan untuk ada.

| Bagian | Mengetahui | Menghasilkan | Tidak mengambil alih |
|---|---|---|---|
| Antarmuka | Pilihan siswa, fokus, status tombol | Peristiwa yang membawa ID soal dan percobaan | Rumus skor |
| Pemeriksa jawaban | ID soal, opsi yang sah, kunci | Sah atau tidak, benar atau salah | Perubahan layar |
| Aturan percobaan | ID percobaan dan hasil terdahulu | Transisi sah atau penolakan duplikat | Penyimpanan permanen |
| Pengelola sesi | Keadaan setiap soal | Keadaan sesi terbaru | Makna baru untuk nilai |
| Penyusun ringkasan | Hasil awal dan penguasaan per soal | Jumlah awal, penguasaan, progres | Menilai ulang dari label visual |
| Adapter presentasi | Data ringkasan | Teks dan tampilan yang bisa dibaca | Keputusan kebijakan |

Istilah *engine* cukup dipakai untuk menyebut sekelompok aturan yang kohesif. Keenam tanggung jawab tadi dapat hidup dalam aplikasi kecil dengan beberapa fungsi. Tidak ada kebutuhan otomatis untuk enam server, enam pustaka, atau enam agen.

##### 9.1 Kontrak data yang mencegah salah hitung

Bayangkan satu soal mempunyai data berikut setelah siswa memperbaiki jawabannya.

```json
{
  "questionId": "Q1",
  "attempts": [
    {"id": "Q1-1", "option": "A", "correct": false},
    {"id": "Q1-2", "option": "B", "correct": true}
  ]
}
```

Asumsikan kunci Q1 adalah B. Hasil awal diambil dari percobaan sah pertama. Penguasaan bernilai benar bila pernah ada percobaan benar. Jumlah percobaan sama dengan banyaknya entri sah yang unik. Jika belum ada entri, bedakan “belum dijawab” dari “salah”. Contoh struktur ini memudahkan pemeriksaan manual. Bila cukup dengan data ringkas, tim dapat memilih bentuk lain selama perilaku dan bukti tetap sama.

**Invarian** adalah syarat yang harus tetap benar setelah setiap operasi yang sah. Untuk studi kasus berlaku hubungan berikut.

> 0 ≤ jumlah benar pertama ≤ jumlah dikuasai ≤ jumlah soal terjawab ≤ 3.

Jumlah percobaan sah minimal sebanyak soal terjawab dan dapat melebihi tiga. Dengan menyatakan batas ini, tim dapat mendeteksi hasil mustahil tanpa perlu mengetahui semua urutan klik sebelumnya.

##### 9.2 Memilih framework secara bertanggung jawab

Tentukan dahulu perubahan apa yang mungkin terjadi. Jika layar sering berubah tetapi rumus stabil, rumus perlu bisa diuji tanpa merender layar. Jika data hanya hidup selama sesi, penambahan database perlu alasan baru. Jika aplikasi yang ada sudah memiliki struktur yang berfungsi, hitung biaya migrasi dan risiko regresi sebelum mengganti framework.

Catatan keputusan teknis singkat memuat masalah, pilihan yang dipertimbangkan, alasan pemilihan, konsekuensi dan kapan dibuka kembali. Untuk Latihan Pecahan, sesi di memori dipilih karena guru meninjau hasil langsung bersama siswa. Permintaan guru melihat hasil besok menjadi pemicu untuk meninjau ulang keputusan tersebut.

---

#### 10. Menyusun milestone yang menghasilkan bukti

Milestone bernilai jika hasilnya dapat dinilai dan menjadi masukan yang jelas untuk tahap berikutnya. “Frontend 80%” sulit ditafsirkan jika satu pun perjalanan siswa belum dapat diselesaikan.

| Tahap | Masukan | Pekerjaan | Bukti keluar |
|---|---|---|---|
| M00 · Makna | Tujuan guru | Tetapkan dua ukuran, aturan sesi dan contoh hitungan | Guru dapat memprediksi hasil enam percobaan |
| M01 · Alur tipis | Keputusan M00 | Satu soal dari layar awal sampai pembahasan dengan data contoh | Demonstrasi satu jalur. Tandai hasil sementara yang belum mencakup semua aturan |
| M02 · Aturan | Struktur M01 dan contoh manual | Wujudkan validasi, skor pertama, pengulangan, penolakan duplikat pada modul aturan | AC-02 hingga AC-05 lulus pada tingkat modul |
| M03 · Integrasi | Modul M02 | Hubungkan tiga soal, daftar, ringkasan dan reset | Seluruh AC-01 hingga AC-08 diperiksa melalui interaksi nyata |
| M04 · Peninjauan | Kandidat M03 | Uji layar, akses, regresi, perubahan berkas dan skenario baru | Bukti terhadap satu kandidat bernama, temuan dan statusnya |
| M05 · Penerimaan | Kandidat dan laporan | Uji privat oleh guru serta keputusan lanjut | Keputusan eksplisit tentang penggunaan yang diizinkan |

##### 10.1 Kapan tahap perlu dipecah?

Pecah bila satu tahap memerlukan keputusan pemilik yang belum tersedia, menyentuh dua area yang mudah gagal secara independen, atau menghasilkan perubahan terlalu besar untuk diperiksa secara masuk akal. Gabungkan bila dua tahap berulang kali memindahkan informasi yang sama dan hasil tahap pertama tidak dapat dinilai sendiri.

##### 10.2 Contoh prompt milestone yang siap diadaptasi

```text
Kerjakan M02 pada Latihan Pecahan sesuai kontrak 1.0.

Baca keputusan DEC-01, REQ-02 sampai REQ-05, AC-02 sampai AC-05,
manifest M02, modul skor dan tes terkait. Cocokkan dasar proyek
dengan kondisi aktual sebelum mengedit.

Implementasikan aturan percobaan pada modul yang sudah ada.
Jawaban kosong bukan percobaan. Hasil sah pertama tidak berubah.
Salah lalu benar berarti awal 0 dan penguasaan 1.
Peristiwa yang sama dua kali hanya dihitung sekali.
Sesudah Coba lagi, jawaban yang sama boleh dihitung sebagai percobaan baru.

Pertahankan UI, isi soal dan kebijakan penyimpanan.
Jangan melakukan deployment atau mengubah tes untuk melonggarkan syarat.
Jika perlu menyentuh berkas tambahan, jelaskan kebutuhan dan dampaknya.
Lanjutkan bagian independen yang masih berada dalam mandat.

Jalankan tes relevan yang tersedia. Periksa seluruh perubahan.
Laporkan ID uji, hasil yang diharapkan, hasil aktual, berkas yang berubah,
hal yang belum diverifikasi dan masukan untuk M03.
Jangan menyimpulkan bahwa interaksi browser sudah lulus dari tes modul.
```

Perintah di atas berguna karena menghubungkan keputusan, konteks, batas, pekerjaan dan bukti. Jika folder atau perintah belum tersedia, jangan mengarang bahwa pemeriksaan telah dilakukan.

#### 11. Mengelola konteks lintas percakapan dan alat

Konteks kerja mencakup informasi yang tersedia dan relevan ketika suatu keputusan dibuat. Menyimpan dokumen di suatu lokasi tidak menjamin pelaksana membacanya. Sebaliknya, menghadirkan seluruh sejarah percakapan dapat memasukkan alternatif yang sudah dibatalkan.

##### Tiga lapisan konteks

| Lapisan | Contoh isi | Waktu dimuat |
|---|---|---|
| Tetap | Tujuan, aturan global, keputusan aktif, larangan utama, cara menentukan versi | Awal sesi dan saat kontrak berubah |
| Lokal tahap | ID kebutuhan, komponen terkait, tes, antarmuka pemanggil dan dependensi | Saat mengerjakan milestone terkait |
| Diagnostik | Log, perubahan terbaru, rekaman peristiwa, reproduksi minimum | Ketika pertanyaan atau gejala tertentu muncul |

**Contoh pemuatan selektif.** Ketika skor pertama berubah setelah mencoba lagi, mulai dari DEC-01, fungsi pencatatan, pemanggil saat klik, fungsi penyusun ringkasan, dan tes skor. Jika keadaan internal benar tetapi tampilan salah, perluas ke pengikatan UI. Jika kesalahan hanya muncul setelah kembali ke daftar, periksa siklus hidup sesi. Tidak ada alasan awal untuk membaca aset promosi.

Pemilihan konteks yang terlalu ketat juga berbahaya. Suatu fungsi mungkin dipakai laporan lain. Sebelum mengubah antarmukanya, telusuri pemanggil, pengujian dan kontrak data yang relevan. Perluas pembacaan saat ada bukti ketergantungan.

##### Kapan RAG membantu?

*Retrieval-augmented generation* atau RAG adalah pendekatan untuk mengambil potongan informasi yang relevan dari suatu koleksi dan menyediakannya ketika menyusun jawaban. Untuk proyek kecil, daftar isi, pencarian teks dan tautan ID sering cukup. Pertimbangkan pengambilan otomatis ketika koleksi besar, berulang kali ditelusuri dan sulit dipilih manual.

Jika memakai pengambilan otomatis, simpan identitas dokumen, versi, status aktif, dan lokasi bagian. Uji dengan pertanyaan yang sudah diketahui jawabannya. Pastikan pencarian “nilai setelah mencoba lagi” memunculkan DEC-01 aktif. Periksa apakah catatan lama yang bertentangan masih masuk tanpa penanda. Aturan global penting sebaiknya dimuat secara eksplisit.

##### Catatan pindah sesi

```text
Proyek dan kontrak     Latihan Pecahan 1.0
Tahap                   M02 menuju M03
Keputusan tetap         DEC-01, hasil awal dan penguasaan terpisah
Dasar kode              [revisi aktual dan perubahan lokal yang tersisa]
Sudah diverifikasi      [ID tes, lingkungan, bukti, waktu]
Belum diverifikasi      Klik ganda dan navigasi melalui browser
Masalah terbuka         [ID, dampak, langkah reproduksi]
Lanjutkan dari          Hubungkan modul penilaian ke tiga soal
Batas                   Sesi di memori, tanpa akun dan tanpa deployment
```

Simpan ringkasan sebagai indeks menuju bukti. Jika ringkasan dan bukti berbeda, periksa versi dan kondisi aktual terlebih dahulu.

#### 12. Menjalankan satu siklus kerja

1. **Potret kondisi dasar.** Kenali revisi, berkas lokal pengguna, perilaku saat ini dan cara menjalankan pemeriksaan yang tersedia.
2. **Ulangi tujuan secara operasional.** “Sesudah salah lalu benar, hasil pertama tetap 0.” Kalimat ini dapat diuji.
3. **Cari reproduksi minimum.** Untuk bug, tunjukkan kegagalan sebelum perbaikan jika bisa. Untuk fitur baru, tulis harapan sebelum memilih implementasi.
4. **Tentukan perubahan terkecil yang menyelesaikan penyebab.** Hindari perubahan gaya atau migrasi besar yang tidak dibutuhkan.
5. **Uji pada tingkat terdekat.** Periksa aturan lebih dulu, kemudian hubungan dengan sesi, lalu tindakan dari layar.
6. **Baca perubahan keseluruhan.** Cari perubahan sampingan, pekerjaan pengguna yang tertimpa, tes yang melemah, dan berkas baru.
7. **Bandingkan dengan kontrak.** Kelompokkan hasil menjadi lulus, gagal, terhalang dan belum dijalankan.
8. **Putuskan langkah berikut.** Terima tahap, revisi, tinjau keputusan produk, atau tahan bagian yang belum dapat dibuktikan.

Jika pengujian gagal, pilih tindakan berdasarkan gejala. Ketika nilai aktual berbeda dari contoh manual, periksa aturan. Ketika alat tidak bisa dibuka, tangani hambatan lingkungan. Ketika tes tidak stabil, kumpulkan kondisi terjadinya masalah. Mengulang perintah yang sama tanpa hipotesis baru hanya memberi sedikit informasi.

---

#### 13. Menguji janji produk

Kriteria penerimaan menentukan perilaku yang harus tersedia. Kasus uji memilih kondisi konkret untuk memeriksanya. Bukti menunjukkan apa yang benar-benar terjadi. Ketiganya terhubung, tetapi satu kriteria sering memerlukan beberapa kasus uji.

##### 13.1 Matriks penerimaan Latihan Pecahan

| ID | Acuan | Kondisi dan tindakan | Hasil yang wajib terlihat |
|---|---|---|---|
| AC-01 | REQ-01 | Mulai sesi baru | Tiga soal belum dijawab, progres 0/3, ringkasan akhir belum tersedia |
| AC-02 | REQ-02 | Periksa tanpa memilih opsi | Ada pesan, tidak tercipta percobaan, progres tetap |
| AC-03 | REQ-03 | Q1 salah lalu benar | Hasil awal Q1 tetap 0 |
| AC-04 | REQ-04 | Setelah salah tekan Coba lagi lalu jawab benar | Penguasaan Q1 menjadi 1, tidak ada percobaan tambahan setelah benar |
| AC-05 | REQ-05 | Kirim ID sama dua kali, lalu ulang resmi dengan opsi salah sama | Satu entri untuk ID pertama dan satu untuk ID baru |
| AC-06 | REQ-06 | Periksa, kembali ke daftar, buka lagi | Pembahasan dan hasil sebelumnya tersedia, tidak ada penambahan percobaan |
| AC-07 | REQ-07 | Jalankan lima percobaan contoh bagian 4 | Hasil awal 1/3, dikuasai 2/3. Perbaiki Q3, lalu lihat 1/3 dan 3/3 |
| AC-08 | REQ-08 | Batalkan reset, konfirmasi reset, lalu uji muat ulang pada sesi baru yang sudah berisi jawaban | Batal mempertahankan hasil. Dua cara mengakhiri sesi kembali ke awal |

##### 13.2 Berbagai tingkat pemeriksaan

- **Unit.** Berikan urutan percobaan pada fungsi perhitungan. Uji hasil, duplikat, kondisi kosong dan batas. Ini membantu menemukan kesalahan rumus dengan cepat.
- **Integrasi.** Periksa apakah pemanggil memberikan identitas percobaan yang benar dan ringkasan membaca sesi yang sama. Dua modul dapat lulus sendiri tetapi salah saat dihubungkan.
- **Ujung ke ujung.** Mulai dari layar awal dan ikuti tindakan siswa. Perhatikan tampilan, perubahan navigasi dan hasil akhir.
- **Regresi.** Jalankan kembali perilaku yang sebelumnya benar dan mungkin terdampak. Setelah memperbaiki klik ganda, pastikan Coba lagi masih bekerja.
- **Eksplorasi.** Coba urutan yang tidak tertulis seperti membuka daftar berkali-kali, memilih opsi dengan keyboard, atau menekan dua tombol berdekatan. Simpan temuan penting sebagai tes tetap.
- **Penerimaan manusia.** Minta guru menjelaskan arti kedua angka tanpa dibantu. Sistem dengan perhitungan benar masih dapat membingungkan guru jika label tidak jelas.

##### 13.3 Bagaimana pengujian dapat memberi rasa aman yang keliru?

Jika tim menganggap jawaban terakhir adalah skor awal, ia mungkin menulis fungsi dan tes dengan asumsi yang sama. Seluruh tes bisa hijau. Minta guru menulis hasil untuk satu urutan yang belum dilihat pelaksana. Itu memberi pembanding yang lahir dari tujuan belajar.

Pada salinan percobaan yang aman, tim juga dapat sengaja mengganti aturan “ambil entri pertama” menjadi “ambil entri terakhir”. AC-03 seharusnya gagal. Jika tetap lulus, periksa apakah kasus tersebut benar-benar membedakan kedua aturan. Pulihkan perubahan percobaan dan pastikan tidak ikut dalam kandidat.

**Tes berulang punya nilai** ketika memeriksa koreksi, mengukur ketidakstabilan, membandingkan lingkungan atau melindungi perilaku lama. Pengulangan menjadi pemborosan ketika tim terus menjalankan tes yang tidak menjawab pertanyaan atau hanya memilih hasil terakhir yang hijau.

##### 13.4 Status bukti

| Status | Arti | Contoh laporan jujur |
|---|---|---|
| LULUS | Pemeriksaan dijalankan dan hasil sesuai | Urutan AC-07 menghasilkan 1/3 dan 2/3 pada kandidat yang disebutkan |
| GAGAL | Pemeriksaan dijalankan dan hasil berbeda | Q1 salah lalu benar mengubah hasil pertama |
| TERHALANG | Ada prasyarat tertentu yang mencegah eksekusi | Browser target tidak tersedia di lingkungan uji |
| BELUM DIJALANKAN | Belum ada upaya pengujian yang memadai | Uji penerimaan guru dijadwalkan setelah integrasi |
| TIDAK BERLAKU | Kasus berada di luar cakupan yang disepakati | Sinkronisasi perangkat tidak termasuk versi sesi lokal |

Contoh laporan simulasi “6 lulus, 1 gagal, 1 terhalang dari 8” mengandung lebih banyak informasi daripada “semua tes yang berhasil dijalankan sudah diperbaiki”. Jangan menyingkirkan kegagalan penting dari penyebut atau mengubah aturan kelulusan setelah melihat hasil.

#### 14. Audit manual dengan DevTools, Git diff, dan README

##### 14.1 Telusuri satu bug hingga menemukan lapisan yang salah

**Gejala simulasi.** Setelah Q1 salah lalu benar, layar menampilkan hasil awal 1 dan penguasaan 1. Harapan guru adalah 0 dan 1.

| Langkah | Hal yang diperiksa | Arti hasil |
|---|---|---|
| 1 | Ulangi pada sesi kosong dan catat urutan klik | Gejala yang dapat diulang memberi dasar untuk membandingkan perbaikan |
| 2 | Gunakan breakpoint di fungsi penerima jawaban pada panel Sources | Jika satu klik memicu dua penerimaan, periksa pengikatan aksi dan penjagaan duplikat |
| 3 | Lihat riwayat percobaan sesudah jawaban kedua | Jika hanya tersisa jawaban benar, telusuri penimpaan data atau pembuatan sesi baru |
| 4 | Periksa hasil fungsi ringkasan | Jika riwayat lengkap tetapi hasil awal 1, periksa pemilihan percobaan |
| 5 | Bandingkan nilai internal dengan teks yang tampil | Jika hasil internal 0 tetapi layar 1, periksa pengikatan label dan render |
| 6 | Uji lagi setelah kembali ke daftar dan membuka soal | Jika gagal hanya setelah berpindah layar, periksa pemulihan keadaan |

Panel **Console** membantu melihat peringatan dan kesalahan saat tindakan terjadi. Panel **Network** membantu mengamati apakah pengiriman jawaban membuat permintaan yang tidak diharapkan. Bedakan pemuatan aset dari pengiriman jawaban. Panel **Application** membantu memeriksa penyimpanan browser untuk origin aplikasi. Panel **Elements** membantu menelusuri label, fokus dan tata letak. Ketiadaan pesan kesalahan di Console tidak membuktikan rumus benar.

Untuk kasus sesi di memori, periksa perilaku setelah reload sekaligus lokasi penyimpanan yang relevan. Satu pengamatan jaringan hanya membuktikan apa yang tampak pada skenario pengamatan tersebut. Jangan memasukkan data pribadi atau rahasia ke bukti audit.

##### 14.2 Memeriksa perubahan kode

Contoh perintah baca untuk proyek yang memang menggunakan Git. Jalankan dari repositori yang benar dan catat hasil sebelum maupun sesudah pekerjaan.

```bash
git status --short
git rev-parse HEAD
git diff --stat
git diff
git diff --cached
git ls-files --others --exclude-standard
```

- Status menunjukkan perubahan pada working tree dan indeks. Identitas HEAD membantu mengenali revisi commit awal. Perubahan lokal yang belum menjadi commit tetap perlu dicatat.
- Diff biasa membandingkan perubahan pada berkas terlacak yang belum dimasukkan ke indeks dengan isi indeks. Diff cached memperlihatkan perubahan yang sudah masuk ke indeks relatif terhadap commit acuan.
- Berkas baru yang belum terlacak perlu diperiksa terpisah. Jika agen membuat commit, bandingkan pula revisi dasar dengan revisi akhir menggunakan `git diff REV_AWAL REV_AKHIR` setelah mengganti kedua penanda dengan revisi yang sesuai.
- Statistik menunjukkan ukuran perubahan. Baca isinya untuk menilai makna. Satu baris yang mengganti rumus skor bisa lebih penting daripada ratusan baris penataan ulang.

**Pertanyaan peninjau.** Dapatkah setiap perubahan dijelaskan melalui kebutuhan aktif? Apakah tes lama dihapus, ekspektasinya dilonggarkan, atau konfigurasi ikut berganti? Apakah berkas pengguna yang sudah berubah sebelum pekerjaan dimulai tetap utuh? Adakah perubahan di luar lingkup yang disembunyikan oleh ringkasan yang terlalu singkat?

##### 14.3 Memeriksa kebenaran README revisi

Laporan pendamping ditulis di paket revisi tersendiri bila itu pola distribusi yang dipakai. Hindari menimpa README utama hanya untuk memuat catatan revisi. Contoh tabel berikut menggambarkan skenario perbaikan, bukan perubahan nyata.

| Path | Sebelum → sesudah | Alasan dan dampak | Perlakuan |
|---|---|---|---|
| src/scoring.ts | Membaca entri akhir → membaca entri awal | Memulihkan REQ-03, berdampak pada ringkasan | Transfer ke lokasi yang sama |
| tests/scoring.test.ts | Hanya sekali jawab → ditambah salah lalu benar | Menjaga AC-03 dari regresi | Transfer sebagai tes proyek |
| audit/hasil.md | Belum ada → bukti pengujian | Membantu peninjauan | Pendamping |
| README.md pada akar paket revisi | Petunjuk penerapan | Menjelaskan isi dan urutan verifikasi | Pendamping, jangan timpa README proyek |

Periksa dua arah. Setiap baris README harus punya berkas atau operasi yang benar-benar ada. Setiap perubahan aktual harus dapat ditemukan dalam laporan. Nyatakan penghapusan, perpindahan, kebutuhan menjalankan ulang build, kompatibilitas versi dan cara memulihkan. Jika paket berisi skrip transfer, beri kategori alat bantu, tinjau daftar target dan sediakan simulasi tanpa penulisan bila diperlukan.

#### 15. Revisi yang terkendali

Mulailah dari pertanyaan “Apakah hasil aktual menyimpang dari aturan yang sudah disetujui?” Jika ya, mungkin ada bug. Jika hasil mengikuti aturan lama tetapi pemilik menginginkan hal berbeda, itu perubahan kebutuhan. Jika aturan lama memungkinkan beberapa makna, tandai sebagai klarifikasi dan ukur dampaknya.

| Permintaan | Kategori | Tindakan |
|---|---|---|
| “Nilai pertama berubah setelah siswa mencoba lagi.” | Bug terhadap REQ-03 | Reproduksi, perbaiki penyebab, pertahankan ekspektasi tes |
| “Saya ingin menampilkan nilai terbaik juga.” | Usulan fitur | Uji apakah berbeda dari penguasaan untuk soal biner. Hindari dua label untuk angka identik |
| “Kata selesai maksud saya sudah benar semua.” | Perubahan definisi jika REQ-07 sudah berlaku | Tinjau kembali waktu akses ringkasan dan jalur siswa yang belum berhasil |
| “Guru harus membuka hasil kemarin.” | Perubahan cakupan data | Buka kembali keputusan sesi sementara, akses dan retensi |
| “Label kedua membingungkan murid.” | Temuan kegunaan | Uji alternatif label tanpa mengubah rumus |

##### Contoh keputusan perubahan CR-01

Guru ingin membaca hasil keesokan hari. Tanyakan apakah kebutuhan itu cukup dipenuhi dengan berkas yang guru simpan sendiri. Jika cukup, ekspor manual menghindari kebutuhan akun dalam versi berikutnya. Jika guru menginginkan hasil otomatis muncul pada perangkat lain, diperlukan keputusan baru mengenai identitas, sarana pemindahan dan batas akses.

| Opsi | Manfaat | Konsekuensi |
|---|---|---|
| Ekspor ringkasan manual | Guru memegang salinan dan dapat membukanya nanti | Perlu tindakan sebelum sesi hilang. Tentukan isi dan nama berkas |
| Simpan lokal | Hasil dapat dibuka ulang pada lingkungan penyimpanan yang sama | Perlu kebijakan hapus, batas perangkat bersama dan pemulihan |
| Laporan lintas perangkat | Guru bisa meninjau dari perangkat lain | Perlu rancangan akses, transfer, retensi dan skenario kegagalan |

Selama keputusan belum dibuat, versi 1.0 tetap memiliki batas sebelumnya. Jika ekspor manual dipilih, tulis persyaratan baru yang membedakan sesi di memori dari berkas yang sengaja diunduh. Tambahkan uji pembatalan dan kegagalan unduh. Jangan mengubah arti reset seolah-olah berkas yang telah disimpan pengguna juga terhapus.

**Urutan revisi.** Catat permintaan → identifikasi perilaku lama → petakan dampak → pilih keputusan → perbarui versi dan tes → implementasikan → periksa perubahan → uji kembali → perbarui laporan. Bug biasanya mempertahankan aturan lama. Perubahan kebijakan memerlukan ekspektasi baru yang disetujui.

#### 16. Kapan pekerjaan layak dinyatakan selesai?

Bedakan kemampuan untuk memulai, selesainya perubahan, penerimaan fitur, dan keputusan rilis. Masing-masing membutuhkan bukti yang berbeda.

| Gerbang | Pertanyaan | Tahan apabila |
|---|---|---|
| Siap dikerjakan | Apakah perilaku penting bisa diprediksi dan lingkup dikenal? | Dua tafsir masih memberi nilai berbeda |
| Selesai diimplementasikan | Apakah perubahan yang diminta ada dan bisa dijalankan? | Fungsi utama masih memakai data semu tanpa penanda |
| Diterima secara fungsional | Apakah kriteria kritis terbukti pada kandidat yang sama? | Hasil salah, penggunaan ganda tercatat, atau perilaku utama belum diuji |
| Siap uji privat | Apakah batas eksperimen dipahami dan sesi dapat dimulai kembali dengan aman? | Penguji berisiko memakai data nyata pada rancangan yang belum siap |
| Siap rilis publik | Apakah operasi, dukungan, akses, data, kapasitas dan pemulihan sesuai lingkup publik sudah ditinjau? | Bukti hanya berasal dari demo lokal atau masalah kritis belum teratasi |

##### 16.1 Contoh keputusan yang jujur

Misalkan semua tes fungsi perhitungan lulus. Di browser, klik ganda menghasilkan dua ID percobaan yang berbeda. Fungsi penolak duplikat bekerja jika ID sama, tetapi dua klik sudah diberi dua identitas berbeda. **Tahan penerimaan alur pengguna.** Periksa kapan ID percobaan dibuat. Satu identitas seharusnya bertahan sampai ada tindakan sah untuk membuka percobaan baru.

Setelah diperbaiki, jalankan AC-05 pada tingkat modul dan browser, lalu AC-04 serta AC-07 untuk melihat dampak samping. Periksa lagi revisi kandidat. Bukti lama tetap berharga sebagai riwayat, tetapi tidak otomatis membuktikan perubahan baru.

##### 16.2 Persiapan pemulihan

Kenali versi terakhir yang diketahui berfungsi, catat apa yang berubah, dan tentukan bagaimana memulihkannya tanpa menghapus pekerjaan lain. Pada aplikasi yang menyimpan data, periksa apakah versi lama masih bisa membaca data baru. Pemulihan kode dapat meninggalkan perubahan data yang perlu ditangani tersendiri.

Untuk demo privat, tetapkan peristiwa yang menghentikan penggunaan, misalnya hasil salah atau sesi terhapus saat berpindah halaman. Untuk rilis lebih luas, tetapkan penanggung jawab, sinyal kegagalan, jalur pelaporan dan cara memeriksa bahwa pemulihan berhasil. Jangan menyatakan “100% production ready” hanya karena daftar tugas selesai.

---

#### 17. Mengukur pemborosan token, biaya, dan waktu

Dokumen yang baik juga memerlukan pekerjaan. Menulis PRD panjang untuk perubahan label dapat menghabiskan lebih banyak waktu daripada perubahan itu sendiri. Sebaliknya, satu contoh hitungan dapat mencegah beberapa putaran revisi. Pertanyaan yang penting adalah **berapa biaya total untuk memperoleh hasil yang benar-benar diterima?**

##### 17.1 Pisahkan jenis pengeluaran

- **Persiapan.** Waktu merumuskan tujuan, membuat contoh, memilah dokumen dan menyusun kontrak.
- **Eksekusi.** Pekerjaan implementasi, pembacaan konteks, pemakaian alat dan perbaikan teknis.
- **Verifikasi.** Pengujian, peninjauan, pemeriksaan manual dan penilaian pengguna.
- **Kerja ulang.** Perubahan karena kesalahpahaman, instruksi kedaluwarsa atau cacat yang lolos. Pisahkan dari penambahan fitur baru.
- **Operasi.** Biaya setelah rilis, penanganan insiden dan pemeliharaan.

Token, batas penggunaan akun, biaya uang, waktu tunggu dan jam kerja manusia mempunyai satuan berbeda. Tangkapan layar sisa kuota saja tidak memberi jumlah token per tugas. Jika data token tidak tersedia, tandai tidak diketahui. Tetap ukur durasi, hasil diterima, revisi dan cacat.

##### 17.2 Simulasi dua cara kerja

Angka berikut sepenuhnya ilustratif. Anggap kedua tim mencapai hasil yang sama melalui gerbang penerimaan identik. Waktu per tahap tidak tumpang tindih.

| Komponen waktu | A · Langsung membangun | B · Menetapkan kontrak lebih awal |
|---|---:|---:|
| Persiapan | 10 menit | 45 menit |
| Implementasi | 80 menit | 75 menit |
| Verifikasi | 30 menit | 35 menit |
| Kerja ulang | 90 menit | 20 menit |
| **Total** | **210 menit** | **175 menit** |

Dalam simulasi, B menghemat 35 menit atau sekitar 16,7% dari 210 menit. Perhitungan ini tidak membuktikan penghematan token. Jika kerja ulang A hanya 15 menit, total A menjadi 135 menit dan A lebih cepat 40 menit. Dengan angka lain tetap, titik impas terjadi saat kerja ulang A mencapai 55 menit.

**Makna keputusan.** Nilai dokumentasi bertambah ketika kesalahan mahal, banyak bagian bergantung pada keputusan yang sama, atau pekerjaan akan dilanjutkan berkali-kali. Gunakan bentuk dokumentasi terpendek yang memadai untuk risiko tersebut.

##### 17.3 Cara menguji klaim penghematan

1. Sediakan beberapa tugas sebanding dengan acuan hasil dan tes yang sama untuk setiap pasangan. Sertakan tugas kecil dan tugas lintas modul.
2. Gunakan salinan dasar proyek yang sama, alat yang setara, batas waktu dan lingkungan serupa. Mulai sesi terpisah agar solusi percobaan pertama tidak bocor.
3. Jalur A menerima pengarahan biasa. Jalur B menerima kebutuhan yang sama dalam struktur kontrak. Bila B mendapat informasi substantif tambahan, nyatakan bahwa eksperimen menguji manfaat keseluruhan proses klarifikasi. Untuk mengisolasi efek format, samakan isi faktual kedua jalur.
4. Seimbangkan urutan percobaan dan ulangi beberapa kali. Bila memungkinkan, minta peninjau menilai hasil tanpa tahu jalurnya.
5. Catat waktu persiapan, token masukan/keluaran jika tersedia, waktu kerja manusia, waktu tunggu, jumlah intervensi, kegagalan, regresi dan hasil yang lolos.
6. Laporkan jumlah tugas diterima beserta total percobaan. Sajikan median dan rentang waktu. Jangan membuang tugas gagal dari perhitungan biaya keseluruhan.
7. Hitung biaya per tugas diterima dengan membagi total biaya semua percobaan oleh jumlah hasil yang diterima. Bila tidak ada yang diterima, laporkan apa adanya. Jangan membagi dengan nol.

Jika tarif penggunaan tersedia, hitung setiap kategori sesuai tarifnya dan pisahkan dari biaya kerja manusia. Pada paket langganan tanpa rincian pemakaian, jangan menyulap persentase kuota menjadi nilai uang per token. Hindari pula menjumlahkan waktu tunggu dan waktu manusia yang berlangsung bersamaan sebagai durasi kalender.

#### 18. Memilih banyaknya proses yang diperlukan

| Situasi | Perangkat kerja minimum | Kapan harus ditambah |
|---|---|---|
| Ubah ejaan satu label | Teks sebelum/sesudah, lokasi, cek tampilan | Label dipakai lintas bahasa, ekspor atau pembaca layar |
| Prototipe ide | Pertanyaan eksperimen, contoh masukan, batas waktu, cara menilai | Prototipe mulai digunakan untuk keputusan nyata |
| Fitur dengan beberapa keadaan | PRD ringkas, tabel transisi, contoh batas, tes dan diff | Menyentuh data lama atau kebijakan global |
| Perubahan lintas modul | Kontrak, peta dependensi, milestone, manifest dan regresi | Ada risiko migrasi, hak akses atau kehilangan data |
| Layanan publik | Semua yang relevan ditambah rencana operasi, pemulihan, dukungan dan pemantauan | Dampak pengguna atau kewajiban operasional meningkat |

##### Tanda proses terlalu berat

Keputusan sederhana disalin ke banyak tempat. Tim menghabiskan waktu merapikan format tanpa menemukan keputusan baru. Setiap perubahan memerlukan pembaruan dokumen yang tidak pernah dibaca. Pangkas duplikasi, satukan bagian kecil dan pertahankan bukti yang digunakan untuk mengambil keputusan.

##### Tanda proses terlalu ringan

Perdebatan yang sama selalu kembali. Tidak ada yang dapat menjelaskan mengapa fitur berubah. Tes dipilih sesudah hasil terlihat. Perbaikan kecil merusak alur lain. Tambahkan dokumen atau pemeriksaan yang menutup penyebab spesifik tersebut.

#### 19. Hubungan UI/UX DIRECTOR dan PROMPTFORMA

Dalam rancangan ekosistem yang dibahas, kedua produk memiliki peran berbeda. Pembagian ini juga dapat dijalankan secara manual menggunakan satu dokumen Markdown.

| Titik kerja | Pertanyaan | Hasil yang diteruskan |
|---|---|---|
| Pemilik produk | Masalah siapa yang ingin saya selesaikan? | Tujuan dan contoh penggunaan |
| UI/UX DIRECTOR | Layar apa yang dipilih, apa fungsi tiap bagian, dan kemampuan apa yang diperlukan? | PRD, peta aksi, batas, keputusan dan kriteria penerimaan |
| PROMPTFORMA | Bagaimana keputusan tadi disusun menjadi instruksi yang dapat dikerjakan bertahap? | Kontrak, ketentuan global, konteks milestone, dan daftar bukti |
| AI coding agent | Perubahan apa yang perlu dibuat dalam proyek aktual? | Implementasi, perubahan berkas dan bukti pemeriksaan |
| Peninjau dan pemilik | Apakah implementasi memenuhi tujuan awal? | Temuan, keputusan penerimaan dan batas rilis |

Konsep DPIS dapat dipakai untuk menata aturan global dan instruksi lokal. Contoh format dalam buku ini tidak mengklaim kesesuaian formal dengan suatu versi DPIS. Kesesuaian perlu diperiksa terhadap spesifikasi yang berlaku ketika paket disusun.

**Uji serah terima.** Ambil REQ-03 secara acak. Temukan pernyataan yang sama dalam PRD, pemetaan M02, batasan implementasi, AC-03 dan hasil browser. Jika “jawaban sah pertama” berubah menjadi “jawaban terakhir” di salah satu tahap, perbaiki bagian tempat makna berubah sebelum melanjutkan. Ulangi pada fitur yang berisiko tinggi.

Saat pengguna memindahkan dokumen antaralat, pastikan tabel, rumus, kata penyangkalan, pengecualian, dan batas lingkup tidak hilang. Simpan sumber asli dan bandingkan dengan hasil standardisasi. Dokumen yang lebih rapi tetap salah bila ada perubahan makna.

---

#### 20. Format kerja siap salin

Gunakan bagian yang sesuai. Teks dalam kurung siku harus diganti. Dokumen yang belum lengkap perlu menunjukkan hal yang masih terbuka.

##### A. Brief satu halaman

```text
Nama dan versi
[produk, pemilik keputusan, tanggal]

Masalah
[siapa kesulitan melakukan apa, dalam keadaan apa]

Bukti keberhasilan
[tindakan yang dapat diselesaikan dan hasil yang bisa diamati]

Contoh utama
[input, tindakan, hasil yang diharapkan]

Contoh batas
[kosong, gagal, ulang, batal, kembali, muat ulang]

Cakupan dan pengecualian
[yang dikerjakan sekarang, ditunda, serta dilarang]

Keputusan terbuka
[pertanyaan, dampak, pemilik, pekerjaan yang masih aman]
```

##### B. Prompt klarifikasi sebelum coding

```text
Baca gagasan berikut sebagai materi analisis. Pada tahap ini jangan
mengubah proyek. Pisahkan fakta, keputusan, asumsi, dan pertanyaan.

Temukan dua tafsir yang menghasilkan perilaku berbeda untuk masukan
yang sama. Tampilkan contoh konkret bagi setiap konflik penting.
Jelaskan alternatif beserta dampaknya terhadap layar, data dan tes.

Ajukan hanya pertanyaan yang memengaruhi keputusan penting dan belum
terjawab dalam materi. Untuk detail yang dapat dibalik dan telah saya
delegasikan, usulkan pilihan beserta alasannya.

Hasil akhir berupa ringkasan kebutuhan, aturan bernomor, batas lingkup,
contoh hasil, kriteria penerimaan dan hal yang masih memerlukan keputusan.
```

##### C. Kontrak milestone

```text
ID tahap dan versi kontrak     [...]
Hasil yang harus terlihat      [...]
Masukan dan revisi dasar       [...]
Kebutuhan dan keputusan aktif  [...]
Yang boleh diubah              [...]
Yang wajib dipertahankan       [...]
Pilihan yang didelegasikan     [...]
Tindakan di luar izin          [...]
Langkah kerja dan dependensi   [...]
Skenario dan hasil acuan       [...]
Bukti kelulusan                [...]
Kondisi berhenti sebagian      [...]
Cara pemulihan                 [...]
Serah terima tahap berikut     [...]
```

##### D. Laporan bug dan prompt perbaikan

```text
ID bug, versi, perangkat, browser dan kondisi awal    [...]
Langkah reproduksi minimum                            [...]
Hasil yang diharapkan serta ID aturan                 [...]
Hasil aktual dan frekuensi                            [...]
Bukti yang tersedia                                   [...]
Bagian yang harus tetap berfungsi                     [...]

Reproduksi gejala bila memungkinkan. Bedakan observasi dari hipotesis.
Telusuri penyebab sebelum melakukan revisi. Perbaiki dalam ruang lingkup
yang diizinkan. Tambahkan tes pembeda yang gagal pada perilaku lama
jika memungkinkan. Ulangi skenario asli dan regresi yang terdampak.
Laporkan hasil, perubahan dan batas verifikasi. Jangan mengubah makna
syarat penerimaan agar implementasi sekarang tampak benar.
```

##### E. Prompt audit independen

```text
Lakukan audit baca-saja terhadap kandidat [revisi] dengan acuan
[versi PRD dan keputusan aktif]. Bandingkan kondisi awal dengan hasil,
termasuk perubahan lokal, berkas baru, penghapusan dan perubahan tes.

Telusuri setiap klaim penting dari README ke perubahan aktual.
Periksa juga arah sebaliknya. Tunjukkan perubahan yang tidak dilaporkan.

Untuk setiap temuan tulis dampak pengguna, lokasi, skenario reproduksi,
hasil yang seharusnya, hasil aktual dan tingkat kepastian.
Pisahkan cacat terbukti, risiko yang masih perlu diuji dan saran opsional.
Jika bukti tidak tersedia, tulis batasnya. Jangan melakukan deployment.
```

##### F. Catatan keputusan dan permintaan revisi

```text
ID keputusan, status dan pemilik    [...]
Aturan lama dan contoh pemicu        [...]
Alternatif beserta konsekuensi       [...]
Pilihan yang disetujui dan alasan    [...]
Berlaku pada versi                   [...]
Menggantikan keputusan               [...]
Dampak UI, data, engine dan pengguna [...]
Tes lama yang tetap berlaku          [...]
Tes baru atau yang berubah           [...]
Cara membatalkan dengan aman         [...]
```

##### G. Laporan penerimaan dan rilis

```text
Kandidat, revisi, waktu dan lingkungan    [...]
Lingkup yang dinilai                      [...]
Kriteria wajib dan bukti per ID           [...]
Lulus / gagal / terhalang / belum diuji   [...]
Perubahan di luar rencana                 [...]
Risiko tersisa dan pemilik                [...]
Cara pemulihan serta cara memeriksanya    [...]
Keputusan                                 [terima / tahan / revisi]
Batas penggunaan yang diizinkan           [...]
Penanggung jawab keputusan                [...]
```

#### 21. Latihan untuk menguji pemahaman

##### Latihan 1 · Menemukan keputusan tersembunyi

Seorang pemilik berkata, “Buat aplikasi ujian yang otomatis mengirim jawaban saat waktu habis. Harus tetap bisa dipakai kalau internet putus.” Sebelum membaca pembahasan, tentukan tiga pertanyaan yang mengubah arsitektur dan satu skenario gagal.

**Pembahasan.** Apakah waktu habis berarti jawaban dikunci di perangkat atau sudah harus diterima server? Siapa yang menentukan waktu yang berlaku? Apakah peserta boleh membuka ulang perangkat sebelum pengiriman dikonfirmasi? Satu skenario penting adalah jaringan putus saat tenggat, jawaban terkunci, lalu koneksi pulih. Jika pemilik menerima antrean lokal, bedakan status “terkunci”, “menunggu pengiriman” dan “diterima”. Jika penerimaan server sebelum tenggat mutlak, jelaskan bahwa koneksi terputus membuat jaminan itu tidak dapat dipenuhi pada kondisi tersebut.

##### Latihan 2 · Mengkritik prompt tanpa menulis ulang seluruh aplikasi

> “Perbaiki semua bug, optimalkan semuanya, jangan ubah apa pun, langsung production ready.”

**Pembahasan.** “Jangan ubah apa pun” bertentangan dengan perbaikan apabila berlaku literal pada semua berkas. Tentukan perilaku apa yang harus tetap. Pilih satu kegagalan, cara reproduksi, batas perubahan dan tes regresi. Jika maksudnya mencari masalah terlebih dahulu, gunakan audit baca-saja. Setelah temuan diprioritaskan, keluarkan mandat perbaikan terpisah.

##### Latihan 3 · Menolak kesimpulan yang terlalu cepat

Seluruh tes modul skor lulus. Guru melaporkan bahwa salah lalu benar masih menghasilkan nilai awal 1. Apakah laporan guru pasti salah?

**Pembahasan.** Periksa versi yang dipakai, data yang sampai ke modul, urutan pemanggilan dan label ringkasan. Jalankan peristiwa yang sama melalui UI. Tes modul hanya membuktikan perilaku terhadap masukan dan kondisi yang diuji. Pertahankan kemungkinan bahwa guru memakai versi lama, layar salah membaca nilai, atau skenario tes tidak mewakili interaksi sebenarnya.

##### Latihan 4 · Mengukur efisiensi dengan benar

Metode A menghabiskan 120.000 token dan menghasilkan tiga tugas diterima dari empat percobaan. Metode B menghabiskan 150.000 token dan menghasilkan lima tugas diterima dari lima percobaan. Asumsikan tugas setara, seluruh token persiapan sudah dihitung, dan standar penerimaan sama. Mana yang lebih hemat per hasil diterima?

**Pembahasan.** A memakai 40.000 token per hasil diterima. B memakai 30.000. Dalam contoh ini B menggunakan 25% lebih sedikit token per hasil diterima walau total tokennya lebih tinggi. Kesimpulan itu terbatas pada contoh. Biaya uang dan waktu manusia masih harus dihitung terpisah.

##### Latihan 5 · Menentukan kapan harus berhenti menulis dokumen

Pemilik meminta perubahan teks tombol “Selesai” menjadi “Lihat hasil”. Tidak ada perubahan perilaku. Apa bentuk pengarahan minimum yang layak?

**Pembahasan.** Nyatakan layar dan tombol yang dimaksud, teks lama dan baru, larangan mengubah tindakan, serta pemeriksaan bahwa teks tidak terpotong dan tetap membawa pengguna ke tujuan yang sama. Periksa nama aksesibel dan bahasa lain jika berlaku. Jika itu cukup, tidak perlu menyusun ulang keseluruhan kontrak.

---

#### Lembar penutup · Pemeriksaan satu menit

##### Sebelum meminta pekerjaan

- [ ] Saya dapat memperlihatkan satu contoh berhasil dan satu contoh gagal.
- [ ] Saya tahu keadaan apa yang harus berubah dan tetap.
- [ ] Keputusan penting, ruang lingkup, dan batas kewenangan jelas.
- [ ] Pelaksana mempunyai konteks, akses dan sarana pemeriksaan yang relevan.

##### Sebelum menerima hasil

- [ ] Saya menilai versi yang benar dan mengetahui perubahan aktualnya.
- [ ] Bukti menguji maksud pengguna, termasuk tindakan ulang, gagal dan batal yang relevan.
- [ ] Kriteria kritis yang belum terbukti terlihat dalam laporan.
- [ ] Saya tahu apa yang harus dilakukan jika hasil gagal setelah dipakai.
- [ ] Keputusan penerimaan menyebut batas penggunaan yang disetujui.

Kembali pada pertanyaan pertama. Seorang siswa menjawab salah, lalu benar. Sekarang guru tidak perlu memilih satu angka yang menghapus separuh cerita. Ia dapat mengatakan, **“Pada percobaan pertama kamu belum menjawab dengan benar. Setelah mencoba lagi, kamu berhasil.”** Layar, data, dan pengujian menyampaikan makna yang sama.

Itulah ukuran keberhasilan metode ini. Keputusan yang penting bagi pengguna tetap utuh sejak percakapan pertama hingga perangkat lunak dipakai.

<!-- READING-END -->
