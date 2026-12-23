# Analisis Slipboxd Wrapped

Wrapped merangkum satu tahun dari diary Letterboxd sebagai rangkaian kartu. Menu `Wrapped` bisa ditempatkan setelah `Charts`. Pengguna memilih tahun, melihat cerita singkat tentang kebiasaan menontonnya, lalu menyimpan satu kartu ringkasan atau kartu favorit untuk Instagram Story.

## Data yang sudah masuk ke Slipboxd

| Sumber | Data yang dipakai sekarang | Implikasi untuk Wrapped |
| --- | --- | --- |
| Upload `diary.csv` | `Name` dan `Watched Date` wajib. `Year`, `Letterboxd URI`, `Rating`, dan `Rewatch` opsional. Tanggal kalender disimpan sebagai `YYYY-MM-DD`. | Sumber utama untuk rekap tahunan. Hasil mencakup sesi bertanggal yang ada di file. Tahun menonton diambil dari `Watched Date`. |
| Username Letterboxd | Satu feed RSS publik. Parser mengambil judul, tahun rilis, tanggal menonton, rating, dan tanda rewatch jika tersedia. Item tanpa tanggal atau judul valid dilewati. GUID berulang dideduplikasi. | Cocok untuk rekap aktivitas terbaru. Panduan dan PNG perlu memuat label **Aktivitas terbaru** serta rentang entri yang tersedia pada tahun terpilih. Tawarkan impor CSV untuk rekap tahunan. |
| TMDB | Pencocokan pakai judul dan tahun rilis. Hasil yang cocok bisa membawa ID TMDB, judul dan tahun rilis hasil cocok, genre, nama dan ID sutradara, serta runtime positif dalam menit. | Sumber genre, sutradara, dan estimasi durasi. Cakupan tiap metrik bisa berbeda. Status `matched` masih bisa memiliki field kosong. |

`WatchEntry` berisi `source`, `filmKey`, `title`, `watchedDate`, `releaseYear?`, `rating?`, dan `rewatch?`. `filmKey` memakai slug Letterboxd jika tersedia, dengan judul dan tahun sebagai cadangan. Satu film bisa punya beberapa sesi, termasuk sesi CSV yang tampak identik. Importer sengaja mempertahankannya karena CSV tidak memberi ID sesi yang stabil. [Model](./src/lib/model.ts) · [Impor CSV](./src/lib/import-export.ts) · [RSS](./src/lib/rss.ts)

UI saat ini menerima file `diary.csv` yang sudah diekstrak. Parser ZIP internal masih tersedia. `Tags`, `Date` pencatatan, isi ulasan, daftar, dan favorit profil Letterboxd tidak masuk ke model. Nama akun hanya ikut hasil impor RSS. `DiaryProvider` menyimpan hasil impor dan cache metadata di memori browser, sehingga navigasi antarhalaman bisa memakai data yang sama dan refresh penuh perlu impor ulang. File dan tanggal diary diproses lokal. Pengayaan TMDB mengirim judul dan tahun rilis lewat API Slipboxd, dengan key pencocokan yang dibentuk dari kedua field itu. [Alur impor](./src/components/slipboxd-app.tsx) · [Provider](./src/lib/diary-provider.tsx) · [API TMDB](./src/app/api/tmdb/route.ts)

## Metrik yang bisa diterapkan

