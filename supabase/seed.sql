-- seed.sql
-- Data awal Hari Pertama: Industri, Perusahaan Fiktif, Jalur Kasir (PT Kopi Pagi),
-- jalur coming soon, 3 level, 9 tugas + rubrik, dan 2 paket harga.
-- Menggunakan UUID deterministik agar aman dijalankan berulang (idempotent).

-- 1. Industries
INSERT INTO public.industries (id, slug, nama, urutan) VALUES
  ('11111111-1111-1111-1111-111111111101', 'fnb', 'F&B', 1),
  ('11111111-1111-1111-1111-111111111102', 'keuangan', 'Keuangan', 2),
  ('11111111-1111-1111-1111-111111111103', 'teknologi', 'Teknologi', 3)
ON CONFLICT (slug) DO UPDATE SET
  nama = EXCLUDED.nama,
  urutan = EXCLUDED.urutan;

-- 2. Companies (fiktif)
INSERT INTO public.companies (id, industry_id, nama, profil, is_fictional) VALUES
  (
    '22222222-2222-2222-2222-222222222201',
    '11111111-1111-1111-1111-111111111101',
    'PT Kopi Pagi',
    'Kedai kopi harian dengan layanan cepat untuk pekerja dan mahasiswa.',
    true
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111102',
    'PT Nusa Niaga',
    'Perusahaan distribusi ritel skala menengah dengan pembukuan harian.',
    true
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111103',
    'PT Karya Digital',
    'Perusahaan produk digital yang mengelola analitik pengguna dan pipeline data.',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  nama = EXCLUDED.nama,
  profil = EXCLUDED.profil,
  is_fictional = EXCLUDED.is_fictional;

-- 3. Tracks
INSERT INTO public.tracks (id, company_id, slug, divisi, persona_atasan, status) VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222201',
    'kasir-kopi-pagi',
    'Kasir',
    'Pak Budi (Supervisor Outlet). Tegas soal ketelitian uang dan SOP, tapi ramah, membimbing dengan pertanyaan balik, dan menghargai kejujuran.',
    'published'
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '22222222-2222-2222-2222-222222222201',
    'barista-kopi-pagi',
    'Barista',
    'Mbak Rina (Head Barista).',
    'coming_soon'
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '22222222-2222-2222-2222-222222222202',
    'accounting-nusa-niaga',
    'Accounting Staff',
    'Bu Sari (Finance Manager).',
    'coming_soon'
  ),
  (
    '33333333-3333-3333-3333-333333333304',
    '22222222-2222-2222-2222-222222222203',
    'data-analyst-karya-digital',
    'Data Analyst',
    'Mas Dimas (Lead Analyst).',
    'coming_soon'
  ),
  (
    '33333333-3333-3333-3333-333333333305',
    '22222222-2222-2222-2222-222222222203',
    'data-engineer-karya-digital',
    'Data Engineer',
    'Mas Dimas (Lead Data).',
    'coming_soon'
  )
ON CONFLICT (slug) DO UPDATE SET
  divisi = EXCLUDED.divisi,
  persona_atasan = EXCLUDED.persona_atasan,
  status = EXCLUDED.status;

-- 4. Levels untuk Kasir (PT Kopi Pagi)
INSERT INTO public.levels (id, track_id, urutan, nama, is_free) VALUES
  ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 1, 'Pemula', true),
  ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', 2, 'Menengah', false),
  ('44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333301', 3, 'Advanced', false)
ON CONFLICT (track_id, urutan) DO UPDATE SET
  nama = EXCLUDED.nama,
  is_free = EXCLUDED.is_free;

