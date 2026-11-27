# RaihHub: Discover Opportunities That Match Your Potential

**Tim Mabalang · Google Developer Group (GDG) ITB — STACK 2026**  
**Selected Case:** Case 1 — *Smarter Campus and Learning*

[![Next.js](https://img.shields.io/badge/Next.js-16.4-0F172A?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-1D4ED8?style=flat-square&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-0EA5E9?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_pgvector-15803D?style=flat-square&logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-GenAI_%2B_Embeddings-1D4ED8?style=flat-square&logo=googlegemini)](https://ai.google.dev/)
[![Express](https://img.shields.io/badge/Express-5.3-475569?style=flat-square&logo=express)](https://expressjs.com/)

> **RaihHub** adalah platform web pencarian dan kurasi peluang mahasiswa Indonesia (**beasiswa, magang, dan kompetisi**) dengan **skor relevansi 5-faktor yang transparan**, verifikasi tenggat otomatis (WIB), serta filter terstruktur berdasarkan program studi, semester, lokasi, dan sistem pelaksanaan.

### Tautan Cepat
- **Figma Design System & 13-Screen Interactive Prototype:** [RaihHub Design System (Figma)](https://www.figma.com/design/TlnZjka2tAdkBaQifMAMTm/RaihHub-Design-System)
- **Live Demo:** *(tambahkan URL deployment saat tersedia)*
- **Video Demo:** *(tambahkan URL video presentasi saat tersedia)*

---

## 1. Latar Belakang & Bukti Lapangan

Informasi beasiswa dan peluang pengembangan diri bagi mahasiswa di Indonesia saat ini sebagian besar tersebar sebagai unggahan media sosial yang tidak terstruktur. Akibatnya, mahasiswa sulit memfilter peluang berdasarkan program studi, semester, atau tenggat waktu, sehingga sering terlambat mendaftar atau mengejar informasi yang sudah tutup.

Temuan riset awal **Tim Mabalang** (November 2026):
- **Survei 68 mahasiswa** (63 mahasiswa semester awal, 7–9 November 2026) [1]:
  - **53 dari 68 mahasiswa (77,9%)** mengandalkan Instagram/media sosial sebagai sumber utama, sedangkan hanya **5 mahasiswa** yang mengakses situs resmi penyelenggara.
  - Hambatan terbesar: **sulit menemukan peluang yang sesuai profil (30)**, **mengetahui informasi terlambat (16)**, dan **persyaratan tidak jelas (11)**.
- **Audit 36 unggahan** pada 3 akun informasi beasiswa publik di Instagram (`@indbeasiswa`, `@schoters`, `@beasiswa.id`, 10 November 2026) [2]:
  - Hanya **20 unggahan** yang benar-benar mengumumkan beasiswa; maksimal **2** ditujukan untuk mahasiswa S1 aktif, hanya **1** yang menautkan situs resmi penyelenggara, dan **10** sudah tutup tanpa label kedaluwarsa.
- **Audit agregator nasional** (`INDBeasiswa`, 10 November 2026) [3]:
  - Seluruh **53 entri bertanggal** pada salah satu daftar beasiswa S1 nasional ternyata sudah melewati tenggat waktu.

---

## 2. Solusi & Keunggulan RaihHub

RaihHub memadukan **agregasi web otomatis**, **ekstraksi & embedding AI**, serta **aturan skoring deterministik yang dapat dijelaskan (*explainable*)**:

1. **Onboarding Ringkas & Parsing CV Opsional** — Mahasiswa mengisi profil akademik, minat, keahlian, pengalaman, dan preferensi (atau mengunggah CV PDF yang diekstrak otomatis oleh Gemini).
2. **Rekomendasi "Untuk Kamu" dengan Alasan Transparan** — Setiap kartu peluang menampilkan persentase skor, kategori kecocokan (`Sangat Relevan`, `Relevan`, `Cukup Relevan`), dan alasan satu baris (misalnya *"Sesuai dengan program studi Teknik Informatika dan semester 6 kamu"*).
3. **Adil untuk Mahasiswa Baru** — Parameter profil yang masih kosong dinormalisasi bobotnya (bukan dihitung nol), sehingga mahasiswa semester awal tanpa banyak pengalaman tetap mendapat rekomendasi akurat.
4. **Explore Two-Pane & Filter Terstruktur** — Pencarian kata kunci serta filter berdasarkan **Kategori, Bidang, Jenjang, Semester, Lokasi, Sistem Pelaksanaan, Kompensasi, dan Tenggat**, lengkap dengan mode **Untuk Kamu** maupun **Semua Peluang**.
5. **Status Tenggat Real-Time (WIB)** — Peluang dilabeli `Active`, `Closing Soon` (≤ 7 hari), atau `Expired`. Peluang kedaluwarsa otomatis disembunyikan dari Home & Explore, namun tetap tersimpan di halaman **Saved** dengan label `Expired`.
6. **Transparansi Sumber Resmi** — Halaman detail selalu membedakan skor rekomendasi (urutan prioritas, bukan klaim kelayakan) dan menautkan **Situs Resmi Penyelenggara** serta **Sumber Informasi** secara aman.

---

## 3. Arsitektur Sistem & Peran AI

```mermaid
flowchart LR
    A["Situs Penyelenggara & Agregator"] --> B["Express 5 Scraper Service\n(Cron tiap 12 jam)"]
    B --> C["Google Gemini API\nEkstraksi Terstruktur (Zod)\n& Embedding (gemini-embedding-001)"]
    C --> D[("Supabase PostgreSQL\n+ pgvector + RLS\n+ RPC dashboard_feed")]
    E["Mahasiswa (Browser)"] <--> F["Next.js 16 App Router\n(RSC + Server Actions)"]
    F <--> D
    F -- "Upload CV & Embedding Profil" --> B
```

### Batas Peran AI vs Aturan Deterministik
| Komponen | Teknologi | Peran |
| :--- | :--- | :--- |
| **Ekstraksi Peluang** | Gemini (`@google/genai`) + validasi skema **Zod** | Mengubah halaman web tak terstruktur menjadi judul, kategori, tenggat, syarat, prodi, rentang semester, lokasi, kompensasi, dan manfaat. |
| **Semantic Matching** | Gemini `gemini-embedding-001` + **Supabase pgvector** | Mencocokkan kemiripan semantik antara profil mahasiswa dan peluang pada aspek minat, keahlian, serta pengalaman. |
| **Parsing CV** | Gemini API melalui `scraper/` | Mengekstrak daftar keahlian dan ringkasan dari CV PDF untuk memperkaya profil mahasiswa. |
| **Skor Akhir Relevansi** | Aturan deterministik (`web/lib/domain/relevance.mjs`) | Menghitung skor akhir yang transparan dan dapat dijelaskan untuk meningkatkan kepercayaan pengguna [5], bukan *black-box AI*. |

### Formula Skor Relevansi 5 Faktor
| Parameter | Bobot | Metode Pencocokan |
| :--- | :---: | :--- |
| **Minat** | **25%** | Tag bidang + kemiripan *embedding* |
| **Keahlian** | **25%** | Tag keahlian (profil + CV) + kemiripan *embedding* |
| **Program Studi** | **20%** | Aturan deterministik kesesuaian rumpun/prodi |
| **Semester** | **15%** | Aturan deterministik rentang semester penyelenggara |
| **Pengalaman** | **15%** | Tag pengalaman + kemiripan *embedding* |

> **Catatan:** Parameter tanpa data dinormalisasi otomatis agar tidak menghukum pengguna baru. Preferensi profil memberi penguat hingga **+3 poin**. Bookmark dipakai untuk daftar tersimpan dan pengingat tenggat.

---

## 4. Struktur Proyek

```text
.
├── .env.example        # Template variabel lingkungan (dipakai scraper/ dan web/)
├── .gitignore          # Mengecualikan .env.local, node_modules/, .next/, output scraper
├── supabase/           # Migrasi SQL berurutan (001 → 009)
├── scraper/            # Express 5: crawling, ekstraksi Gemini + Zod, embedding, API CV
└── web/                # Next.js 16 + React 19 + Tailwind CSS 4 (App Router)
    ├── app/            # Rute publik, auth, onboarding, & (dashboard) two-pane
    ├── components/     # Komponen modular (AppShell, ExploreFilters, ProfileForm, dll.)
    ├── lib/            # Data layer (RPC dashboard_feed), session, & domain logic
    └── tests/          # Unit test deterministik (node:test)
```

---

## 5. Panduan Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js 20+**
- Proyek **Supabase** aktif (dengan ekstensi `pgvector`)
- **Gemini API Key** dari Google AI Studio *(opsional jika hanya ingin menjalankan web dengan skor berbasis tag & aturan)*

> **Pengguna Windows PowerShell:** Gunakan `npm.cmd` apabila eksekusi skrip `npm.ps1` diblokir oleh Execution Policy.

### Langkah 1 — Siapkan Variabel Lingkungan
Salin `.env.example` menjadi `.env.local` di root proyek, lalu lengkapi kredensial:

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `SUPABASE_URL` | Ya | URL proyek Supabase (`https://xxxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Kunci server Supabase (hanya dipakai di server, tidak dikirim ke browser) |
| `GEMINI_API_KEY` | Opsional* | Kunci API Google AI Studio untuk ekstraksi peluang, parsing CV, & embedding |
| `GEMINI_EMBED_MODEL` | Opsional | Default `gemini-embedding-001` |
| `RUN_ON_START` | Opsional | Default `true`. Set `false` untuk melewati scraping saat startup |
| `SCRAPER_CRON_ENABLED` | Opsional | Set `false` untuk mematikan jadwal scraping |
| `SCRAPER_URL` | Opsional | Default `http://127.0.0.1:5001`. Pada Vercel, isi URL layanan scraper yang sudah di-host |
| `APP_URL` | Production | URL publik aplikasi untuk email verifikasi dan reset password |

### Langkah 2 — Migrasi Database Supabase
Buka **Supabase Dashboard → SQL Editor**, lalu jalankan file di folder `supabase/` secara berurutan dari `001_init.sql` hingga **`009_feed_filtering_and_levels.sql`**. Untuk database yang sudah ada, jalankan migrasi yang belum diterapkan. Migrasi 006 membatasi CV ke 2 MB, 007 menambahkan status bookmark dan notifikasi, 008 memperbarui RLS/RPC dan zona waktu, dan 009 memindahkan filter Explore ke database.

### Langkah 3 — Jalankan Scraper Service (Opsional untuk Web)
```bash
cd scraper
npm install
npm start
```
Untuk menjalankan API CV dan profil saja, set `RUN_ON_START=false` dan `SCRAPER_CRON_ENABLED=false`. Interval scraping (3/6/12/18/24 jam) diatur admin di `/admin/scraper`; proses scraper mengecek jadwal tiap 15 menit (`CRON_TICK`). Di Vercel, pemicunya `GET /cron/tick` dari `.github/workflows/scraper-cron.yml` (secrets `SCRAPER_URL` dan `CRON_SECRET`).

### Panel admin scraper

Panel tersedia di `/admin` pada project scraper. Untuk mengujinya, gunakan project Supabase Development terpisah, jalankan migrasi `001`–`010`, dan siapkan job `raihhub-scraper` di Supabase Development jika ingin menguji penyimpanan jadwal. Gunakan akun Supabase Auth dari project yang sama.

Di environment scraper Development, isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` dan `SCRAPER_ADMIN_USER_IDS` (UUID akun admin, dipisahkan koma jika lebih dari satu). Untuk pengujian lokal, mulai dengan `RUN_ON_START=false SCRAPER_CRON_ENABLED=false npm start` dari folder `scraper`. Buka `http://localhost:5001/admin`. Tombol **Jalankan sekarang** menjalankan crawl dan dapat menulis peluang ke project Supabase tersebut.

Panel mengubah jam harian job Supabase Cron dalam WIB. Statistik aktif harian, 7 hari, dan 30 hari menghitung akun unik yang membuka dashboard setelah migrasi dan web dengan pencatatan aktivitas tersedia. Pencatatan menyimpan satu baris per akun per hari WIB, tanpa menyimpan URL halaman atau perangkat.

### Panel admin scraper

Panel tersedia di `/admin` pada project scraper. Untuk mengujinya, gunakan project Supabase Development terpisah, jalankan migrasi `001`–`010`, dan siapkan job `raihhub-scraper` di Supabase Development jika ingin menguji penyimpanan jadwal. Gunakan akun Supabase Auth dari project yang sama.

Di environment scraper Development, isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` dan `SCRAPER_ADMIN_USER_IDS` (UUID akun admin, dipisahkan koma jika lebih dari satu). Untuk pengujian lokal, mulai dengan `RUN_ON_START=false SCRAPER_CRON_ENABLED=false npm start` dari folder `scraper`. Buka `http://localhost:5001/admin`. Tombol **Jalankan sekarang** menjalankan crawl dan dapat menulis peluang ke project Supabase tersebut.

Panel mengubah jam harian job Supabase Cron dalam WIB. Statistik aktif harian, 7 hari, dan 30 hari menghitung akun unik yang membuka dashboard setelah migrasi dan web dengan pencatatan aktivitas tersedia. Pencatatan menyimpan satu baris per akun per hari WIB, tanpa menyimpan URL halaman atau perangkat.

### Deploy scraper di Vercel

1. Import `scraper/` sebagai project Express. Isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, dan `SCRAPER_ADMIN_SECRET` di environment **Production**. Pertahankan opsi **Automatically expose System Environment Variables** agar `VERCEL=1` tersedia.
2. Arahkan `SCRAPER_URL` pada project `web/` ke origin HTTPS project scraper lalu redeploy web.
3. Di Supabase Vault, simpan origin HTTPS scraper sebagai `raihhub_scraper_url` dan nilai yang sama dengan `SCRAPER_ADMIN_SECRET` sebagai `raihhub_scraper_admin_secret`. Jalankan [schedule-supabase.sql](scraper/ops/schedule-supabase.sql) dari SQL Editor. Job ini memanggil `POST /run` setiap hari pukul 00.00 WIB. Menjalankan SQL kembali dengan nama job yang sama mengatur ulang jadwal ke waktu tersebut.
4. Konfirmasi dua run terjadwal di `scrape_runs`. Status sukses di Supabase Cron menunjukkan permintaan telah masuk antrean. Periksa respons HTTP terbaru di `net._http_response` dan `finished_at` di `scrape_runs` untuk memastikan scraper selesai.

Di Vercel, setiap permintaan `POST /run` menunggu hasil dengan anggaran crawl 85 detik. Run yang mencapai batas waktu tercatat sebagai `partial`, dan titik awal urutan sumber bergeser antarjadwal. Peluang dan riwayat run tersimpan di Supabase. File hasil dan sumber yang dipelajari tersedia saat menjalankan scraper sebagai proses Node.js biasa.


### Langkah 4 — Jalankan Aplikasi Web
```bash
cd web
npm install
npm run dev
```
Buka `http://localhost:3000`. Parsing CV dan pembuatan embedding profil memerlukan layanan scraper. Pencocokan berbasis tag dan aturan tersedia saat embedding belum ada.

---

## 6. Keamanan, Performa & Pengujian

### Keamanan
- `SUPABASE_SERVICE_ROLE_KEY` hanya diakses di sisi server (`scraper/` dan server Next.js), tidak pernah terekspos ke browser.
- Autentikasi berjalan lewat Next.js Server Actions dengan penyimpanan token pada cookie **`httpOnly`**.
- Seluruh kueri pengguna memakai JWT user sehingga **Supabase Row Level Security (RLS)** tetap ditegakkan penuh.
- Tautan eksternal penyelenggara disanitasi melalui `lib/domain/url.mjs` (`safeHttpUrl`) agar aman dari URL tidak valid/non-HTTP.

### Optimasi Performa & Pengukuran
- Pengambilan data halaman dashboard dikonsolidasikan melalui single-RPC PostgreSQL (`dashboard_feed`) dengan React Server Components (RSC), `useOptimistic` pada tombol simpan, `loading.js` skeletons, serta `LinkPending` indicator.
- Set `RAIHHUB_PERF_TRACE=1` pada environment server untuk mencatat durasi autentikasi dan kueri Supabase per operasi tanpa mencetak ID pengguna maupun token. Gunakan build produksi untuk mengukur waktu dari klik hingga konten utama tampil. Catat kunjungan pertama, kunjungan ulang, dan refresh sesi secara terpisah.

### Menjalankan Tes & Build Produksi
```bash
cd web
npm test        # Menjalankan unit test (relevansi, tenggat WIB, filter Explore, validasi profil, keamanan URL)
npm run build   # Verifikasi kompilasi Next.js production build
```

---

## 7. Tim Pengembang — Tim Mabalang (GDG ITB)

| Nama | Peran |
| :--- | :--- |
| **Tama Adkhiya Raditya Putra** | Team Leader |
| **Muhammad Ahnaf Isa Hammam Lisualla** | Member |
| **Ahmad Ari Winanto** | Member |
| **Muhammad Bevand Januartama** | Member |

---

## Referensi
1. Survei daring Tim Mabalang terhadap 68 mahasiswa (7–9 November 2026).
2. Observasi Tim Mabalang terhadap 12 unggahan terbaru pada 3 akun Instagram beasiswa publik (`@indbeasiswa`, `@schoters`, `@beasiswa.id`), 10 November 2026.
3. INDBeasiswa, *"Daftar Lengkap Beasiswa S1 2026–2027"*, diakses 10 November 2026.
4. LinkedIn Help, *"Job recommendations based on your preferences and profile"* & *"Skills Match insight on jobs"*, diakses 10 November 2026.
5. J. Ooge, S. Kato, and K. Verbert, *"Explaining Recommendations in E-Learning: Effects on Adolescents' Trust,"* Proc. 27th Int. Conf. on Intelligent User Interfaces (IUI '22), 2022, pp. 93–105, doi:10.1145/3490099.3511140.

### Login, sesi, dan panel admin

- **Tetap masuk 30 hari:** centang di halaman masuk (default aktif). Tanpa centang, sesi berakhir saat browser ditutup.
- **Masuk dengan Google:** aktifkan provider Google di Supabase → Authentication → Providers, lalu tambahkan `APP_URL/auth/callback` (mis. `http://localhost:3000/auth/callback`) ke Redirect URLs.
- **Admin:** akun dengan `profiles.role = 'admin'` selalu dialihkan ke panel `SCRAPER_ADMIN_URL/admin` dan tidak bisa membuka halaman RaihHub.
- **Jadwal:** jalankan migrasi `012_admin_cron_sync.sql`; interval 3/6/12/18/24 jam di `/admin/scraper` langsung menyetel job Supabase Cron `raihhub-scraper` (job memanggil `POST /cron/tick`).
