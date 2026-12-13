export type HitFxTheme = 'classic' | 'gold' | 'neon' | 'crimson';

export interface HitFxThemeOption {
  id: HitFxTheme;
  label: string;
  swatch: string;
  supporterOnly: boolean;
}

export const HIT_FX_THEME_OPTIONS: HitFxThemeOption[] = [
  { id: 'classic', label: 'Classic', swatch: '#f2b329', supporterOnly: false },
  { id: 'gold', label: '24K Gold', swatch: '#ffd54f', supporterOnly: true },
  { id: 'neon', label: 'Cyber Neon', swatch: '#38e8ff', supporterOnly: true },
  { id: 'crimson', label: 'Blood Ink', swatch: '#e62e36', supporterOnly: true },
];

export const SUPPORTER_COSTUME_IDS = [
  'barongsai-legend',
  'gatotkaca-mech',
  'oni-cyber-shogun',
] as const;

/**
 * ============================================================================
 * MONETIZATION & SAWERIA VIP PACK CONFIG (Edit your real Saweria URL before publish!)
 * ============================================================================
 * 1. Replace `saweriaUrl` with your live Saweria page (e.g. 'https://saweria.co/naufal').
 * 2. Fixed price: Rp 30.000 (sekali bayar, permanen) — unlocks Barongsai Raja, Gatotkaca Besi,
 *    Cyber Oni Shogun, 3 Hit Impact FX themes & Gold VIP Badge!
 * 3. To generate new offline code hashes, run:
 *      node -e "const hash=(r)=>{const s='KS26::'+r.trim().toUpperCase().replace(/\s+/g,'')+'::STREET';let a=0x811c9dc5,b=0x01000193;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b^(c+i*31),0x85ebca6b)>>>0;}return a.toString(16).padStart(8,'0')+'-'+b.toString(16).padStart(8,'0');}; console.log(hash('YOUR-NEW-CODE'));"
 */
export const MONETIZATION_CONFIG = {
  saweriaUrl: 'https://saweria.co/keystrike',
  supporterPackName: 'MYTHIC STREET VIP PACK',
  packPriceLabel: 'Rp 30.000',
  packPriceAmount: 30000,
  /** Automatic Vercel Serverless Redeem API (/api/redeem) connected to Saweria Webhook + Upstash Redis. */
  redeemApiUrl: '/api/redeem',
};

export interface RedeemReward {
  kind: 'supporter_pack' | 'promo_costume';
  codeHash: string;
  title: string;
  description: string;
  costumeIds: string[];
  grantsSupporter: boolean;
}

export interface RedeemResult {
  ok: boolean;
  message: string;
  reward?: RedeemReward;
}

/** Deterministic salted code hash (works on both HTTP localhost and HTTPS production). */
export function hashRedeemCode(rawCode: string): string {
  const normalized = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  const s = `KS26::${normalized}::STREET`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}-${h2.toString(16).padStart(8, '0')}`;
}

// Pre-hashed Supporter Pack codes (add more hashes anytime using the generator snippet above!)
const SUPPORTER_PACK_HASHES = new Set<string>([
  'c2148e90-6b0dfdca',
  '0ff998b0-c702139c',
  '0edbf450-ac1f5504',
  '4077a1d5-0fbbacb3',
  'a8f7b87e-5e639a86',
]);

// Free community promo code hashes (e.g., for TikTok / launch giveaways)
const PROMO_CODE_REWARDS: Record<string, { title: string; description: string; costumeIds: string[] }> = {
  '06f1943b-e014d07c': {
    title: 'WARUNG KOPI BONUS!',
    description: 'Unlocked Batik Jalanan early as a community thank-you gift!',
    costumeIds: ['batik-jalanan'],
  },
};

export async function verifyRedeemCode(
  rawCode: string,
  alreadyRedeemedHashes: string[]
): Promise<RedeemResult> {
  const rawTrimmed = rawCode.trim();
  const isEmailClaim = rawTrimmed.includes('@');
  const cleaned = isEmailClaim ? rawTrimmed.toLowerCase() : rawTrimmed.toUpperCase().replace(/\s+/g, '');
  if (cleaned.length < 5) {
    return { ok: false, message: 'Masukkan Kode VIP atau Email Saweria yang valid.' };
  }

  const codeHash = hashRedeemCode(cleaned);
  if (alreadyRedeemedHashes.includes(codeHash)) {
    return { ok: false, message: 'Kode / email ini sudah pernah kamu tukarkan sebelumnya.' };
  }

  // Primary: Online Saweria Webhook + Upstash Redis single-use verification (/api/redeem)
  if (MONETIZATION_CONFIG.redeemApiUrl) {
    try {
      const res = await fetch(MONETIZATION_CONFIG.redeemApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned }),
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          valid?: boolean;
          kind?: 'supporter_pack' | 'promo_costume';
          costumeIds?: string[];
          message?: string;
        };
        if (data.valid) {
          const isSupporter = data.kind !== 'promo_costume';
          return {
            ok: true,
            message: data.message ?? 'Mythic VIP Pack berhasil diklaim!',
            reward: {
              kind: isSupporter ? 'supporter_pack' : 'promo_costume',
              codeHash,
              title: isSupporter ? 'MYTHIC VIP PACK UNLOCKED!' : 'PROMO REWARD UNLOCKED!',
              description: isSupporter
                ? 'Barongsai Raja, Gatotkaca Besi, Cyber Oni Shogun + 3 Hit FX + ★ VIP Badge aktif!'
                : 'Hadiah kostum promo berhasil dibuka!',
              costumeIds: isSupporter ? [...SUPPORTER_COSTUME_IDS] : (data.costumeIds ?? []),
              grantsSupporter: isSupporter,
            },
          };
        }
        // If server explicitly rejected an email or unknown code (and it's not a local promo/dev hash), return server message!
        if (isEmailClaim || (!SUPPORTER_PACK_HASHES.has(codeHash) && !PROMO_CODE_REWARDS[codeHash])) {
          return { ok: false, message: data.message ?? 'Kode atau email tidak valid / sudah dipakai.' };
        }
      }
    } catch {
      // Offline / local Vite dev without serverless runtime -> falls back smoothly below
    }
  }

  if (SUPPORTER_PACK_HASHES.has(codeHash)) {
    return {
      ok: true,
      message: 'Terima kasih sudah sawer! Mythic VIP Pack (Barongsai, Gatotkaca & Oni Shogun) aktif permanen!',
      reward: {
        kind: 'supporter_pack',
        codeHash,
        title: 'MYTHIC VIP PACK UNLOCKED!',
        description: 'Barongsai Raja, Gatotkaca Besi, Cyber Oni Shogun + 3 Hit FX + ★ VIP Badge aktif!',
        costumeIds: [...SUPPORTER_COSTUME_IDS],
        grantsSupporter: true,
      },
    };
  }

  const promo = PROMO_CODE_REWARDS[codeHash];
  if (promo) {
    return {
      ok: true,
      message: promo.description,
      reward: {
        kind: 'promo_costume',
        codeHash,
        title: promo.title,
        description: promo.description,
        costumeIds: [...promo.costumeIds],
        grantsSupporter: false,
      },
    };
  }

  return { ok: false, message: 'Kode redeem tidak ditemukan. Cek kembali huruf & tanda strip (-).' };
}
