# Panduan Deploy KEYSTRIKE + Saweria Webhook Otomatis (100% Gratis)

Dengan setup ini, begitu pemain sawer **Rp 30.000** di Saweria, **sistem otomatis aktif dalam 1–2 detik** tanpa perlu kirim kode manual—dan setiap klaim **100% sekali pakai**!

---

## Langkah 1 — Isi Link Saweria Asli Kamu
Buka `src/data/monetization.ts`, ganti `saweriaUrl` menjadi halaman Saweria kamu:
```ts
saweriaUrl: 'https://saweria.co/username-kamu',
```

## Langkah 2 — Push ke GitHub & Deploy di Vercel
1. Push folder `keystrike-street` ke repository GitHub baru (`.gitignore` sudah otomatis mengecualikan `*.blend`, `node_modules/`, dan `.env`).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repo `keystrike-street` → klik **Deploy**.
3. Setelah selesai, catat domain live kamu, misalnya:
   `https://keystrike-street.vercel.app`

## Langkah 3 — Hubungkan Database Gratis (Upstash Redis)
1. Di dashboard project Vercel kamu, buka tab **Storage** → **Create Database** → pilih **Upstash Redis** (tier gratis sudah cukup untuk puluhan ribu transaksi).
2. Hubungkan ke project `keystrike-street`. Vercel otomatis mengisi environment variable `KV_REST_API_URL` dan `KV_REST_API_TOKEN`.

## Langkah 4 — Aktifkan Webhook di Dashboard Saweria
1. Login ke [saweria.co](https://saweria.co) → buka menu **Integration** → **Webhook**.
2. Aktifkan **Webhook** dan isi **Webhook URL**:
   ```
   https://keystrike-street.vercel.app/api/saweria-webhook
   ```
3. Salin **Stream Key** yang tampil di halaman Webhook Saweria.
4. Masuk ke Vercel Project → **Settings** → **Environment Variables**, tambahkan:
   - `SAWERIA_STREAM_KEY` = *(paste Stream Key Saweria kamu)*
   - `VIP_MIN_AMOUNT_IDR` = `30000`
   - *(Opsional)* `RESEND_API_KEY` = *(API key dari [resend.com](https://resend.com) kalau ingin otomatis mengirim email berisi kode `KS-XXXX-XXXX` ke donatur — gratis 3.000 email/bulan. Jika tidak diisi pun, donatur tetap bisa klaim langsung di game pakai **Email Saweria** mereka!)*
5. Klik **Redeploy** di Vercel agar Environment Variables aktif.

## Langkah 5 — Tes Webhook Saweria!
1. Cek status webhook dengan membuka di browser:
   `https://keystrike-street.vercel.app/api/saweria-webhook`
   Harus muncul: `{"ok":true,"service":"KEYSTRIKE Saweria Webhook","ready":true}`
2. Di Dashboard Saweria → **Integration → Webhook**, klik tombol **Test** (atau coba sawer asli Rp 30.000).
3. Buka game live kamu → klik **Support** → masukkan **Email Saweria** (atau kode `KS-XXXX-XXXX` dari email Resend) → klik **Redeem** → **Barongsai Raja, Gatotkaca Besi, Cyber Oni Shogun + 3 Hit FX + ★ VIP Badge** langsung terbuka!
