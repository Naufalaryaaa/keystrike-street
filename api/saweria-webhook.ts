import crypto from 'node:crypto';
import { isStoreConfigured, kvGetJson, kvSetJson, type VipRecord } from './_store.js';

interface SaweriaPayload {
  version?: string;
  created_at?: string;
  id?: string;
  amount_raw?: number | string;
  cut?: number;
  donator_name?: string;
  donator_email?: string;
  donator_is_user?: boolean;
  message?: string;
}

function jsonRes(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Verifies Saweria's official HMAC-SHA256 `Saweria-Callback-Signature` header.
 * Saweria signs the exact concatenation: version + id + amount_raw + donator_name + donator_email
 */
function verifySaweriaSignature(
  streamKey: string,
  payload: SaweriaPayload,
  receivedSig: string
): boolean {
  if (!receivedSig) return false;
  const msg = `${payload.version ?? ''}${payload.id ?? ''}${payload.amount_raw ?? ''}${payload.donator_name ?? ''}${payload.donator_email ?? ''}`;
  const expectedHex = crypto.createHmac('sha256', streamKey).update(msg, 'utf8').digest('hex');

  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(receivedSig.trim().toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function generateVipCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `KS-${part1}-${part2}`;
}

async function sendOptionalEmail(record: VipRecord): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !record.email || !record.email.includes('@')) return false;

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'KEYSTRIKE <onboarding@resend.dev>';
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#f5f1e6;border:3px solid #111216;border-radius:16px;color:#111216;">
      <h1 style="margin:0 0 8px;font-size:26px;letter-spacing:1px;">KEYSTRIKE — MYTHIC VIP PACK</h1>
      <p style="margin:0 0 16px;font-size:14px;">Terima kasih banyak <strong>${record.name}</strong> atas dukungan Rp ${record.amount.toLocaleString('id-ID')} di Saweria!</p>
      <div style="background:#111216;color:#f7c948;padding:16px;border-radius:12px;text-align:center;font-family:monospace;font-size:24px;font-weight:900;letter-spacing:3px;margin-bottom:16px;">
        ${record.code}
      </div>
      <p style="margin:0 0 8px;font-size:13px;"><strong>Cara klaim di dalam game:</strong></p>
      <ol style="margin:0 0 16px;padding-left:20px;font-size:13px;line-height:1.6;">
        <li>Buka game <strong>KEYSTRIKE</strong> → klik tombol <strong>Support</strong> di kanan atas.</li>
        <li>Masukkan kode <strong>${record.code}</strong> (atau email Saweria kamu) di kolom Redeem.</li>
        <li><strong>Barongsai Raja, Gatotkaca Besi, Cyber Oni Shogun + 3 Hit FX + ★ VIP Badge</strong> langsung terbuka permanen!</li>
      </ol>
      <p style="margin:0;font-size:11px;color:#535864;">Kode berlaku sekali pakai. Simpan email ini sebagai bukti dukunganmu.</p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [record.email],
        subject: `Kode VIP KEYSTRIKE Kamu: ${record.code}`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request): Promise<Response> {
  const streamKey = process.env.SAWERIA_STREAM_KEY;
  if (!streamKey) {
    return jsonRes({ ok: false, error: 'SAWERIA_STREAM_KEY belum diset di Vercel.' }, 500);
  }
  if (!isStoreConfigured()) {
    return jsonRes({ ok: false, error: 'Upstash Redis / Vercel KV belum dihubungkan.' }, 500);
  }

  let payload: SaweriaPayload;
  try {
    payload = (await request.json()) as SaweriaPayload;
  } catch {
    return jsonRes({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  const sig =
    request.headers.get('saweria-callback-signature') ??
    request.headers.get('Saweria-Callback-Signature') ??
    '';

  if (!verifySaweriaSignature(streamKey, payload, sig)) {
    return jsonRes({ ok: false, error: 'Invalid Saweria signature' }, 401);
  }

  const txId = String(payload.id ?? '').trim();
  const amount = Number(payload.amount_raw ?? 0);
  const minAmount = Number(process.env.VIP_MIN_AMOUNT_IDR ?? 30000);

  if (!txId) {
    return jsonRes({ ok: false, error: 'Missing transaction id' }, 400);
  }

  // Acknowledge donations below the VIP pack minimum gracefully without issuing a VIP code
  if (!Number.isFinite(amount) || amount < minAmount) {
    return jsonRes({
      ok: true,
      vipIssued: false,
      note: `Donasi Rp ${amount} diterima (di bawah nominal Mythic VIP Pack Rp ${minAmount}).`,
    });
  }

  // Idempotency check: if Saweria retries the same transaction ID, return existing code cleanly
  const existingTx = await kvGetJson<{ code: string }>(`vip:tx:${txId}`);
  if (existingTx) {
    return jsonRes({ ok: true, vipIssued: true, duplicate: true, code: existingTx.code });
  }

  const normalizedEmail = String(payload.donator_email ?? '').trim().toLowerCase();
  const donatorName = String(payload.donator_name ?? 'Supporter').trim().slice(0, 40) || 'Supporter';

  // Generate unique code guaranteed not to collide
  let code = generateVipCode();
  for (let tries = 0; tries < 5; tries++) {
    const clash = await kvGetJson<VipRecord>(`vip:code:${code}`);
    if (!clash) break;
    code = generateVipCode();
  }

  const record: VipRecord = {
    code,
    txId,
    email: normalizedEmail,
    name: donatorName,
    amount,
    used: false,
    createdAt: payload.created_at ?? new Date().toISOString(),
  };

  await kvSetJson(`vip:code:${code}`, record);
  await kvSetJson(`vip:tx:${txId}`, { code, createdAt: record.createdAt });

  // Also index by donator_email so supporter can claim INSTANTLY with their Saweria email even without Resend!
  if (normalizedEmail && normalizedEmail.includes('@')) {
    const existingList = (await kvGetJson<string[]>(`vip:email:${normalizedEmail}`)) ?? [];
    existingList.push(code);
    await kvSetJson(`vip:email:${normalizedEmail}`, existingList);
  }

  const emailed = await sendOptionalEmail(record);

  return jsonRes({
    ok: true,
    vipIssued: true,
    emailed,
    txId,
  });
}

export async function GET(): Promise<Response> {
  return jsonRes({
    ok: true,
    service: 'KEYSTRIKE Saweria Webhook',
    ready: Boolean(process.env.SAWERIA_STREAM_KEY) && isStoreConfigured(),
  });
}