-- 5. Tasks (9 tugas: 3 Pemula, 3 Menengah, 3 Advanced)
INSERT INTO public.tasks (id, level_id, urutan, judul, modul_json, brief_md, data_json, tipe_jawaban, versi) VALUES
  -- Pemula 1
  (
    '55555555-5555-5555-5555-555555555501',
    '44444444-4444-4444-4444-444444444401',
    1,
    'Hitung modal awal laci',
    '{
      "ringkasan": "Sebelum toko buka, kasir wajib menghitung uang modal awal di laci kasir dan mencocokkannya dengan standar outlet.",
      "sop": [
        "Hitung uang per pecahan dari yang terbesar ke terkecil.",
        "Catat jumlah lembar/keping dan subtotal tiap pecahan.",
        "Bandingkan total dengan standar modal awal Rp500.000 dan laporkan jika ada selisih sebelum shift dimulai."
      ],
      "contoh": "10 lembar Rp20.000 = Rp200.000; 20 lembar Rp10.000 = Rp200.000; 20 lembar Rp5.000 = Rp100.000. Total Rp500.000 (sesuai standar).",
      "tips_budi": "Jangan langsung percaya catatan shift sebelumnya. Selalu hitung fisik di depan kamera kasir sebelum menerima pelanggan pertama.",
      "kuis": {
        "pertanyaan": "Apa yang harus dilakukan jika modal awal di laci kurang Rp10.000 dari standar sebelum toko buka?",
        "opsi": [
          "Langsung tombok pakai uang pribadi tanpa bilang siapa-siapa",
          "Catat selisihnya dan laporkan ke supervisor sebelum transaksi dimulai",
          "Biarkan saja dan hitung nanti saat tutup shift"
        ],
        "jawaban_benar": 1
      }
    }'::jsonb,
    'Selamat pagi! Ini shift pertamamu di PT Kopi Pagi. Sebelum pintu dibuka, hitung uang modal awal di laci kasir berdasarkan rincian pecahan berikut, lalu tuliskan totalnya, status kecocokan dengan standar Rp500.000, dan langkah pencatatannya.',
    '{
      "standar_modal_idr": 500000,
      "pecahan": [
        {"nominal": 50000, "jumlah": 4},
        {"nominal": 20000, "jumlah": 8},
        {"nominal": 10000, "jumlah": 10},
        {"nominal": 5000, "jumlah": 6},
        {"nominal": 2000, "jumlah": 5}
      ]
    }'::jsonb,
    'number_and_text',
    1
  ),
  -- Pemula 2
  (
    '55555555-5555-5555-5555-555555555502',
    '44444444-4444-4444-4444-444444444401',
    2,
    'Layani pesanan dan hitung kembalian',
    '{
      "ringkasan": "Melayani pesanan dengan ramah, mengulang pesanan (repeat order), menghitung total serta kembalian dengan akurat.",
      "sop": [
        "Sapa pelanggan dan catat pesanan beserta varian (panas/dingin, ukuran).",
        "Ulangi pesanan dan sebutkan total harga sebelum menerima pembayaran.",
        "Sebutkan nominal uang yang diterima, hitung kembalian, lalu serahkan struk dan kembalian dengan dua tangan."
      ],
      "contoh": "Total Rp46.000, bayar Rp100.000 -> konfirmasi uang Rp100.000, kembalian Rp54.000.",
      "tips_budi": "Taruh uang pembayaran di atas laci dulu sebelum ambil kembalian, supaya tidak lupa nominal yang diberikan pelanggan.",
      "kuis": {
        "pertanyaan": "Kenapa kasir perlu mengulang pesanan pelanggan sebelum memproses pembayaran?",
        "opsi": [
          "Agar antrean terlihat lebih ramai",
          "Untuk memastikan varian dan jumlah pesanan sesuai sebelum dibuat barista",
          "Karena diwajibkan hanya untuk pesanan di atas Rp100.000"
        ],
        "jawaban_benar": 1
      }
    }'::jsonb,
    'Seorang pelanggan memesan 2 Es Kopi Susu Pagi (@Rp22.000) dan 1 Croissant Butter (Rp25.000), dengan promo diskon paket pagi Rp5.000. Pelanggan membayar tunai Rp100.000. Hitung total belanja, kembalian, dan tuliskan skrip konfirmasi serta pelayananmu.',
    '{
      "items": [
        {"nama": "Es Kopi Susu Pagi", "qty": 2, "harga": 22000},
        {"nama": "Croissant Butter", "qty": 1, "harga": 25000}
      ],
      "diskon_idr": 5000,
      "bayar_tunai_idr": 100000
    }'::jsonb,
    'number_and_text',
    1
  ),
  -- Pemula 3
  (
    '55555555-5555-5555-5555-555555555503',
    '44444444-4444-4444-4444-444444444401',
    3,
    'Tutup shift sederhana',
    '{
      "ringkasan": "Di akhir shift, kasir menghitung uang fisik laci, memisahkan modal awal, dan mencocokkan setoran tunai dengan laporan POS.",
      "sop": [
        "Cetak ringkasan penjualan shift dari sistem POS (tunai vs non-tunai).",
        "Hitung seluruh uang fisik di laci, sisihkan modal awal Rp500.000 untuk shift berikutnya.",
        "Bandingkan sisa uang fisik (setoran tunai) dengan total penjualan tunai di POS."
      ],
      "contoh": "Total uang fisik Rp1.850.000 - modal Rp500.000 = Rp1.350.000. Jika penjualan tunai POS Rp1.350.000, status: Klop.",
      "tips_budi": "Jangan campur struk QRIS/EDC dengan uang tunai saat menjumlahkan. Cek kolom tunai saja di POS.",
      "kuis": {
        "pertanyaan": "Jika total uang fisik di laci Rp1.500.000 termasuk modal awal Rp500.000, berapa setoran tunai hasil penjualan?",
        "opsi": [
          "Rp1.500.000",
          "Rp1.000.000",
          "Rp500.000"
        ],
        "jawaban_benar": 1
      }
    }'::jsonb,
    'Shift pagi selesai. Laporan POS mencatat penjualan tunai Rp1.240.000 dan QRIS Rp680.000. Modal awal laci adalah Rp500.000. Setelah dihitung, total uang fisik di laci berjumlah Rp1.740.000. Buat laporan tutup shift singkat: hitung setoran tunai, bandingkan dengan POS, dan nyatakan status kas.',
    '{
      "modal_awal_idr": 500000,
      "pos_tunai_idr": 1240000,
      "pos_qris_idr": 680000,
      "uang_fisik_total_idr": 1740000
    }'::jsonb,
    'number_and_text',
    1
  ),
  -- Menengah 1
  (
    '55555555-5555-5555-5555-555555555504',
    '44444444-4444-4444-4444-444444444402',
    1,
    'Tangani pesanan salah',
    '{
      "ringkasan": "Menangani komplain pelanggan ketika minuman yang diterima tidak sesuai pesanan dengan empati dan sesuai SOP.",
      "sop": [
        "Dengarkan pelanggan tanpa menyela dan segera minta maaf dengan tulus.",
        "Cek struk pesanan untuk memastikan detail varian yang dipesan.",
        "Koordinasikan pembuatan ulang prioritas ke barista dan berikan estimasi waktu tunggu yang jelas."
      ],
      "contoh": "Mohon maaf atas kekeliruannya, Kak. Saya cek struknya memang less sugar. Saya langsung buatkan ulang yang baru sekitar 3 menit ya.",
      "tips_budi": "Jangan berdebat soal siapa yang salah di depan pelanggan. Fokus selesaikan minumannya dulu, evaluasi internal nanti.",
      "kuis": {
        "pertanyaan": "Langkah pertama saat pelanggan komplain pesanan salah?",
        "opsi": [
          "Meminta maaf dan memeriksa struk pesanan dengan tenang",
          "Menyalahkan barista di depan pelanggan",
          "Meminta pelanggan membayar lagi untuk minuman baru"
        ],
        "jawaban_benar": 0
      }
    }'::jsonb,
    'Pelanggan datang ke meja kasir dengan nada kesal karena Es Matcha Latte yang ia terima terasa terlalu manis, padahal di struk tertulis "Less Sugar". Antrean di belakangnya ada 3 orang. Jelaskan respons verbalmu ke pelanggan dan langkah koordinasi dengan tim.',
    '{"skenario": "komplain_pesanan_salah", "antrean": 3}'::jsonb,
    'text',
    1
  ),
  -- Menengah 2
  (
    '55555555-5555-5555-5555-555555555505',
    '44444444-4444-4444-4444-444444444402',
    2,
    'Cari penyebab selisih kas',
    '{
      "ringkasan": "Menelusuri selisih antara uang fisik dan catatan POS secara sistematis dan jujur.",
      "sop": [
        "Hitung ulang uang fisik per pecahan untuk memastikan tidak ada salah hitung.",
        "Cek transaksi tunai terakhir, transaksi void/refund, dan bukti QRIS yang mungkin salah input menjadi tunai.",
        "Laporkan hasil penelusuran apa adanya ke supervisor beserta kemungkinan penyebabnya."
      ],
      "contoh": "Selisih kurang Rp35.000 ditemukan karena 1 transaksi QRIS sebesar Rp35.000 tercatat sebagai tunai di POS.",
      "tips_budi": "Selisih kas itu bisa terjadi, yang fatal adalah menyembunyikannya. Telusuri riwayat struk satu per satu.",
      "kuis": {
        "pertanyaan": "Apa penyebab paling sering saat kas tunai kurang tapi total omzet sebenarnya cocok?",
        "opsi": [
          "Pembayaran QRIS/EDC tidak sengaja diinput sebagai tunai di POS",
          "Harga menu di papan berubah",
          "Mesin kopi sedang dibersihkan"
        ],
        "jawaban_benar": 0
      }
    }'::jsonb,
    'Saat tutup shift, uang setoran tunai fisik tercatat Rp920.000, sedangkan POS mencatat penjualan tunai Rp970.000 (selisih kurang Rp50.000). Dari pengecekan mutasi QRIS masuk, ada 1 pembayaran Rp50.000 jam 14:12 yang di POS ternyata tercetak sebagai Tunai. Jelaskan langkah penelusuranmu, nilai selisih sebenarnya, dan laporanmu ke Pak Budi.',
    '{"setoran_fisik_idr": 920000, "pos_tunai_idr": 970000, "qris_salah_input_idr": 50000}'::jsonb,
    'number_and_text',
    1
  ),
  -- Menengah 3
  (
    '55555555-5555-5555-5555-555555555506',
    '44444444-4444-4444-4444-444444444402',
    3,
    'Proses pembatalan transaksi',
    '{
      "ringkasan": "Menjalankan prosedur void/refund transaksi sesuai otorisasi supervisor agar pembukuan tetap bersih.",
      "sop": [
        "Verifikasi alasan pembatalan dan cek apakah pesanan sudah dibuat atau belum.",
        "Minta otorisasi/PIN supervisor untuk melakukan void di sistem POS.",
        "Cetak struk void, catat alasan di log kasir, dan kembalikan dana sesuai metode bayar awal."
      ],
      "contoh": "Void transaksi #1042 sebesar Rp28.000 karena stok oat milk habis, sudah diotorisasi Pak Budi, dana dikembalikan tunai.",
      "tips_budi": "Kasir tidak boleh melakukan void diam-diam. Setiap pembatalan wajib ada struk void dan alasan tertulis.",
      "kuis": {
        "pertanyaan": "Mengapa pembatalan transaksi di POS memerlukan otorisasi supervisor?",
        "opsi": [
          "Untuk mencegah penyalahgunaan dan menjaga akurasi laporan keuangan",
          "Supaya pelanggan menunggu lebih lama",
          "Karena kasir tidak boleh menyentuh layar POS"
        ],
        "jawaban_benar": 0
      }
    }'::jsonb,
    'Seorang pelanggan memesan 1 Oat Latte (Rp32.000) dan sudah membayar tunai. Dua menit kemudian barista mengabari bahwa susu oat ternyata baru saja habis, dan pelanggan memilih membatalkan pesanan (refund). Jelaskan langkah prosedur pembatalan transaksi yang benar dari awal sampai selesai.',
    '{"nominal_idr": 32000, "metode": "tunai"}'::jsonb,
    'text',
    1
  ),
  -- Advanced 1
  (
    '55555555-5555-5555-5555-555555555507',
    '44444444-4444-4444-4444-444444444403',
    1,
    'Hadapi antrean saat mesin pembayaran mati',
    '{
      "ringkasan": "Menjaga ketenangan antrean, mengatur prioritas, dan memberi alternatif pembayaran saat jaringan/EDC bermasalah.",
      "sop": [
        "Informasikan kendala jaringan EDC/QRIS secara proaktif ke seluruh antrean agar pelanggan bisa menyiapkan tunai atau transfer alternatif.",
        "Catat pesanan manual sementara jika POS ikut terganggu, tetap keluarkan nota sementara.",
        "Segera eskalasi ke supervisor dan input ulang transaksi manual setelah sistem pulih."
      ],
      "contoh": "Mohon perhatian Kak, mesin EDC sedang gangguan jaringan. Saat ini kami hanya bisa melayani tunai atau QRIS statis kasir.",
      "tips_budi": "Kunci saat jam sibuk adalah komunikasi cepat ke antrean sebelum mereka berdiri lama di depan kasir.",
      "kuis": {
        "pertanyaan": "Apa tindakan paling efektif saat mesin EDC mati di tengah antrean panjang?",
        "opsi": [
          "Diam saja sampai pelanggan sampai di depan kasir",
          "Mengumumkan kendala ke antrean lebih awal dan menawarkan metode bayar alternatif",
          "Menutup toko langsung tanpa izin supervisor"
        ],
        "jawaban_benar": 1
      }
    }'::jsonb,
    'Jam 08.15 pagi (jam sibuk), ada 7 pelanggan mengantre. Tiba-tiba koneksi Wi-Fi outlet mati sehingga mesin EDC kartu tidak bisa dipakai, sementara QRIS statis (stiker) dan tunai masih bisa. Jelaskan prioritas tindakanmu, cara berkomunikasi ke antrean, dan cara pencatatan agar kas tetap aman.',
    '{"antrean": 7, "kendala": "edc_offline"}'::jsonb,
    'text',
    1
  ),
  -- Advanced 2
  (
    '55555555-5555-5555-5555-555555555508',
    '44444444-4444-4444-4444-444444444403',
    2,
    'Latih kasir baru',
    '{
      "ringkasan": "Memberikan instruksi kerja yang runtut, jelas, dan mudah dipraktikkan oleh rekan kasir baru di hari pertamanya.",
      "sop": [
        "Mulai dari gambaran alur shift: buka laci, layani transaksi, tutup shift.",
        "Berikan contoh konkret kesalahan umum dan cara mencegahnya.",
        "Lakukan cek pemahaman singkat dan dampingi 3 transaksi pertama."
      ],
      "contoh": "Langkah pertama: hitung modal Rp500.000 dulu sebelum buka. Nanti saat terima uang tunai, taruh di atas laci sampai kembalian selesai.",
      "tips_budi": "Jangan jejali anak baru dengan semua aturan sekaligus. Beri urutan yang jelas dan alasan di balik tiap aturan.",
      "kuis": {
        "pertanyaan": "Cara terbaik melatih kasir baru pada 1 jam pertamanya?",
        "opsi": [
          "Menyerahkan buku SOP tebal dan menyuruhnya baca sendiri seharian",
          "Menjelaskan alur utama secara runtut, memberi contoh, lalu mendampingi transaksi awal",
          "Langsung meninggalkannya sendirian di jam sibuk"
        ],
        "jawaban_benar": 1
      }
    }'::jsonb,
    'Pak Budi memintamu membimbing Dito, kasir baru yang baru masuk hari ini. Susun panduan briefing singkat (step-by-step) untuk Dito mencakup: persiapan buka kasir, cara melayani 1 transaksi agar tidak salah kembalian, dan aturan saat ada komplain/void.',
    '{"trainee": "Dito"}'::jsonb,
    'text',
    1
  ),
  -- Advanced 3
  (
    '55555555-5555-5555-5555-555555555509',
    '44444444-4444-4444-4444-444444444403',
    3,
    'Laporan mingguan ke supervisor',
    '{
      "ringkasan": "Merangkum performa kasir selama satu minggu, menganalisis pola kendala, dan memberi rekomendasi perbaikan yang konkret.",
      "sop": [
        "Sajikan ringkasan angka mingguan (total transaksi, rata-rata harian, tingkat selisih kas).",
        "Identifikasi 1-2 masalah berulang beserta akar penyebabnya.",
        "Ajukan rekomendasi tindakan yang realistis untuk minggu depan."
      ],
      "contoh": "Minggu ini ada 2 kali selisih input QRIS ke tunai saat jam sibuk; rekomendasi: pisahkan tombol QRIS di halaman utama POS.",
      "tips_budi": "Laporan yang bagus bukan cuma daftar masalah, tapi juga usulan solusi yang bisa langsung kita eksekusi.",
      "kuis": {
        "pertanyaan": "Elemen wajib dalam laporan mingguan kasir ke supervisor?",
        "opsi": [
          "Ringkasan performa kas, analisis kendala berulang, dan rekomendasi perbaikan",
          "Hanya keluhan pribadi tanpa data",
          "Daftar semua nama pelanggan satu per satu"
        ],
        "jawaban_benar": 0
      }
    }'::jsonb,
    'Selama seminggu terakhir di PT Kopi Pagi: total transaksi 840 cup (65% non-tunai, 35% tunai). Terjadi 2 kali selisih kas akibat salah pencet metode bayar saat jam sibuk pagi, dan 3 kali antrean melambat karena stok uang receh Rp2.000/Rp5.000 habis di hari Kamis-Jumat. Buat laporan mingguan singkat dan rekomendasi konkret untuk Pak Budi.',
    '{"total_transaksi": 840, "selisih_kas_kejadian": 2, "kendala_receh": "Kamis-Jumat"}'::jsonb,
    'text',
    1
  )
