# RaihHub — Sistem (Tim Mabalang, GDG ITB)

Implementasi PRD [`docs/PRD.md`](../docs/PRD.md), dan abstrak tim. Pola Explore mengikuti hasil REA LinkedIn Jobs di branch `REAahnap` (`docs/REA-LINKEDIN-INTEGRATION.md`).

```
raihhub/
├── .env.local        # rahasia, TIDAK ikut git (salinan .env scraper-service)
├── .env.example      # daftar variabel
├── supabase/         # SQL: jalankan berurutan 001 → 009
├── scraper/          # Express: crawling, ekstraksi Gemini, embedding, API CV & profil
└── web/              # Next.js 16 + Tailwind 4: login, onboarding, Home, Explore, Detail, Saved, Profile
```

## Alur sistem

1. **Scraper** (`scraper/`, tiap 12 jam) merayapi situs penyelenggara & agregator, lalu Gemini mengekstrak judul, kategori, tenggat, syarat, prodi, rentang semester, pengalaman yang diminta, lokasi, sistem pelaksanaan, kompensasi, dan manfaat. Hasilnya diberi embedding dan disimpan ke tabel `opportunities`.
2. **Web** (`web/`): mahasiswa daftar/masuk, mengisi biodata (PRD §4.1.2), dan opsional mengunggah CV. CV dibaca Gemini lewat scraper untuk mengambil keahlian dan ringkasan.
3. **Skor relevansi** (`web/lib/domain/relevance.mjs`) memakai 5 parameter PRD §6.2: minat 25%, keahlian 25%, prodi 20%, semester 15%, pengalaman 15%. Parameter tanpa data dinormalisasi, tidak dihitung nol. Prodi & semester memakai aturan; minat, keahlian, pengalaman memakai tag dan embedding. Preferensi dan peluang yang disimpan hanya memberi tambahan kecil (maks +3 dan +5 poin).
4. **Status tenggat**: Active, Closing Soon (≤ 7 hari), Expired, dihitung dari tenggat (WIB). Peluang kedaluwarsa tidak tampil di Home/Explore.

### Peran AI
- **Ekstraksi** halaman web menjadi data terstruktur (Gemini, output divalidasi skema Zod). Ini peningkatan dari abstrak: tanpa ini, syarat semester/prodi tidak bisa difilter.
- **Embedding** profil & peluang (Gemini `gemini-embedding-001`, pgvector), sesuai abstrak.
- **Parsing CV** menjadi keahlian dan ringkasan.
- Skor akhir tetap dihitung oleh aturan yang bisa dijelaskan, bukan oleh AI.

## Menjalankan

Gunakan `npm.cmd` di PowerShell bila `npm.ps1` diblokir.

1. **Database**: buka Supabase → SQL Editor dan jalankan migrasi `supabase/` secara berurutan hingga `009_feed_filtering_and_levels.sql`. Untuk database yang sudah ada, jalankan migrasi yang belum diterapkan (`006` batas CV 2 MB, `007` status bookmark & notifikasi, `008` hardening RLS/RPC & WIB, `009` pushdown filter Explore & `eligible_levels`).
2. **Scraper**:
   ```powershell
   cd raihhub/scraper
   npm.cmd install
   npm.cmd start
   ```
   Default langsung merayap saat start (`RUN_ON_START=true`) dan memakai kuota Gemini. Set `RUN_ON_START=false` dan `SCRAPER_CRON_ENABLED=false` di `.env.local` bila hanya butuh API CV/profil.
3. **Web**:
   ```powershell
   cd raihhub/web
   npm.cmd install
   npm.cmd run dev
   ```
   Buka http://localhost:3000. Upload CV dan embedding profil butuh scraper berjalan (`SCRAPER_URL`, default `http://127.0.0.1:5001`); tanpa scraper, skor tetap dihitung dari tag dan aturan.

### Mengukur perpindahan menu

Set `RAIHHUB_PERF_TRACE=1` di lingkungan server untuk mencetak durasi Auth dan query Supabase per operasi, tanpa ID pengguna atau token. Ukur perpindahan antar menu dengan akun yang sudah onboarding dan punya bookmark pada build produksi. Catat waktu dari klik hingga konten utama tampil secara terpisah dari waktu hingga skeleton muncul. Pisahkan kunjungan pertama, ulang, dan refresh sesi.

## Keamanan
- `web/` hanya memakai `SUPABASE_SERVICE_ROLE_KEY` di server. Login dijalankan oleh Server Action, token disimpan di cookie `httpOnly`, dan semua query data memakai JWT user sehingga Row Level Security tetap berlaku.
- `.env.local` diabaikan git (`raihhub/.gitignore` dan `.gitignore` root).

## Tes
```powershell
cd raihhub/web
npm.cmd test          # skor relevansi, status tenggat, filter/urutan Explore
npm.cmd run build
```
