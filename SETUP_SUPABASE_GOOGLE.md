# KEYSTRIKE — Setup Global World Leaderboard + Login Google (Supabase Gratis)

Dengan setup ini, **KEYSTRIKE** otomatis punya:
- **World Top 100 Leaderboard (Real Player seluruh dunia)** — tampil dengan avatar Google, `★ VIP`, outfit, WPM, Stages, PvP Wins & Power Score.
- **Cloud Save Otomatis** — progres 10 stage, kostum DIY, Sovereign 24K, dan status **★ VIP Saweria** tersimpan aman lintas HP/PC.
- **Main Tanpa Paksa Login** — pemain baru tetap bebas langsung main sebagai *Guest*, dan saat klik **Login with Google**, seluruh progres *Guest*-nya otomatis tergabung (*non-destructive merge*) ke akun Google!

---

## Langkah 1 — Buat Project Supabase Gratis (2 Menit)
1. Buka **[supabase.com](https://supabase.com)** → login dengan GitHub → **New Project**.
2. Isi nama project `keystrike-street`, pilih region terdekat (**Singapore `ap-southeast-1`**) → tunggu ~1 menit sampai siap.
3. Buka menu kiri **SQL Editor** → **New query** → salin seluruh isi file **[supabase/schema.sql](./supabase/schema.sql)** → klik **Run**.
   - Script ini membuat tabel `player_profiles`, trigger hitung `power_score` anti-spoof di server, proteksi RLS (data privat aman), dan fungsi publik `get_global_leaderboard`.

---

## Langkah 2 — Aktifkan Login Google (3 Menit)
1. Di **Supabase Dashboard**:
   - Buka **Authentication → URL Configuration**:
     - **Site URL:** `https://keystrike-street.vercel.app`
     - **Redirect URLs:** tambahkan:
       - `https://keystrike-street.vercel.app`
       - `https://keystrike-street.vercel.app/**`
       - `http://localhost:5173` *(untuk tes lokal)*
   - Buka **Authentication → Providers → Google**:
     - Salin **Callback URL (for OAuth)** yang tampil di sana (formatnya `https://<project-ref>.supabase.co/auth/v1/callback`).
2. Di **[Google Cloud Console](https://console.cloud.google.com/apis/credentials)**:
   - Pilih/buat project → **OAuth consent screen** (External → isi nama app `KEYSTRIKE`).
   - Buka **Credentials → Create Credentials → OAuth client ID**:
     - Application type: **Web application**
     - Authorized JavaScript origins: `https://keystrike-street.vercel.app`
     - Authorized redirect URIs: tempel **Callback URL** dari Supabase tadi (`https://<project-ref>.supabase.co/auth/v1/callback`).
   - Klik **Create**, lalu salin **Client ID** dan **Client Secret**.
3. Kembali ke **Supabase → Authentication → Providers → Google**:
   - Aktifkan toggle **Enable Sign in with Google**, tempel **Client ID** & **Client Secret** → klik **Save**.

---

## Langkah 3 — Masukkan 2 Env Var ke Vercel & Redeploy (1 Menit)
1. Di **Supabase → Project Settings → API**, salin:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon public key** (`eyJhbGci...`)
2. Buka **Vercel → Project `keystrike-street` → Settings → Environment Variables**, tambahkan:
   - `VITE_SUPABASE_URL` = Project URL kamu
   - `VITE_SUPABASE_ANON_KEY` = anon public key kamu
   *(Centang Production & Preview)*
3. Klik **Deployments → Redeploy** (wajib redeploy supaya Vite membundle env var `VITE_*`).

Selesai! Klik tombol **Login** di pojok kanan atas atau buka **Ranks → 🌍 WORLD TOP 100** di https://keystrike-street.vercel.app untuk langsung mencoba!