ON CONFLICT (level_id, urutan) DO UPDATE SET
  judul = EXCLUDED.judul,
  modul_json = EXCLUDED.modul_json,
  brief_md = EXCLUDED.brief_md,
  data_json = EXCLUDED.data_json,
  tipe_jawaban = EXCLUDED.tipe_jawaban,
  versi = EXCLUDED.versi;

-- 6. Task Rubrics (tertutup dari browser, hanya diakses server)
INSERT INTO public.task_rubrics (task_id, kriteria_json, contoh_jawaban, nilai_lulus, kunci_json) VALUES
  (
    '55555555-5555-5555-5555-555555555501',
    '[
      {"id": "ketepatan_hitung", "nama": "Ketepatan perhitungan pecahan & total", "bobot": 50},
      {"id": "status_kecocokan", "nama": "Menyatakan status cocok/tidak dengan standar Rp500.000", "bobot": 25},
      {"id": "pencatatan_sop", "nama": "Menjelaskan pencatatan per pecahan dan pelaporan sebelum buka", "bobot": 25}
    ]'::jsonb,
    'Rincian: 4x50rb = Rp200.000; 8x20rb = Rp160.000; 10x10rb = Rp100.000; 6x5rb = Rp30.000; 5x2rb = Rp10.000. Total = Rp500.000. Status: sesuai standar modal awal Rp500.000. Dicatat di buku/log buka shift sebelum melayani pelanggan pertama.',
    70,
    '{"total_idr": 500000, "selisih_idr": 0}'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555502',
    '[
      {"id": "ketepatan_hitung", "nama": "Ketepatan total belanja dan kembalian", "bobot": 50},
      {"id": "konfirmasi_pesanan", "nama": "Mengulang pesanan dan menyebut nominal uang diterima", "bobot": 25},
      {"id": "sikap_pelayanan", "nama": "Bahasa ramah, sopan, dan penyerahan struk + kembalian", "bobot": 25}
    ]'::jsonb,
    '2 Es Kopi Susu Pagi (Rp44.000) + 1 Croissant (Rp25.000) = Rp69.000, dikurangi promo Rp5.000 menjadi Total Rp64.000. Pelanggan bayar Rp100.000, kembalian Rp36.000. Skrip: "Saya ulangi pesanannya ya Kak: 2 Es Kopi Susu Pagi dan 1 Croissant Butter, total Rp64.000. Uangnya Rp100.000, ini kembaliannya Rp36.000 beserta struknya. Terima kasih!"',
    70,
    '{"total_idr": 64000, "kembalian_idr": 36000}'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555503',
    '[
      {"id": "ketepatan_hitung", "nama": "Memisahkan modal awal dan menghitung setoran tunai", "bobot": 50},
      {"id": "rekonsiliasi_pos", "nama": "Mencocokkan setoran tunai dengan penjualan tunai POS (tidak mencampur QRIS)", "bobot": 30},
      {"id": "status_kas", "nama": "Menyatakan status kas klop/sesuai", "bobot": 20}
    ]'::jsonb,
    'Total uang fisik Rp1.740.000 dikurangi modal awal Rp500.000 = setoran tunai Rp1.240.000. Penjualan tunai di POS juga Rp1.240.000 (QRIS Rp680.000 terpisah). Status kas: Klop / sesuai.',
    70,
    '{"setoran_tunai_idr": 1240000, "selisih_idr": 0}'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555504',
    '[
      {"id": "empati_permintaan_maaf", "nama": "Meminta maaf tulus tanpa menyalahkan pelanggan/tim di depan umum", "bobot": 40},
      {"id": "verifikasi_solusi", "nama": "Mengecek struk dan menawarkan pembuatan ulang prioritas", "bobot": 35},
      {"id": "manajemen_antrean", "nama": "Komunikasi singkat agar antrean di belakang tetap tertangani", "bobot": 25}
    ]'::jsonb,
    'Meminta maaf dengan ramah, mengecek struk untuk memastikan "Less Sugar", menginfokan ke pelanggan bahwa minuman langsung dibuatkan ulang prioritas (~3 menit), berkoordinasi singkat dengan barista, sambil tetap melayani antrean berikutnya.',
    70,
    NULL
  ),
  (
    '55555555-5555-5555-5555-555555555505',
    '[
      {"id": "langkah_penelusuran", "nama": "Urutan penelusuran dari hitung ulang hingga cek mutasi/struk", "bobot": 40},
      {"id": "identifikasi_selisih", "nama": "Menyimpulkan selisih riil Rp0 karena salah input metode bayar Rp50.000", "bobot": 35},
      {"id": "kejujuran_pelaporan", "nama": "Melapor jujur dan jelas ke supervisor untuk koreksi pembukuan", "bobot": 25}
    ]'::jsonb,
    'Hitung ulang fisik tetap Rp920.000. Setelah cek struk dan mutasi QRIS, ada transaksi Rp50.000 jam 14:12 yang salah input sebagai tunai. Jadi tidak ada uang hilang (selisih riil Rp0), hanya kesalahan input metode bayar di POS. Lapor ke Pak Budi untuk catatan koreksi tutup shift.',
    70,
    '{"selisih_awal_idr": -50000, "selisih_riil_idr": 0}'::jsonb
  ),
  (
    '55555555-5555-5555-5555-555555555506',
    '[
      {"id": "komunikasi_pelanggan", "nama": "Menyampaikan maaf dan alasan stok habis dengan sopan", "bobot": 30},
      {"id": "otorisasi_supervisor", "nama": "Meminta otorisasi/PIN supervisor sebelum void di POS", "bobot": 40},
      {"id": "dokumentasi_refund", "nama": "Mencetak struk void, mencatat alasan, dan mengembalikan Rp32.000 tunai", "bobot": 30}
    ]'::jsonb,
    'Minta maaf ke pelanggan karena oat milk habis dan konfirmasi pembatalan. Minta otorisasi/PIN Pak Budi untuk void di POS, cetak struk void dan tulis alasannya di log, lalu kembalikan uang tunai Rp32.000 disertai struk pembatalan.',
    70,
    NULL
  ),
  (
    '55555555-5555-5555-5555-555555555507',
    '[
      {"id": "komunikasi_proaktif", "nama": "Mengumumkan kendala EDC lebih awal ke antrean", "bobot": 35},
      {"id": "solusi_alternatif", "nama": "Mengarahkan ke tunai atau QRIS statis", "bobot": 35},
      {"id": "kontrol_pencatatan", "nama": "Menjaga pencatatan/eskalasi ke supervisor agar kas tetap akurat", "bobot": 30}
    ]'::jsonb,
    'Segera umumkan ke antrean bahwa mesin EDC kartu sedang gangguan jaringan dan pembayaran tersedia via tunai atau QRIS statis. Lapor ke Pak Budi untuk cek Wi-Fi, tetap input transaksi di POS sesuai metode bayar (QRIS/tunai), dan cek ulang bukti QRIS masuk.',
    70,
    NULL
  ),
  (
    '55555555-5555-5555-5555-555555555508',
    '[
      {"id": "struktur_jelas", "nama": "Urutan instruksi runtut (buka, transaksi, komplain/void)", "bobot": 40},
      {"id": "tips_praktis", "nama": "Menyertakan kebiasaan pencegahan salah hitung/kembalian", "bobot": 35},
      {"id": "pendampingan", "nama": "Mengajak cek pemahaman atau mendampingi transaksi awal", "bobot": 25}
    ]'::jsonb,
    'Briefing Dito: (1) Buka shift: hitung modal Rp500.000 per pecahan sebelum buka. (2) Transaksi: ulangi pesanan, sebut total, taruh uang di atas laci sampai kembalian selesai diserahkan dengan struk. (3) Komplain/void: minta maaf, cek struk, void wajib izin supervisor. Saya dampingi 3 transaksi pertamamu.',
    70,
    NULL
  ),
  (
    '55555555-5555-5555-5555-555555555509',
    '[
      {"id": "ringkasan_data", "nama": "Menyampaikan ringkasan data mingguan dengan akurat", "bobot": 30},
      {"id": "analisis_masalah", "nama": "Mengidentifikasi akar masalah salah input metode bayar & stok receh", "bobot": 35},
      {"id": "rekomendasi_konkret", "nama": "Memberikan usulan perbaikan yang realistis untuk minggu depan", "bobot": 35}
    ]'::jsonb,
    'Laporan Mingguan ke Pak Budi: Total 840 transaksi (65% non-tunai, 35% tunai). Kendala: 2x salah input QRIS/tunai saat jam sibuk dan stok receh Rp2rb/Rp5rb habis di Kamis-Jumat. Rekomendasi: (1) Biasakan konfirmasi ulang tombol metode bayar sebelum klik bayar di POS, (2) Siapkan penukaran uang receh tiap Rabu sore agar stok aman hingga akhir pekan.',
    70,
    NULL
  )
ON CONFLICT (task_id) DO UPDATE SET
  kriteria_json = EXCLUDED.kriteria_json,
  contoh_jawaban = EXCLUDED.contoh_jawaban,
  nilai_lulus = EXCLUDED.nilai_lulus,
  kunci_json = EXCLUDED.kunci_json;

-- 7. Plans (30 hari Rp39.000 & 365 hari Rp299.000)
INSERT INTO public.plans (id, kode, nama, harga_idr, durasi_hari, aktif) VALUES
  ('66666666-6666-6666-6666-666666666601', 'pass_30d', 'Akses Penuh 30 Hari', 39000, 30, true),
  ('66666666-6666-6666-6666-666666666602', 'pass_365d', 'Akses Penuh 1 Tahun', 299000, 365, true)
ON CONFLICT (kode) DO UPDATE SET
  nama = EXCLUDED.nama,
  harga_idr = EXCLUDED.harga_idr,
  durasi_hari = EXCLUDED.durasi_hari,
  aktif = EXCLUDED.aktif;