| Metrik | Status di kode | Definisi untuk Wrapped |
| --- | --- | --- |
| **Film unik dan sesi nonton** | Siap di `buildAnnualRecap`. | Tampilkan keduanya. Film unik dihitung dari `filmKey`, sesi dari jumlah entri tahun terpilih. |
| **Total waktu nonton** | Runtime tersedia per film. Agregat tahunan belum ada. | Jumlahkan runtime TMDB sekali per sesi, termasuk rewatch. Tampilkan sebagai **Estimasi waktu nonton**, karena runtime katalog tidak merekam durasi aktual. Contoh label `126 jam · runtime tersedia untuk 74/92 sesi`. |
| **Genre teratas** | Siap di `buildAnnualRecap` dan `buildCharts`, dengan satuan berbeda. | Pakai versi Annual Recap, yaitu **jumlah film unik per genre**. Satu film bisa masuk beberapa genre. Kalau memakai persentase, pembaginya film unik yang punya genre dan hasil antar-genre bisa berjumlah lebih dari 100%. Batang dengan angka film lebih mudah dibaca. |
| **Sutradara paling sering ditonton** | Siap di `buildCharts` untuk tahun tertentu. | Pakai **jumlah sesi**. Rewatch menambah hitungan. Satu sesi bisa masuk ke beberapa sutradara jika film punya beberapa kredit `Director`. Tulis satuan `sesi` di kartu. |
| **Bulan tersibuk dan aktivitas bulanan** | Bulan tersibuk siap di Annual Recap. Jumlah per bulan siap di Charts. | Hitung berdasarkan sesi. Pakai 12 batang kecil dan sorot bulan teratas. Jika jumlahnya seri, pilih bulan pertama secara konsisten atau tampilkan seri jika ruang cukup. |
| **Film dengan rating tertinggi** | Rating tiap sesi tersedia. Daftar tahunan perlu agregasi. | Maksimal tiga judul unik di kartu, diurutkan dari rating tertinggi yang pernah diberi dalam tahun itu, lalu tanggal sesi berating tersebut yang paling baru dan judul sebagai pengurut akhir. Cantumkan rating. |
| **Film paling sering ditonton ulang** | `filmKey` dan `rewatch` tersedia. Agregat belum ada. | Hitung sesi bertanda `rewatch === true` per film. Flag kosong berarti status tak diketahui. Beberapa sesi dengan judul yang sama bisa dipakai untuk metrik terpisah **Film paling sering dicatat**, tanpa klaim bahwa semua sesi itu ditandai rewatch. |
| **Rata-rata rating dan film 5 bintang** | Rata-rata dan distribusi per sesi tersedia. Jumlah film unik 5 bintang perlu agregasi. | Rata-rata hanya dari sesi yang diberi rating. Untuk label `film 5 bintang`, hitung `filmKey` berbeda dengan minimal satu rating 5 dalam tahun terpilih. |
| **Dekade rilis teratas** | Charts sudah mengelompokkan `releaseYear` dari diary per sesi. | Data pengganti yang independen dari TMDB. Tahun rilis kosong dilewati. Label bisa berbunyi `Dekade rilis yang paling sering kamu tonton`. |
| **Momen tambahan** | Bisa diturunkan dari tanggal, judul, dan tahun rilis. | Hari tersibuk, rentetan hari menonton, film pertama/terakhir yang tercatat, atau film dengan tahun rilis paling tua. Urutan sesi dalam tanggal yang sama tidak diketahui. Pilih satu yang paling relevan sebagai pengganti kartu kosong. |

Untuk genre, sutradara, dan durasi, hitung cakupan berdasarkan field yang benar-benar tersedia pada tahun itu. Cantumkan pembagi yang konsisten dengan metrik. Genre memakai film unik, sutradara dan durasi memakai sesi. Jika metadata minim, sebutkan sumber dan cakupannya atau ganti kartu dengan aktivitas dan rating. Hilangkan ranking yang seluruh isinya seri dan kurang informatif. Rating kosong tetap kosong. Runtime kosong jangan diperlakukan sebagai nol. Untuk tahun kalender yang masih berjalan, gunakan label **Sejauh ini** pada ringkasan dan PNG. [Annual Recap](./src/lib/diary-insights.ts) · [Charts](./src/lib/charts.ts) · [Pengayaan TMDB](./src/lib/tmdb-server.ts)

### Data yang perlu ditambah untuk ide berikutnya

- **Poster, still, dan foto sutradara.** Respons internal belum meneruskan `poster_path`, `backdrop_path`, atau `profile_path`. Kartu versi pertama bisa memakai tipografi dan grafis lokal. Untuk versi bergambar, tambahkan field yang benar-benar dipakai, uji penyematan gambar ke PNG, dan pertahankan tampilan pengganti saat aset gagal dimuat. [Model TMDB](./src/lib/tmdb.ts) · [Pengayaan TMDB](./src/lib/tmdb-server.ts)
- **Aktor teratas, bahasa asli, dan negara produksi.** Respons internal belum menyediakan field tersebut. Negara produksi bisa jadi statistik tentang asal film. Lokasi pengguna tidak masuk ke data.
- **Jam nonton, platform, dan durasi aktual.** Diary yang dibaca sekarang hanya menyimpan tanggal kalender per sesi serta atribut film. Data soal jam atau menit yang benar-benar ditonton belum tersedia.
- **Persentil `Top 1% pengguna`.** Slipboxd tidak memiliki populasi pembanding. Perbandingan dengan tahun sebelumnya dari CSV yang sama memungkinkan jika kedua tahun punya cakupan yang layak.

## Urutan kartu yang direkomendasikan

| Kartu | Fokus isi | Arah komposisi |
| --- | --- | --- |
| 1. Tahunmu di film | Tahun, jumlah film unik, jumlah sesi. | Angka film unik besar seperti judul pembuka. Sesi jadi angka pendamping. |
| 2. Waktu di depan layar | Estimasi jam dan menit, beserta cakupan runtime. | Angka besar di tengah bidang gelap. Cahaya proyektor membingkai angka. Saat runtime minim, prioritaskan bulan tersibuk. |
| 3. Genre teratas | Genre nomor satu, diikuti sampai tiga genre dengan jumlah film. | Genre utama menjadi judul. Setiap genre mendapat garis warna dan angka yang tetap terbaca di layar HP. |
| 4. Sutradara teratas | Nama, jumlah sesi, dan cakupan kredit. | Susun seperti kredit pembuka atau kartu koleksi. Gunakan layout tipografis dengan ruang untuk nama panjang. Saat data kredit minim, pakai dekade rilis. |
| 5. Film yang menonjol | Pilihan otomatis dari rating tertinggi atau satu judul dengan rewatch terbanyak. | Maksimal tiga judul di kartu ini agar judul panjang tetap terbaca. Jika rating dan rewatch kosong, tampilkan film pembuka dan penutup tahun ketika tanggalnya jelas. |
| 6. Ringkasan untuk dibagikan | Tahun, film unik, sesi, dan maksimal tiga temuan terbaik yang tersedia. | Satu tiket bioskop vertikal dengan nama Slipboxd. Pengguna langsung dapat mengunduh kartu ini. |

