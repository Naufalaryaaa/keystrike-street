/**
 * Ultra-lightweight Upstash / Vercel KV REST client (zero external dependencies).
 * Supports both Vercel KV env vars (KV_REST_API_*) and direct Upstash env vars (UPSTASH_REDIS_REST_*).
 */
export type VipPackId = 'mythic_vip' | 'superhero_pack' | 'ultimate_bundle';

export interface VipRecord {
  code: string;
  txId: string;
  email: string;
  name: string;
  amount: number;
  packId?: VipPackId;
  used: boolean;
  createdAt: string;
  usedAt?: string;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function isStoreConfigured(): boolean {
  return getRedisConfig() !== null;
}

async function redisCommand<T = unknown>(args: (string | number)[]): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error('Redis store belum dikonfigurasi (KV_REST_API_URL / UPSTASH_REDIS_REST_URL).');

  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Redis error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { result?: T; error?: string };
  if (data.error) throw new Error(`Redis command failed: ${data.error}`);
  return data.result ?? null;
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await redisCommand<string | null>(['GET', key]);
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function kvSetJson(key: string, value: unknown): Promise<void> {
  await redisCommand(['SET', key, JSON.stringify(value)]);
}

/**
 * Atomic compare-and-set lock to prevent race-condition double claims.
 * Returns true if this caller acquired the lock.
 */
export async function kvAcquireLock(key: string, ttlSec = 10): Promise<boolean> {
  const res = await redisCommand<string | null>(['SET', key, '1', 'EX', ttlSec, 'NX']);
  return res === 'OK';
}

export async function kvDel(key: string): Promise<void> {
  await redisCommand(['DEL', key]);
}
