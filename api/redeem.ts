import { isStoreConfigured, kvAcquireLock, kvDel, kvGetJson, kvSetJson, type VipRecord } from './_store.js';

function jsonRes(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!isStoreConfigured()) {
    return jsonRes(
      {
        valid: false,
        message: 'Server redeem belum terhubung ke database Redis. Hubungi developer.',
      },
      503
    );
  }

  let body: { code?: string };
  try {
    body = (await request.json()) as { code?: string };
  } catch {
    return jsonRes({ valid: false, message: 'Format permintaan tidak valid.' }, 400);
  }

  const rawInput = String(body.code ?? '').trim();
  if (rawInput.length < 5 || rawInput.length > 80) {
    return jsonRes({ valid: false, message: 'Masukkan Kode Redeem VIP atau Email Saweria kamu.' }, 400);
  }

  // Support BOTH direct Redeem Code ("KS-XXXX-XXXX") AND instant Saweria Email claim ("nama@gmail.com")!
  let targetCode = rawInput.toUpperCase().replace(/\s+/g, '');
  let claimedViaEmail = false;

  if (rawInput.includes('@')) {
    claimedViaEmail = true;
    const emailKey = `vip:email:${rawInput.toLowerCase()}`;
    const codesForEmail = await kvGetJson<string[]>(emailKey);
    if (!codesForEmail || codesForEmail.length === 0) {
      return jsonRes({
        valid: false,
        message:
          'Email ini belum tercatat sawer Rp 30.000. Pastikan pakai email yang sama saat bayar di Saweria (tunggu 5 detik setelah bayar).',
      });
    }

    // Find the first unused code linked to this Saweria email
    let foundUnused: string | null = null;
    for (const c of codesForEmail) {
      const rec = await kvGetJson<VipRecord>(`vip:code:${c}`);
      if (rec && !rec.used) {
        foundUnused = c;
        break;
      }
    }
    if (!foundUnused) {
      return jsonRes({
        valid: false,
        message: 'Paket Mythic VIP dari email Saweria ini sudah pernah diklaim sebelumnya.',
      });
    }
    targetCode = foundUnused;
  }

  const lockKey = `vip:lock:${targetCode}`;
  const locked = await kvAcquireLock(lockKey, 10);
  if (!locked) {
    return jsonRes({ valid: false, message: 'Sedang memproses klaim, coba lagi sebentar.' }, 429);
  }

  try {
    const recordKey = `vip:code:${targetCode}`;
    const record = await kvGetJson<VipRecord>(recordKey);

    if (!record) {
      return jsonRes({
        valid: false,
        message: 'Kode redeem tidak ditemukan. Pastikan huruf & tanda strip (-) sudah benar.',
      });
    }

    if (record.used) {
      return jsonRes({
        valid: false,
        message: 'Kode VIP ini sudah pernah digunakan (1 kode = 1x klaim).',
      });
    }

    // Mark as redeemed permanently (single-use!)
    record.used = true;
    record.usedAt = new Date().toISOString();
    await kvSetJson(recordKey, record);

    return jsonRes({
      valid: true,
      kind: 'supporter_pack',
      message: claimedViaEmail
        ? `Saweria dari ${record.name} terverifikasi! Mythic VIP Pack aktif permanen!`
        : `Kode ${record.code} berhasil! Mythic VIP Pack aktif permanen!`,
    });
  } finally {
    await kvDel(lockKey);
  }
}
