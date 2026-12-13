import {
  isStoreConfigured,
  kvAcquireLock,
  kvDel,
  kvGetJson,
  kvSetJson,
  type VipPackId,
  type VipRecord,
} from './_store.js';

function jsonRes(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function packDisplayName(packId: VipPackId): string {
  if (packId === 'ultimate_bundle') return 'Ultimate All-In Bundle (Mythic + Superhero)';
  if (packId === 'superhero_pack') return 'Superhero Pack';
  return 'Mythic VIP Pack';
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
  const isEmailClaim = rawInput.includes('@');

  if (isEmailClaim) {
    const emailLower = rawInput.toLowerCase();
    const emailLockKey = `vip:lock:email:${emailLower}`;
    const locked = await kvAcquireLock(emailLockKey, 10);
    if (!locked) {
      return jsonRes({ valid: false, message: 'Sedang memproses klaim, coba lagi sebentar.' }, 429);
    }

    try {
      const emailKey = `vip:email:${emailLower}`;
      const codesForEmail = await kvGetJson<string[]>(emailKey);
      if (!codesForEmail || codesForEmail.length === 0) {
        return jsonRes({
          valid: false,
          message:
            'Email ini belum tercatat sawer (Rp 30.000 Mythic / Rp 35.000 Superhero / Rp 50.000 Bundle). Pastikan pakai email yang sama di Saweria (tunggu 5 detik setelah bayar).',
        });
      }

      const claimedRecords: VipRecord[] = [];
      for (const c of codesForEmail) {
        const rec = await kvGetJson<VipRecord>(`vip:code:${c}`);
        if (rec && !rec.used) {
          rec.used = true;
          rec.usedAt = new Date().toISOString();
          await kvSetJson(`vip:code:${c}`, rec);
          claimedRecords.push(rec);
        }
      }

      if (claimedRecords.length === 0) {
        return jsonRes({
          valid: false,
          message: 'Semua paket VIP dari email Saweria ini sudah pernah diklaim sebelumnya.',
        });
      }

      const packs = Array.from(
        new Set<VipPackId>(claimedRecords.map((r) => r.packId ?? 'mythic_vip'))
      );
      const mergedPack: VipPackId =
        packs.includes('ultimate_bundle') ||
        (packs.includes('mythic_vip') && packs.includes('superhero_pack'))
          ? 'ultimate_bundle'
          : packs[0];
      const latest = claimedRecords[claimedRecords.length - 1];

      return jsonRes({
        valid: true,
        kind: 'supporter_pack',
        packId: mergedPack,
        packs,
        code: latest.code,
        message: `Saweria dari ${latest.name} terverifikasi! ${packDisplayName(mergedPack)} aktif permanen!`,
      });
    } finally {
      await kvDel(emailLockKey);
    }
  }

  const targetCode = rawInput.toUpperCase().replace(/\s+/g, '');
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

    const packId: VipPackId = record.packId ?? 'mythic_vip';
    return jsonRes({
      valid: true,
      kind: 'supporter_pack',
      packId,
      packs: [packId],
      code: record.code,
      message: `Kode ${record.code} berhasil! ${packDisplayName(packId)} aktif permanen!`,
    });
  } finally {
    await kvDel(lockKey);
  }
}
