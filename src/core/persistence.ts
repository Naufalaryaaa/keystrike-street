import { WordLang } from '../data/words';
import { ArenaId, TimeOfDay, WeatherMode } from '../data/stages';
import { CustomCostumeData, createDefaultCustomCostume, sanitizeCustomCostume } from '../data/costumes';
import {
  HitFxTheme,
  OwnedVipPack,
  RedeemReward,
  SUPERHERO_COSTUME_IDS,
  SUPPORTER_COSTUME_IDS,
} from '../data/monetization';
import { HairStyleId } from '../fighters/HairStyles';
import { FighterStance } from '../fighters/FighterRig';
import type { UiLang } from './i18n';

export type AudioMode = 'adaptive' | 'pure';
export type GraphicsQuality = 'fast' | 'balanced' | 'high';
export type CameraStyle = 'brawler' | 'side';
export type FontTheme = 'arcade' | 'manga' | 'impact' | 'retro' | 'editorial' | 'clean';

export const FONT_THEME_OPTIONS: { id: FontTheme; label: string; sampleFont: string }[] = [
  { id: 'arcade', label: 'Arcade', sampleFont: "'Chakra Petch', sans-serif" },
  { id: 'manga', label: 'Comic', sampleFont: "'Bangers', cursive" },
  { id: 'impact', label: 'Heavy', sampleFont: "'Anton', sans-serif" },
  { id: 'retro', label: 'Retro', sampleFont: "'Russo One', sans-serif" },
  { id: 'editorial', label: 'Poster', sampleFont: "'Bebas Neue', sans-serif" },
  { id: 'clean', label: 'Modern', sampleFont: "'Syne', sans-serif" },
];

export interface PlayerProfile {
  playerName: string;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  stance: FighterStance;
  unlockedCostumes: string[];
  equippedCostume: string;
  customCostumes: CustomCostumeData[];
  bestWpm: number;
  bestCombo: number;
  bestEndlessWave: number;
  totalWins: number;
  pvpWins: number;
  pvpLosses: number;
  defeatedStages: number[];
  lang: WordLang;
  uiLang: UiLang;
  preferredTime: TimeOfDay;
  preferredArena: ArenaId;
  weather: WeatherMode;
  fontTheme: FontTheme;
  hitFxTheme: HitFxTheme;
  isSupporter: boolean;
  ownedPacks: OwnedVipPack[];
  redeemedCodes: string[];
  audioMode: AudioMode;
  graphicsQuality: GraphicsQuality;
  graphicsLockedByUser: boolean;
  cameraStyle: CameraStyle;
  showFps: boolean;
  showBlood: boolean;
  showAura: boolean;
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
}

const STORAGE_KEY = 'keystrike_street_profile_v3';

