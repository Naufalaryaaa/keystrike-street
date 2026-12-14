import { PlayerProfile } from './persistence';
import { SUPERHERO_COSTUME_IDS, SUPPORTER_COSTUME_IDS } from '../data/monetization';

export interface LeaderboardEntry {
  id: string;
  name: string;
  tag: 'YOU' | 'FRIEND' | 'RIVAL' | 'WORLD';
  avatarUrl?: string;
  bestWpm: number;
  bestCombo: number;
  stagesCleared: number;
  bestEndlessWave: number;
  pvpWins: number;
  totalWins: number;
  powerScore: number;
  outfitName: string;
  isSupporter?: boolean;
  hasMythic?: boolean;
  hasHero?: boolean;
  updatedAt: number;
}

export type LeaderboardSort = 'power' | 'wpm' | 'pvp' | 'endless';

const LEADERBOARD_KEY = 'keystrike_street_leaderboard_v1';

export function computePowerScore(e: {
  bestWpm: number;
  bestCombo: number;
  stagesCleared: number;
  bestEndlessWave: number;
  pvpWins: number;
  totalWins: number;
}): number {
  return Math.round(
    e.bestWpm * 14 +
      e.bestCombo * 28 +
      e.stagesCleared * 185 +
      e.bestEndlessWave * 145 +
      e.pvpWins * 280 +
      e.totalWins * 60
  );
}

const SEEDED_RIVALS: LeaderboardEntry[] = (
  [
    {
      id: 'rival-darma',
      name: 'Darma "Raja Blok"',
      tag: 'RIVAL',
      bestWpm: 94,
      bestCombo: 34,
      stagesCleared: 10,
      bestEndlessWave: 14,
      pvpWins: 18,
      totalWins: 42,
      powerScore: 0,
      outfitName: 'King of the Block Coat',
      updatedAt: 1,
    },
    {
      id: 'rival-kaito',
      name: 'Kaito "Neon"',
      tag: 'RIVAL',
      bestWpm: 88,
      bestCombo: 29,
      stagesCleared: 9,
      bestEndlessWave: 11,
      pvpWins: 14,
      totalWins: 31,
      powerScore: 0,
      outfitName: 'Neo Jakarta Cyber Jacket',
      updatedAt: 1,
    },
    {
      id: 'rival-hendra',
      name: 'Hendra "Naga Putih"',
      tag: 'RIVAL',
      bestWpm: 81,
      bestCombo: 26,
      stagesCleared: 9,
      bestEndlessWave: 10,
      pvpWins: 11,
      totalWins: 27,
      powerScore: 0,
      outfitName: 'Dragon White Boss Suit',
      updatedAt: 1,
    },
    {
      id: 'rival-guntur',
      name: 'Guntur "Bayangan"',
      tag: 'RIVAL',
      bestWpm: 74,
      bestCombo: 22,
      stagesCleared: 7,
      bestEndlessWave: 8,
      pvpWins: 8,
      totalWins: 19,
      powerScore: 0,
      outfitName: 'Pangsi Silat Hitam',
      updatedAt: 1,
    },
    {
      id: 'rival-marco',
      name: 'Marco "Besi"',
      tag: 'RIVAL',
      bestWpm: 68,
      bestCombo: 18,
      stagesCleared: 6,
      bestEndlessWave: 7,
      pvpWins: 6,
      totalWins: 16,
      powerScore: 0,
      outfitName: 'Midnight Biker Leather',
      updatedAt: 1,
    },
    {
      id: 'rival-raka',
      name: 'Raka "Jab"',
      tag: 'RIVAL',
      bestWpm: 61,
      bestCombo: 15,
      stagesCleared: 4,
      bestEndlessWave: 5,
      pvpWins: 4,
      totalWins: 11,
      powerScore: 0,
      outfitName: 'Underground Boxing Cut-Off',
      updatedAt: 1,
    },
    {
      id: 'rival-joko',
      name: 'Joko "Kilat Ojol"',
      tag: 'RIVAL',
      bestWpm: 52,
      bestCombo: 12,
      stagesCleared: 3,
      bestEndlessWave: 4,
      pvpWins: 2,
      totalWins: 7,
      powerScore: 0,
      outfitName: 'Jaket Ojol',
      updatedAt: 1,
    },
  ] as LeaderboardEntry[]
).map((r) => ({ ...r, powerScore: computePowerScore(r) }));

export function profileToLeaderboardEntry(profile: PlayerProfile, outfitName: string): LeaderboardEntry {
  const base = {
    bestWpm: profile.bestWpm,
    bestCombo: profile.bestCombo,
    stagesCleared: profile.defeatedStages.length,
    bestEndlessWave: profile.bestEndlessWave,
    pvpWins: profile.pvpWins,
    totalWins: profile.totalWins,
  };
  const hasHero =
    profile.ownedPacks.includes('superhero_pack') ||
    SUPERHERO_COSTUME_IDS.every((id) => profile.unlockedCostumes.includes(id));
  const hasMythic =
    profile.ownedPacks.includes('mythic_vip') ||
    SUPPORTER_COSTUME_IDS.every((id) => profile.unlockedCostumes.includes(id)) ||
    (profile.isSupporter && !hasHero);
  return {
    id: 'local-player',
    name: profile.playerName || 'Street Fighter',
    tag: 'YOU',
    ...base,
    powerScore: computePowerScore(base),
    outfitName,
    isSupporter: profile.isSupporter,
    hasMythic,
    hasHero,
    updatedAt: Date.now(),
  };
}

function loadSavedFriends(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertFriendLeaderboardEntry(entry: LeaderboardEntry): void {
  const friends = loadSavedFriends();
  const normalized: LeaderboardEntry = {
    ...entry,
    id: entry.id === 'local-player' ? `friend-${entry.name.toLowerCase().replace(/[^a-z0-9]/g, '')}` : entry.id,
    tag: 'FRIEND',
    powerScore: computePowerScore(entry),
    updatedAt: Date.now(),
  };
  const idx = friends.findIndex((f) => f.id === normalized.id || f.name.toLowerCase() === normalized.name.toLowerCase());
  if (idx >= 0) friends[idx] = normalized;
  else friends.push(normalized);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(friends.slice(0, 40)));
  } catch {
    // ignore storage errors
  }
}

export function getLeaderboard(
  profile: PlayerProfile,
  outfitName: string,
  sort: LeaderboardSort = 'power'
): LeaderboardEntry[] {
  const self = profileToLeaderboardEntry(profile, outfitName);
  const friends = loadSavedFriends();
  const all = [self, ...friends, ...SEEDED_RIVALS];

  all.sort((a, b) => {
    if (sort === 'wpm') return b.bestWpm - a.bestWpm || b.powerScore - a.powerScore;
    if (sort === 'pvp') return b.pvpWins - a.pvpWins || b.bestWpm - a.bestWpm;
    if (sort === 'endless') return b.bestEndlessWave - a.bestEndlessWave || b.bestWpm - a.bestWpm;
    return b.powerScore - a.powerScore || b.bestWpm - a.bestWpm;
  });

  return all;
}
