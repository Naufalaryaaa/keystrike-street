import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { CustomCostumeData, getCostumeById, sanitizeCustomCostume } from '../data/costumes';
import {
  OwnedVipPack,
  SUPERHERO_COSTUME_IDS,
  SUPPORTER_COSTUME_IDS,
} from '../data/monetization';
import { STREET_LADDER } from '../data/stages';
import { computePowerScore, LeaderboardEntry, LeaderboardSort } from './leaderboard';
import { PlayerProfile, saveProfile } from './persistence';

export interface CloudUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface GlobalLeaderboardResult {
  ok: boolean;
  configured: boolean;
  entries: LeaderboardEntry[];
  error?: string;
}

interface CloudProfileRow {
  user_id: string;
  player_name: string;
  avatar_url: string | null;
  outfit_name: string;
  best_wpm: number;
  best_combo: number;
  stages_cleared: number;
  best_endless_wave: number;
  pvp_wins: number;
  total_wins: number;
  power_score: number;
  is_supporter: boolean;
  has_mythic?: boolean;
  has_hero?: boolean;
  profile_json?: Partial<PlayerProfile> | null;
  updated_at: string;
}

const HERO_OUTFIT_NAMES = new Set([
  'armor crimson mk-88',
  'crimson armor mk-88',
  'laba-laba jalanan',
  'street arachnid',
  'kapten sentinel',
  'captain sentinel',
]);

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  '';

let supabase: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    });
  }
  return supabase;
}

export function isCloudConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function mapSupabaseUser(user: User | null): CloudUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (user.email ? user.email.split('@')[0] : '') ||
    'Street Fighter';
  const rawAvatar =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  return {
    id: user.id,
    email: user.email ?? '',
    displayName: rawName.trim().slice(0, 18),
    avatarUrl: rawAvatar,
  };
}

class CloudService {
  private currentUser: CloudUser | null = null;
  private syncTimer = 0;
  private lastSyncedUserId: string | null = null;

  public isConfigured(): boolean {
    return isCloudConfigured();
  }

  public getUser(): CloudUser | null {
    return this.currentUser;
  }

  /**
   * Initializes Supabase Auth listener and resolves any existing / OAuth-callback session.
   */
  public async init(onAuthChange: (user: CloudUser | null) => void): Promise<CloudUser | null> {
    const client = getClient();
    if (!client) {
      this.currentUser = null;
      return null;
    }

    client.auth.onAuthStateChange((_event, session) => {
      const next = mapSupabaseUser(session?.user ?? null);
      const changed = next?.id !== this.currentUser?.id;
      this.currentUser = next;
      if (changed) {
        onAuthChange(next);
      }
    });

    try {
      const { data } = await client.auth.getSession();
      this.currentUser = mapSupabaseUser(data.session?.user ?? null);
      // Clean OAuth code param from address bar if Supabase finished PKCE exchange
      const url = new URL(window.location.href);
      if (url.searchParams.has('code') && !url.searchParams.has('room')) {
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.pathname + (url.search || '') + (url.hash || ''));
      }
    } catch {
      this.currentUser = null;
    }

