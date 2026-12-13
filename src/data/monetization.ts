export type HitFxTheme =
  | 'classic'
  | 'gold'
  | 'neon'
  | 'crimson'
  | 'repulsor'
  | 'web_zap'
  | 'shield_clang';

export interface HitFxThemeOption {
  id: HitFxTheme;
  label: string;
  swatch: string;
  supporterOnly: boolean;
  packRequired?: 'mythic_vip' | 'superhero_pack' | 'any_vip';
}

export const HIT_FX_THEME_OPTIONS: HitFxThemeOption[] = [
  { id: 'classic', label: 'Auto / Classic', swatch: '#f2b329', supporterOnly: false },
  { id: 'gold', label: '24K Gold', swatch: '#ffd54f', supporterOnly: true, packRequired: 'any_vip' },
  { id: 'neon', label: 'Cyber Neon', swatch: '#38e8ff', supporterOnly: true, packRequired: 'any_vip' },
  { id: 'crimson', label: 'Blood Ink', swatch: '#e62e36', supporterOnly: true, packRequired: 'any_vip' },
  { id: 'repulsor', label: 'Repulsor Blast', swatch: '#6ef4ff', supporterOnly: true, packRequired: 'superhero_pack' },
  { id: 'web_zap', label: 'Web Zap', swatch: '#2b7cff', supporterOnly: true, packRequired: 'superhero_pack' },
  { id: 'shield_clang', label: 'Shield Clang', swatch: '#e63946', supporterOnly: true, packRequired: 'superhero_pack' },
];

export type VipPackId = 'mythic_vip' | 'superhero_pack' | 'ultimate_bundle';
export type OwnedVipPack = 'mythic_vip' | 'superhero_pack';

export const SUPPORTER_COSTUME_IDS = [
  'barongsai-legend',
  'gatotkaca-mech',
  'oni-cyber-shogun',
] as const;

export const SUPERHERO_COSTUME_IDS = [
  'iron-striker',
  'street-arachnid',
  'captain-sentinel',
] as const;

export const ALL_VIP_COSTUME_IDS = [
  ...SUPPORTER_COSTUME_IDS,
  ...SUPERHERO_COSTUME_IDS,
] as const;

export function expandVipPackIds(packId: VipPackId): OwnedVipPack[] {
  if (packId === 'ultimate_bundle') return ['mythic_vip', 'superhero_pack'];
  if (packId === 'superhero_pack') return ['superhero_pack'];
  return ['mythic_vip'];
}

export function getCostumesForPack(packId: VipPackId): string[] {
  if (packId === 'ultimate_bundle') return [...ALL_VIP_COSTUME_IDS];
  if (packId === 'superhero_pack') return [...SUPERHERO_COSTUME_IDS];
  return [...SUPPORTER_COSTUME_IDS];
}

/**
 * ============================================================================
 * MONETIZATION & SAWERIA MULTI-PACK CONFIG
 * ============================================================================
 * Nominal otomatis di /api/saweria-webhook (tidak perlu ubah setting Saweria):
 * - Rp 30.000 -> Mythic VIP Pack (Barongsai Raja, Gatotkaca Besi, Shogun Oni Siber + 3 Hit FX + ★ VIP Badge)
 * - Rp 35.000 -> Superhero Pack (Armor Crimson MK-88, Laba-Laba Jalanan, Kapten Sentinel + 3 Hit FX + ★ VIP Badge)
 * - Rp 50.000 -> Ultimate All-In Bundle (SEMUA 6 Kostum VIP + 3 Hit FX + ★ VIP Badge — Hemat Rp 15.000!)
 */
export const MONETIZATION_CONFIG = {
  saweriaUrl: 'https://saweria.co/falinlove',
  supporterPackName: 'MYTHIC STREET VIP PACK',
  packPriceLabel: 'Rp 30.000',
  packPriceAmount: 30000,
  heroPackName: 'SUPERHERO VIP PACK',
  heroPriceLabel: 'Rp 35.000',
  heroPriceAmount: 35000,
  bundlePackName: 'ULTIMATE ALL-IN BUNDLE',
  bundlePriceLabel: 'Rp 50.000',
  bundlePriceAmount: 50000,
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
  packIds?: OwnedVipPack[];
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
  // Only pre-check local redeemed hashes for direct codes — email claims always query Redis so
  // players who buy Mythic VIP first and Superhero Pack later with the SAME email can claim both!
  if (!isEmailClaim && alreadyRedeemedHashes.includes(codeHash)) {
    return { ok: false, message: 'Kode ini sudah pernah kamu tukarkan sebelumnya.' };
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
          packId?: VipPackId;
          packs?: VipPackId[];
          code?: string;
          costumeIds?: string[];
          message?: string;
        };
        if (data.valid) {
          const isSupporter = data.kind !== 'promo_costume';
          const resolvedPack: VipPackId = data.packId ?? 'mythic_vip';
          const effectiveHash = data.code ? hashRedeemCode(data.code) : codeHash;
          const packList = isSupporter ? expandVipPackIds(resolvedPack) : [];
          const rewardCostumes = isSupporter ? getCostumesForPack(resolvedPack) : (data.costumeIds ?? []);
          const rewardTitle = !isSupporter
            ? 'PROMO REWARD UNLOCKED!'
            : resolvedPack === 'ultimate_bundle'
              ? 'ULTIMATE VIP BUNDLE UNLOCKED!'
              : resolvedPack === 'superhero_pack'
                ? 'SUPERHERO PACK UNLOCKED!'
                : 'MYTHIC VIP PACK UNLOCKED!';
          const rewardDesc = !isSupporter
            ? 'Hadiah kostum promo berhasil dibuka!'
            : resolvedPack === 'ultimate_bundle'
              ? 'Semua 6 Kostum VIP (Mythic + Superhero) + 3 Hit FX + ★ VIP Badge aktif!'
              : resolvedPack === 'superhero_pack'
                ? 'Armor Crimson MK-88, Laba-Laba Jalanan, Kapten Sentinel + 3 Hit FX + ★ VIP Badge aktif!'
                : 'Barongsai Raja, Gatotkaca Besi, Shogun Oni Siber + 3 Hit FX + ★ VIP Badge aktif!';
          return {
            ok: true,
            message: data.message ?? `${rewardTitle}`,
            reward: {
              kind: isSupporter ? 'supporter_pack' : 'promo_costume',
              codeHash: effectiveHash,
              title: rewardTitle,
              description: rewardDesc,
              costumeIds: rewardCostumes,
              grantsSupporter: isSupporter,
              packIds: packList,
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
        packIds: ['mythic_vip'],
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