Untuk diary kecil, tampilkan pembuka, satu momen yang punya data, dan penutup. Tahun default mengambil tahun terbaru yang ada di diary. Dengan data sudah terimpor, Wrapped langsung masuk ke pilihan tahun. Saat kosong, tautkan ke alur impor yang sudah ada di `Create Receipt` dan beri jalan kembali ke Wrapped. `DiaryProvider` sudah berada di root layout. Navigasi dan judul halaman mengikuti pola `site-chrome` serta kamus ID/EN. [Root layout](./src/app/layout.tsx) · [Navigasi](./src/components/site-chrome.tsx)

## Brief visual untuk tahap template

- **Konsep tiket bioskop.** Pakai bidang gelap, kertas krem, biru Slipboxd `#2047c7`, dan aksen kuning hangat. Archivo tebal untuk angka dan nama. Merchant Copy untuk detail kecil seperti tahun, sumber, atau cakupan.
- **Dari Spotify**, ambil hierarki angka besar, tekstur cahaya, dan pengungkapan bertahap. Bentuk cahaya bisa mengikuti komposisi proyektor agar tiap kartu masih satu keluarga. [Spotify Wrapped 2026](https://theinspiration.com/2026/12/spotify-wrapped-2026-visual-design/)
- **Dari referensi YouTube**, ambil bentuk tiket, tepi perforasi, dan kartu berlapis pada ringkasan. Batasi efek itu pada bagian yang membantu susunan isi. Kartu statistik punya satu fokus utama dan kontras teks yang tetap jelas di atas tekstur.
- **Preview vertikal.** Tombol sebelumnya/berikutnya dan penghitung posisi mendampingi gestur geser. Kontrol dan petunjuk interaksi berada di luar karya yang diekspor. Jika ada animasi di tahap implementasi, sediakan tampilan tenang untuk preferensi reduced motion.

## Ekspor untuk Instagram

- Mulai dari **PNG 1080 × 1920 (9:16)** per kartu, termasuk ringkasan. Buat frame desain dengan ruang di atas dan bawah untuk antarmuka Story. Versi feed 1080 × 1350 (4:5) bisa memakai tata letak tersendiri pada tahap berikutnya.
- Ekspor dari karya yang sama dengan preview. Receipt dan Annual Recap sudah merender SVG, menyematkan aset, lalu merasterisasi ke canvas dan PNG. Artwork Annual Recap sekarang berukuran 440 × 690, jadi Wrapped perlu artwork 9:16 dan ukuran keluaran yang sesuai. Ekspor saat ini dikaitkan dengan font Merchant Copy dan aset receipt. Untuk Wrapped, gunakan kembali langkah rasterisasi dan unduh, dengan font serta aset kartu Wrapped yang ikut disematkan. [Artwork Annual Recap](./src/components/annual-recap-card.tsx) · [Ekspor PNG](./src/lib/download.ts)
- `Unduh PNG` selalu tersedia ketika kartu siap. `Bagikan` memakai menu berbagi perangkat jika browser mendukung file PNG. Pengguna tetap bisa memilih file dari galeri untuk diunggah ke Instagram. Nama akun opsional pada kartu, dan label cakupan RSS atau TMDB ikut diekspor jika relevan. [Alur berbagi sekarang](./src/components/slipboxd-app.tsx)
- Saat implementasi, uji dimensi dan hasil PNG, judul/nama panjang, teks ID/EN, serta hasil di Android dan Safari/iPhone. Coba diary kecil, banyak rewatch, tahun belum selesai, feed parsial, dan metadata yang sebagian kosong.

## Bukti dari kode dan fixture

`npm test` lulus 35 tes. Pemeriksaan tambahan dengan `tests/fixtures/diary.csv` menghasilkan 5 sesi, 4 film unik, 4 sesi berating, dan 2 baris yang dilewati. September tercatat sebagai bulan tersibuk dengan 3 sesi. Saat satu film dengan dua sesi diberi metadata uji, genre tampil sebagai 1 film di Annual Recap dan 2 sesi di Charts. Sutradara tampil sebagai 2 sesi di Charts. Pemeriksaan ini memakai fixture fiktif dan metadata TMDB buatan. [Fixture diary](./tests/fixtures/diary.csv) · [Tes Annual Recap](./tests/diary-insights.test.ts) · [Tes Charts](./tests/charts.test.ts)