    return this.currentUser;
  }

  public async signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
    const client = getClient();
    if (!client) {
      return {
        ok: false,
        error: 'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY di Vercel.',
      };
    }

    try {
      const curUrl = new URL(window.location.href);
      const roomParam = curUrl.searchParams.get('room');
      if (roomParam) {
        try {
          sessionStorage.setItem('keystrike_pending_room', roomParam.trim().toUpperCase());
        } catch {
          // ignore storage error
        }
      }
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal membuka login Google.',
      };
    }
  }

  public async signOut(): Promise<void> {
    const client = getClient();
    this.currentUser = null;
    this.lastSyncedUserId = null;
    if (!client) return;
    try {
      await client.auth.signOut();
    } catch {
      // ignore sign-out errors
    }
  }

  /**
   * Loads the user's cloud profile and merges it non-destructively with local Guest progress.
   * Mutates `localProfile` in-place, saves to localStorage, and pushes the merged result back up.
   */
  public async loadAndMergeProfile(localProfile: PlayerProfile): Promise<{ merged: boolean; restoredFromCloud: boolean }> {
    const client = getClient();
    const user = this.currentUser;
    if (!client || !user) return { merged: false, restoredFromCloud: false };
    if (this.lastSyncedUserId === user.id) return { merged: false, restoredFromCloud: false };
    this.lastSyncedUserId = user.id;

    let restoredFromCloud = false;

    try {
      const { data, error } = await client
        .from('player_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        const row = data as CloudProfileRow;
        const cp = (row.profile_json ?? {}) as Partial<PlayerProfile>;
        const cloudProgress =
          (row.total_wins ?? 0) + (row.stages_cleared ?? 0) + (row.best_wpm ?? 0);
        const localProgress =
          localProfile.totalWins + localProfile.defeatedStages.length + localProfile.bestWpm;

        // Union unlocked costumes, defeated stages, redeemed codes, owned VIP packs, and VIP supporter status
        const mergedUnlocked = new Set<string>([
          'kaos-polos',
          ...localProfile.unlockedCostumes,
          ...(Array.isArray(cp.unlockedCostumes) ? cp.unlockedCostumes : []),
        ]);
        const mergedPacks = new Set<OwnedVipPack>([
          ...(Array.isArray(localProfile.ownedPacks) ? localProfile.ownedPacks : []),
          ...(Array.isArray(cp.ownedPacks)
            ? cp.ownedPacks.filter((pk): pk is OwnedVipPack => pk === 'mythic_vip' || pk === 'superhero_pack')
            : []),
        ]);
        const mergedSupporter = Boolean(
          localProfile.isSupporter || row.is_supporter || cp.isSupporter || mergedPacks.size > 0
        );
        // Legacy Mythic VIP fallback if supporter was set before ownedPacks existed
        if (mergedSupporter && mergedPacks.size === 0) {
          mergedPacks.add('mythic_vip');
        }
        // Also infer ownedPacks if costumes were granted directly via admin SQL
        if (SUPPORTER_COSTUME_IDS.every((id) => mergedUnlocked.has(id))) {
          mergedPacks.add('mythic_vip');
        }
        if (SUPERHERO_COSTUME_IDS.every((id) => mergedUnlocked.has(id))) {
          mergedPacks.add('superhero_pack');
        }
        if (mergedPacks.has('mythic_vip')) {
          for (const id of SUPPORTER_COSTUME_IDS) mergedUnlocked.add(id);
        }
        if (mergedPacks.has('superhero_pack')) {
          for (const id of SUPERHERO_COSTUME_IDS) mergedUnlocked.add(id);
        }
        const unlockedArr = Array.from(mergedUnlocked);

        const mergedStages = Array.from(
          new Set<number>([
            ...localProfile.defeatedStages,
            ...(Array.isArray(cp.defeatedStages) ? cp.defeatedStages.filter((n) => typeof n === 'number') : []),
          ])
        ).sort((a, b) => a - b);

        const mergedRedeemed = Array.from(
          new Set<string>([
            ...localProfile.redeemedCodes,
            ...(Array.isArray(cp.redeemedCodes) ? cp.redeemedCodes.filter((s) => typeof s === 'string') : []),
          ])
        );

        // Merge custom DIY costumes by id
        const customMap = new Map<string, CustomCostumeData>();
        if (Array.isArray(cp.customCostumes)) {
          for (const c of cp.customCostumes) {
            if (c && typeof c.id === 'string') {
              customMap.set(c.id, sanitizeCustomCostume(c, unlockedArr));
            }
          }
        }
        for (const c of localProfile.customCostumes) {
          if (c && typeof c.id === 'string') {
            customMap.set(c.id, sanitizeCustomCostume(c, unlockedArr));
          }
        }
        const mergedCustom = Array.from(customMap.values());

        localProfile.unlockedCostumes = unlockedArr;
        localProfile.defeatedStages = mergedStages;
        localProfile.redeemedCodes = mergedRedeemed;
        localProfile.ownedPacks = Array.from(mergedPacks);
        localProfile.isSupporter = mergedSupporter;
        if (mergedCustom.length > 0) {
          localProfile.customCostumes = mergedCustom;
        }

        localProfile.bestWpm = Math.max(localProfile.bestWpm, row.best_wpm ?? 0, cp.bestWpm ?? 0);
        localProfile.bestCombo = Math.max(localProfile.bestCombo, row.best_combo ?? 0, cp.bestCombo ?? 0);
        localProfile.bestEndlessWave = Math.max(
          localProfile.bestEndlessWave,
          row.best_endless_wave ?? 0,
          cp.bestEndlessWave ?? 0
        );
        localProfile.totalWins = Math.max(localProfile.totalWins, row.total_wins ?? 0, cp.totalWins ?? 0);
        localProfile.pvpWins = Math.max(localProfile.pvpWins, row.pvp_wins ?? 0, cp.pvpWins ?? 0);
        localProfile.pvpLosses = Math.max(localProfile.pvpLosses, cp.pvpLosses ?? 0);

        // Name: adopt cloud name if local is still default, or if cloud has more history
        const cloudName = (row.player_name || cp.playerName || '').trim().slice(0, 18);
        if (
          cloudName &&
          cloudName !== 'Street Fighter' &&
          (localProfile.playerName === 'Street Fighter' || cloudProgress > localProgress)
        ) {
          localProfile.playerName = cloudName;
        }

        // Adopt cloud look/equipped outfit if user signed in on a fresh device
        if (cloudProgress > localProgress) {
          if (typeof cp.skinTone === 'string') localProfile.skinTone = cp.skinTone;
          if (typeof cp.hairStyle === 'string') localProfile.hairStyle = cp.hairStyle;
          if (typeof cp.hairColor === 'string') localProfile.hairColor = cp.hairColor;
          if (cp.stance) localProfile.stance = cp.stance;
          if (
            typeof cp.equippedCostume === 'string' &&
            (unlockedArr.includes(cp.equippedCostume) ||
              localProfile.customCostumes.some((c) => c.id === cp.equippedCostume))
          ) {
            localProfile.equippedCostume = cp.equippedCostume;
          }
          if (mergedSupporter && cp.hitFxTheme) {
            localProfile.hitFxTheme = cp.hitFxTheme;
          }
          restoredFromCloud = true;
        }
      } else if (localProfile.playerName === 'Street Fighter' && user.displayName) {
        // Brand-new Google player with default name -> adopt their Google display name automatically!
        localProfile.playerName = user.displayName;
      }

      saveProfile(localProfile);
      const synced = await this.syncProfileNow(localProfile);
      if (!synced) {
        this.lastSyncedUserId = null;
      }
      return { merged: true, restoredFromCloud };
    } catch {
      this.lastSyncedUserId = null;
      return { merged: false, restoredFromCloud: false };
    }
  }

  /**
   * Debounced background sync to Supabase (call freely on profile updates / match completions).
   */
  public scheduleSync(profile: PlayerProfile, delayMs = 600): void {
    if (!this.currentUser || !getClient()) return;
    window.clearTimeout(this.syncTimer);
    this.syncTimer = window.setTimeout(() => {
      void this.syncProfileNow(profile);
    }, delayMs);
  }

  public async syncProfileNow(profile: PlayerProfile): Promise<boolean> {
    const client = getClient();
    const user = this.currentUser;
    if (!client || !user) return false;
    window.clearTimeout(this.syncTimer);

    const outfit = getCostumeById(profile.equippedCostume, profile.customCostumes);
    const maxStages = Math.max(20, STREET_LADDER.length);
    const stats = {
      bestWpm: Math.min(260, Math.max(0, Math.round(profile.bestWpm))),
      bestCombo: Math.min(500, Math.max(0, Math.round(profile.bestCombo))),
      stagesCleared: Math.min(maxStages, Math.max(0, profile.defeatedStages.length)),
      bestEndlessWave: Math.min(999, Math.max(0, Math.round(profile.bestEndlessWave))),
      pvpWins: Math.max(0, Math.round(profile.pvpWins)),
      totalWins: Math.max(0, Math.round(profile.totalWins)),
    };

    try {
      const { error } = await client.from('player_profiles').upsert(
        {
          user_id: user.id,
          player_name: (profile.playerName || user.displayName || 'Street Fighter').trim().slice(0, 18),
          avatar_url: user.avatarUrl,
          outfit_name: outfit.name.slice(0, 42),
          best_wpm: stats.bestWpm,
          best_combo: stats.bestCombo,
          stages_cleared: stats.stagesCleared,
          best_endless_wave: stats.bestEndlessWave,
          pvp_wins: stats.pvpWins,
          total_wins: stats.totalWins,
          power_score: computePowerScore(stats),
          is_supporter: Boolean(profile.isSupporter),
          profile_json: profile,
        },
        { onConflict: 'user_id' }
      );
      if (error) {
        console.warn('[KEYSTRIKE Cloud] Profile sync failed:', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('[KEYSTRIKE Cloud] Profile sync exception:', err);
      return false;
    }
  }

  /**
   * Fetches the real-player World Top 100 from Supabase via safe public RPC.
   */
  public async fetchGlobalLeaderboard(
    sort: LeaderboardSort = 'power',
    limit = 100
  ): Promise<GlobalLeaderboardResult> {
    const client = getClient();
    if (!client) {
      return {
        ok: false,
        configured: false,
        entries: [],
      };
    }

    try {
      const { data, error } = await client.rpc('get_global_leaderboard', {
        sort_by: sort,
        max_rows: limit,
      });

      if (error) {
        return {
          ok: false,
          configured: true,
          entries: [],
          error: error.message,
        };
      }

      const rows = (Array.isArray(data) ? data : []) as CloudProfileRow[];
      const myId = this.currentUser?.id ?? null;

      const entries: LeaderboardEntry[] = rows.map((row) => {
        const outfitLower = (row.outfit_name || '').trim().toLowerCase();
        const inferredHero = HERO_OUTFIT_NAMES.has(outfitLower);
        const hasHero = typeof row.has_hero === 'boolean' ? row.has_hero : inferredHero;
        const hasMythic =
          typeof row.has_mythic === 'boolean'
            ? row.has_mythic
            : Boolean(row.is_supporter) && !inferredHero;
        return {
          id: row.user_id,
          name: row.player_name || 'Street Fighter',
          tag: myId && row.user_id === myId ? 'YOU' : 'WORLD',
          avatarUrl: row.avatar_url ?? undefined,
          bestWpm: row.best_wpm ?? 0,
          bestCombo: row.best_combo ?? 0,
          stagesCleared: row.stages_cleared ?? 0,
          bestEndlessWave: row.best_endless_wave ?? 0,
          pvpWins: row.pvp_wins ?? 0,
          totalWins: row.total_wins ?? 0,
          powerScore: row.power_score ?? 0,
          outfitName: row.outfit_name || 'Kaos Polos',
          isSupporter: Boolean(row.is_supporter || hasMythic || hasHero),
          hasMythic,
          hasHero,
          updatedAt: Date.parse(row.updated_at) || Date.now(),
        };
      });

      return {
        ok: true,
        configured: true,
        entries,
      };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        entries: [],
        error: err instanceof Error ? err.message : 'Gagal memuat World Leaderboard.',
      };
    }
  }
}

export const cloudService = new CloudService();