const DEFAULT_PROFILE: PlayerProfile = {
  playerName: 'Street Fighter',
  skinTone: '#c89570',
  hairStyle: 'swept',
  hairColor: '#15161b',
  stance: 'boxer',
  unlockedCostumes: ['kaos-polos'],
  equippedCostume: 'kaos-polos',
  customCostumes: [createDefaultCustomCostume()],
  bestWpm: 0,
  bestCombo: 0,
  bestEndlessWave: 0,
  totalWins: 0,
  pvpWins: 0,
  pvpLosses: 0,
  defeatedStages: [],
  lang: 'id',
  uiLang: 'id',
  preferredTime: 'dusk',
  preferredArena: 'pasar-malam',
  weather: 'clear',
  fontTheme: 'arcade',
  hitFxTheme: 'classic',
  isSupporter: false,
  ownedPacks: [],
  redeemedCodes: [],
  audioMode: 'adaptive',
  graphicsQuality: 'balanced',
  graphicsLockedByUser: false,
  cameraStyle: 'brawler',
  showFps: true,
  showBlood: true,
  showAura: true,
  masterVolume: 0.8,
  sfxVolume: 0.9,
  ambienceVolume: 0.5,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem('keystrike_street_profile_v2') ??
      localStorage.getItem('keystrike_street_profile_v1');
    if (!raw) {
      return {
        ...DEFAULT_PROFILE,
        unlockedCostumes: [...DEFAULT_PROFILE.unlockedCostumes],
        customCostumes: [createDefaultCustomCostume()],
        defeatedStages: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const baseUnlocked = Array.isArray(parsed.unlockedCostumes)
      ? ['kaos-polos', ...parsed.unlockedCostumes]
      : ['kaos-polos'];
    const parsedPacks = Array.isArray(parsed.ownedPacks)
      ? parsed.ownedPacks.filter((pk): pk is OwnedVipPack => pk === 'mythic_vip' || pk === 'superhero_pack')
      : [];
    // Backward compat for legacy Mythic VIP holders before ownedPacks existed
    if (parsed.isSupporter && parsedPacks.length === 0) {
      const hasAnyHero = SUPERHERO_COSTUME_IDS.some((id) => baseUnlocked.includes(id));
      if (!hasAnyHero) parsedPacks.push('mythic_vip');
      else parsedPacks.push('superhero_pack');
    }
    if (parsedPacks.includes('mythic_vip')) {
      baseUnlocked.push(...SUPPORTER_COSTUME_IDS);
    }
    if (parsedPacks.includes('superhero_pack')) {
      baseUnlocked.push(...SUPERHERO_COSTUME_IDS);
    }
    const ownedPacks = Array.from(new Set<OwnedVipPack>(parsedPacks));
    const unlocked = Array.from(new Set(baseUnlocked));
    const rawCustomCostumes: CustomCostumeData[] =
      Array.isArray(parsed.customCostumes) && parsed.customCostumes.length > 0
        ? parsed.customCostumes
        : [createDefaultCustomCostume()];
    const customCostumes = rawCustomCostumes.map((c) => sanitizeCustomCostume(c, unlocked));
    const customIds = customCostumes.map((c) => c.id);
    const validEquipped =
      typeof parsed.equippedCostume === 'string' &&
      (unlocked.includes(parsed.equippedCostume) || customIds.includes(parsed.equippedCostume))
        ? parsed.equippedCostume
        : 'kaos-polos';

    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName.trim().slice(0, 18)
          : 'Street Fighter',
      skinTone: typeof parsed.skinTone === 'string' ? parsed.skinTone : '#c89570',
      hairStyle: (parsed.hairStyle as HairStyleId) || 'swept',
      hairColor: typeof parsed.hairColor === 'string' ? parsed.hairColor : '#15161b',
      stance:
        parsed.stance === 'silat' ||
        parsed.stance === 'brawler' ||
        parsed.stance === 'boxer' ||
        parsed.stance === 'muaythai' ||
        parsed.stance === 'karate' ||
        parsed.stance === 'kickboxer' ||
        parsed.stance === 'wingchun'
          ? parsed.stance
          : 'boxer',
      unlockedCostumes: unlocked,
      equippedCostume: validEquipped,
      customCostumes,
      bestWpm: typeof parsed.bestWpm === 'number' ? parsed.bestWpm : 0,
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
      bestEndlessWave: typeof parsed.bestEndlessWave === 'number' ? parsed.bestEndlessWave : 0,
      totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
      pvpWins: typeof parsed.pvpWins === 'number' ? parsed.pvpWins : 0,
      pvpLosses: typeof parsed.pvpLosses === 'number' ? parsed.pvpLosses : 0,
      defeatedStages: Array.isArray(parsed.defeatedStages) ? parsed.defeatedStages : [],
      lang: parsed.lang === 'en' ? 'en' : 'id',
      uiLang: parsed.uiLang === 'en' ? 'en' : 'id',
      preferredTime:
        parsed.preferredTime === 'day' || parsed.preferredTime === 'dusk' || parsed.preferredTime === 'night'
          ? parsed.preferredTime
          : 'dusk',
      preferredArena:
        parsed.preferredArena === 'gang-ruko' || parsed.preferredArena === 'pasar-malam'
          ? parsed.preferredArena
          : 'pasar-malam',
      weather:
        parsed.weather === 'clear' || parsed.weather === 'rain' || parsed.weather === 'storm'
          ? parsed.weather
          : 'clear',
      fontTheme:
        parsed.fontTheme === 'arcade' ||
        parsed.fontTheme === 'manga' ||
        parsed.fontTheme === 'impact' ||
        parsed.fontTheme === 'retro' ||
        parsed.fontTheme === 'editorial' ||
        parsed.fontTheme === 'clean'
          ? parsed.fontTheme
          : 'arcade',
      hitFxTheme:
        (parsed.isSupporter || ownedPacks.length > 0) &&
        (parsed.hitFxTheme === 'gold' ||
          parsed.hitFxTheme === 'neon' ||
          parsed.hitFxTheme === 'crimson' ||
          (ownedPacks.includes('superhero_pack') &&
            (parsed.hitFxTheme === 'repulsor' ||
              parsed.hitFxTheme === 'web_zap' ||
              parsed.hitFxTheme === 'shield_clang')))
          ? parsed.hitFxTheme
          : 'classic',
      isSupporter: Boolean(parsed.isSupporter || ownedPacks.length > 0),
      ownedPacks,
      redeemedCodes: Array.isArray(parsed.redeemedCodes)
        ? parsed.redeemedCodes.filter((c): c is string => typeof c === 'string')
        : [],
      audioMode: parsed.audioMode === 'pure' ? 'pure' : 'adaptive',
      graphicsQuality:
        parsed.graphicsQuality === 'fast' ||
        parsed.graphicsQuality === 'balanced' ||
        parsed.graphicsQuality === 'high'
          ? parsed.graphicsQuality
          : 'balanced',
      graphicsLockedByUser: Boolean(parsed.graphicsLockedByUser),
      cameraStyle: parsed.cameraStyle === 'side' ? 'side' : 'brawler',
      showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : true,
      showBlood: typeof parsed.showBlood === 'boolean' ? parsed.showBlood : true,
      showAura: typeof parsed.showAura === 'boolean' ? parsed.showAura : true,
      masterVolume:
        typeof parsed.masterVolume === 'number' ? Math.max(0, Math.min(1, parsed.masterVolume)) : 0.8,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.9,
      ambienceVolume:
        typeof parsed.ambienceVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.ambienceVolume))
          : 0.5,
    };
  } catch {
    return {
      ...DEFAULT_PROFILE,
      unlockedCostumes: ['kaos-polos'],
      customCostumes: [createDefaultCustomCostume()],
      defeatedStages: [],
    };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function applyRedeemReward(profile: PlayerProfile, reward: RedeemReward): string[] {
  const newlyUnlocked: string[] = [];
  for (const id of reward.costumeIds) {
    if (!profile.unlockedCostumes.includes(id)) {
      profile.unlockedCostumes.push(id);
      newlyUnlocked.push(id);
    }
  }
  if (reward.grantsSupporter) {
    profile.isSupporter = true;
  }
  if (reward.packIds) {
    for (const pk of reward.packIds) {
      if (!profile.ownedPacks.includes(pk)) {
        profile.ownedPacks.push(pk);
      }
    }
  }
  if (!profile.redeemedCodes.includes(reward.codeHash)) {
    profile.redeemedCodes.push(reward.codeHash);
  }
  saveProfile(profile);
  return newlyUnlocked;
}

export interface MatchOutcome {
  won: boolean;
  stageIndex: number;
  timeOfDay: TimeOfDay;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  perfectParries: number;
  lostARound: boolean;
  endlessWave?: number;
  isPvp?: boolean;
}

export function evaluateMilestones(profile: PlayerProfile, outcome: MatchOutcome): string[] {
  const newlyUnlocked: string[] = [];
  const unlock = (id: string) => {
    if (!profile.unlockedCostumes.includes(id)) {
      profile.unlockedCostumes.push(id);
      newlyUnlocked.push(id);
    }
  };

  if (outcome.wpm > profile.bestWpm) profile.bestWpm = Math.round(outcome.wpm);
  if (outcome.maxCombo > profile.bestCombo) profile.bestCombo = outcome.maxCombo;
  if (outcome.endlessWave !== undefined && outcome.endlessWave > profile.bestEndlessWave) {
    profile.bestEndlessWave = outcome.endlessWave;
  }

  if (outcome.isPvp) {
    if (outcome.won) profile.pvpWins += 1;
    else profile.pvpLosses += 1;
  }

  if (outcome.won) {
    profile.totalWins += 1;
    if (!outcome.isPvp && outcome.endlessWave === undefined && !profile.defeatedStages.includes(outcome.stageIndex)) {
      profile.defeatedStages.push(outcome.stageIndex);
    }

    if (profile.totalWins >= 1) unlock('jaket-ojol');
    if (profile.totalWins >= 3) unlock('mechanic-bengkel');
    if (outcome.wpm >= 45) unlock('backstreet-hoodie');
    if (outcome.accuracy >= 94) unlock('batik-jalanan');
    if (outcome.timeOfDay === 'night' && !outcome.lostARound) unlock('midnight-biker');
    if (outcome.accuracy >= 98) unlock('techwear-parka');

    // 20-Stage Ladder Costume Unlocks
    if (!outcome.isPvp && outcome.endlessWave === undefined) {
      if (outcome.stageIndex >= 1) unlock('street-jersey');
      if (outcome.stageIndex >= 2) unlock('boxing-cutoff');
      if (outcome.stageIndex >= 3) unlock('varsity-gang');
      if (outcome.stageIndex >= 4) unlock('tracksuit-street');
      if (outcome.stageIndex >= 5) unlock('muay-thai');
      if (outcome.stageIndex >= 6) unlock('midnight-biker');
      if (outcome.stageIndex >= 7) unlock('cyber-ronin');
      if (outcome.stageIndex >= 8) unlock('yakuza-suit');
      if (outcome.stageIndex >= 9) unlock('king-block-coat');
      if (outcome.stageIndex >= 10) unlock('kang-bakso');
      if (outcome.stageIndex >= 11) unlock('sultan-sarung');
      if (outcome.stageIndex >= 12) unlock('pawang-hujan');
      if (outcome.stageIndex >= 13) unlock('kucing-oyen');
      if (outcome.stageIndex >= 14) unlock('komandan-hansip');
      if (outcome.stageIndex >= 15) unlock('kang-parkir');
      if (outcome.stageIndex >= 16) unlock('pendekar-kopi');
      if (outcome.stageIndex >= 17) unlock('pocong-gaul');
      if (outcome.stageIndex >= 18) unlock('koki-warteg');
      if (outcome.stageIndex >= 19) unlock('raja-pasar-malam');
    }
  }

  if (outcome.maxCombo >= 10) unlock('denim-tongkrongan');
  if (outcome.maxCombo >= 18) unlock('punk-vest');
  if (outcome.perfectParries >= 3) unlock('pangsi-silat');
  if (outcome.wpm >= 85) unlock('king-block-coat');

  // Ultra-Rare Grandmaster Prestige Costume: Sovereign 24K (Full Emas) — Skill-Only!
  if (
    profile.defeatedStages.length >= 10 &&
    profile.bestWpm >= 80 &&
    profile.bestCombo >= 15 &&
    profile.bestEndlessWave >= 10
  ) {
    unlock('sovereign-gold-24k');
  }

  saveProfile(profile);
  return newlyUnlocked;
}

export function getGoldPrestigeProgress(profile: PlayerProfile, uiLang: UiLang = 'id'): string {
  const stg = `${profile.defeatedStages.length}/10 ${uiLang === 'id' ? 'Stage' : 'Stages'}`;
  const wpm = `${profile.bestWpm}/80 WPM`;
  const cmb = `${profile.bestCombo}/15 ${uiLang === 'id' ? 'Kombo' : 'Combo'}`;
  const end = `${profile.bestEndlessWave}/10 Endless`;
  return `${stg} • ${wpm} • ${cmb} • ${end}`;
}
