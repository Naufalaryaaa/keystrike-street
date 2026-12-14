import * as THREE from 'three';
import './styles.css';
import {
  type CostumeDefinition,
  CustomCostumeData,
  customDataToCostume,
  getCostumeById,
  sanitizeCustomCostume,
} from './data/costumes';
import {
  ArenaId,
  createPvpOpponentStage,
  GameMode,
  OpponentStage,
  STREET_LADDER,
  TimeOfDay,
  WeatherMode,
} from './data/stages';
import { WordLang } from './data/words';
import { HitFxTheme, verifyRedeemCode } from './data/monetization';
import {
  applyRedeemReward,
  AudioMode,
  CameraStyle,
  evaluateMilestones,
  FontTheme,
  GraphicsQuality,
  loadProfile,
  saveProfile,
} from './core/persistence';
import {
  profileToLeaderboardEntry,
  upsertFriendLeaderboardEntry,
} from './core/leaderboard';
import { cloudService, CloudUser } from './core/cloudService';
import { getCostumeCopy, type UiLang } from './core/i18n';
import { StreetStage, type KoCinematicTier } from './world/StreetStage';
import { StreetParticles } from './world/Particles';
import { FighterAnimState, FighterRig, isKoAnimState } from './fighters/FighterRig';
import { TypingCombatEngine } from './combat/TypingCombatEngine';
import { StreetAudio } from './audio/StreetAudio';
import { CameraRig } from './core/CameraRig';
import { GameUI } from './ui/GameUI';
import { OnlinePvpManager, PvpFighterPayload } from './net/OnlinePvpManager';

const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;
const hitVignette = document.getElementById('hit-vignette') as HTMLElement;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const cameraRig = new CameraRig(canvas);
const stage = new StreetStage(scene, renderer);
const particles = new StreetParticles(scene);
const audio = new StreetAudio();
const combat = new TypingCombatEngine();
const pvp = new OnlinePvpManager();

const profile = loadProfile();

function applyGraphicsQuality(quality: GraphicsQuality): void {
  const nativeDpr = window.devicePixelRatio || 1;
  if (quality === 'fast') {
    renderer.setPixelRatio(Math.min(nativeDpr, 0.85));
    renderer.shadowMap.enabled = false;
    stage.setShadowSettings(false, 512);
    stage.setCrowdDensity('medium');
    particles.setDensity(0.4);
  } else if (quality === 'balanced') {
    renderer.setPixelRatio(Math.min(nativeDpr, 1.0));
    renderer.shadowMap.enabled = true;
    stage.setShadowSettings(true, 512);
    stage.setCrowdDensity('full');
    particles.setDensity(0.75);
  } else {
    renderer.setPixelRatio(Math.min(nativeDpr, 1.2));
    renderer.shadowMap.enabled = true;
    stage.setShadowSettings(true, 1024);
    stage.setCrowdDensity('full');
    particles.setDensity(1.0);
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function applyWeather(weather: WeatherMode): void {
  stage.setWeather(weather);
  particles.setWeather(weather);
  audio.setWeather(weather);
}

function applyFontTheme(font: FontTheme): void {
  document.documentElement.dataset.font = font;
}

stage.onLightningFlash = () => {
  audio.playDistantThunder();
};

applyGraphicsQuality(profile.graphicsQuality);
applyFontTheme(profile.fontTheme);
cameraRig.setStyle(profile.cameraStyle);
stage.setArena(profile.preferredArena);
stage.setTimeOfDay(profile.preferredTime);
particles.setTimeOfDay(profile.preferredTime);
particles.setShowBlood(profile.showBlood);
particles.setHitFxTheme(profile.hitFxTheme);
audio.setHitFxTheme(profile.hitFxTheme);
audio.setTimeOfDay(profile.preferredTime);
applyWeather(profile.weather);
audio.setAudioMode(profile.audioMode);
audio.setVolumes(profile.masterVolume, profile.sfxVolume, profile.ambienceVolume);
combat.setLanguage(profile.lang);
combat.setPreferredTime(profile.preferredTime);

function getEquippedCostume() {
  return getCostumeById(profile.equippedCostume, profile.customCostumes);
}

function buildLocalPvpPayload(): PvpFighterPayload {
  const outfit = getEquippedCostume();
  return {
    name: profile.playerName,
    skinTone: profile.skinTone,
    hairStyle: profile.hairStyle,
    hairColor: profile.hairColor,
    stance: profile.stance,
    costume: outfit,
    leaderboard: profileToLeaderboardEntry(profile, outfit.name),
  };
}

const playerFighter = new FighterRig({
  side: 'left',
  costume: getEquippedCostume(),
  skinTone: profile.skinTone,
  hairStyle: profile.hairStyle,
  hairColor: profile.hairColor,
  stance: profile.stance,
});
playerFighter.setBaseX(-0.78);
playerFighter.setShowAura(profile.showAura);
particles.setActiveVipSet(getEquippedCostume().extras.vipSet ?? null);
scene.add(playerFighter.root);

function handleFighterGroundSlam(worldX: number, intensity: number): void {
  particles.emitKoGroundSlam(worldX, 0, intensity);
  audio.playGroundSlam(intensity);
  stage.addPuddleRipple(worldX, 0, Math.min(1.2, intensity));
  cameraRig.addTrauma(0.42 * intensity);
  stage.exciteCrowd(1.0);
  if (intensity >= 1.0) {
    stage.triggerShutterRattle(worldX, 0.9);
  }
}

playerFighter.onGroundSlam = handleFighterGroundSlam;

let enemyFighter = createEnemyFighter(STREET_LADDER[0]);
scene.add(enemyFighter.root);

function createEnemyFighter(op: OpponentStage, customPvpPayload?: PvpFighterPayload): FighterRig {
  const stance =
    customPvpPayload?.stance ??
    op.stance ??
    (op.gimmick === 'silat' ? 'silat' : op.gimmick === 'brawler' ? 'brawler' : 'boxer');
  const rig = new FighterRig({
    side: 'right',
    costume: customPvpPayload?.costume ?? getCostumeById(op.costumeId),
    skinTone: customPvpPayload?.skinTone ?? op.skinTone,
    hairStyle: customPvpPayload?.hairStyle ?? op.hairStyle,
    hairColor: customPvpPayload?.hairColor ?? op.hairColor,
    heightScale: op.heightScale,
    buildScale: op.buildScale,
    stance,
  });
  rig.setBaseX(0.78);
  rig.onGroundSlam = handleFighterGroundSlam;
  return rig;
}

function swapEnemyFighter(op: OpponentStage, customPvpPayload?: PvpFighterPayload): void {
  scene.remove(enemyFighter.root);
  enemyFighter = createEnemyFighter(op, customPvpPayload);
  scene.add(enemyFighter.root);
}

let hitStopTimer = 0;
let slowMoTimer = 0;
let slowMoDuration = 1.0;
let slowMoMinScale = 1.0;
let breathTimer = 0;
let currentMode: GameMode = 'ladder';
let currentStageIndex = 0;
let lastResultSnapshot = combat.getSnapshot();
let hitFlashTimeout = 0;
let victoryDelayTimeout = 0;
let resultModalTimeout = 0;
let activePvpOpponent: PvpFighterPayload | null = null;
let pvpRoundsToWin: 1 | 2 | 3 | 4 = 2;
let pendingKoEvent: {
  playerWonRound: boolean;
  matchOver: boolean;
  playerWonMatch: boolean;
} | null = null;

const lightStrikes: FighterAnimState[] = [
  'jab',
  'cross',
  'elbow',
  'lowkick',
  'uppercut',
  'body_hook',
  'front_kick',
  'backfist',
  'spinning_backfist',
  'spinning_elbow',
];
const heavyStrikes: FighterAnimState[] = [
  'hook',
  'roundhouse',
  'overhand',
  'knee_strike',
  'spin_kick',
  'spinning_back_kick',
  'spinning_elbow',
  'spinning_backfist',
  'superman_punch',
  'axe_kick',
  'flying_knee',
  'uppercut',
];
const finisherStrikes: FighterAnimState[] = [
  'hurricane_kick',
  'flying_knee',
  'spinning_back_kick',
  'spinning_elbow',
  'superman_punch',
  'axe_kick',
  'dragon_upper',
  'spin_kick',
  'overhand',
];
const weaponLightStrikes: FighterAnimState[] = [
  'weapon_slash',
  'weapon_bonk',
  'front_kick',
  'weapon_slash',
  'lowkick',
];
const weaponHeavyStrikes: FighterAnimState[] = [
  'weapon_bonk',
  'weapon_slash',
  'weapon_whip',
  'weapon_bonk',
  'roundhouse',
];
const weaponFinisherStrikes: FighterAnimState[] = [
  'weapon_whip',
  'weapon_bonk',
  'weapon_slash',
];
const parryMoves: FighterAnimState[] = ['parry', 'parry_low'];
const koAnims: FighterAnimState[] = ['ko_launch', 'ko_spin', 'ko_crumple', 'ko_skid'];
const victoryPoses: FighterAnimState[] = ['victory', 'victory_roar', 'victory_brush'];

let lastPlayerStrike: FighterAnimState = 'jab';
let lastEnemyStrike: FighterAnimState = 'hook';
let lastParryMove: FighterAnimState = 'parry';
let lastKoAnim: FighterAnimState = 'ko';
let lastVictoryPose: FighterAnimState = 'victory';
let lastKillingBlow: FighterAnimState = 'cross';

function pickVariedAnim(pool: FighterAnimState[], avoid: FighterAnimState): FighterAnimState {
  if (pool.length <= 1) return pool[0];
  const candidates = pool.filter((a) => a !== avoid);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function getMatchedReaction(attack: FighterAnimState, heavy: boolean): FighterAnimState {
  if (heavy) {
    if (
      attack === 'hook' ||
      attack === 'backfist' ||
      attack === 'spinning_backfist' ||
      attack === 'spinning_elbow' ||
      attack === 'roundhouse' ||
      attack === 'spin_kick' ||
      attack === 'hurricane_kick' ||
      attack === 'overhand'
    ) {
      return 'stagger_spin';
    }
    return 'stagger';
  }
  if (
    attack === 'body_hook' ||
    attack === 'front_kick' ||
    attack === 'spinning_back_kick' ||
    attack === 'knee_strike' ||
    attack === 'flying_knee' ||
    attack === 'lowkick'
  ) {
    return 'hit_gut';
  }
  if (
    attack === 'hook' ||
    attack === 'backfist' ||
    attack === 'spinning_backfist' ||
    attack === 'spinning_elbow' ||
    attack === 'roundhouse' ||
    attack === 'spin_kick' ||
    attack === 'hurricane_kick'
  ) {
    return 'hit_side';
  }
  return 'hit';
}

function pickDramaticKoAnim(killingBlow: FighterAnimState): FighterAnimState {
  let preferred: FighterAnimState;
  if (
    killingBlow === 'dragon_upper' ||
    killingBlow === 'flying_knee' ||
    killingBlow === 'uppercut' ||
    killingBlow === 'overhand' ||
    killingBlow === 'superman_punch'
  ) {
    preferred = 'ko_launch';
  } else if (
    killingBlow === 'spin_kick' ||
    killingBlow === 'hurricane_kick' ||
    killingBlow === 'spinning_elbow' ||
    killingBlow === 'spinning_backfist' ||
    killingBlow === 'roundhouse' ||
    killingBlow === 'hook' ||
    killingBlow === 'backfist'
  ) {
    preferred = 'ko_spin';
  } else if (
    killingBlow === 'axe_kick' ||
    killingBlow === 'knee_strike' ||
    killingBlow === 'body_hook' ||
    killingBlow === 'front_kick' ||
    killingBlow === 'lowkick'
  ) {
    preferred = 'ko_crumple';
  } else {
    // Includes spinning_back_kick, cross, jab -> blasted straight backward across the asphalt!
    preferred = 'ko_skid';
  }
  const chosen = preferred !== lastKoAnim ? preferred : pickVariedAnim(koAnims, lastKoAnim);
  lastKoAnim = chosen;
  return chosen;
}

function clearKoTimeouts(): void {
  window.clearTimeout(victoryDelayTimeout);
  window.clearTimeout(resultModalTimeout);
  pendingKoEvent = null;
}

function resolveKoPresentation(
  costume: CostumeDefinition,
  playerWon: boolean,
  isId: boolean
): {
  tier: KoCinematicTier;
  vipSet: NonNullable<CostumeDefinition['extras']['vipSet']> | null;
  primaryHex: number;
  secondaryHex: number;
  cssPrimary: string;
  cssSecondary: string;
  tierBadge: string;
  signatureKicker: string;
  matchKoTitle: string;
  roundKoTitle: string;
} {
  const vipSet = costume.extras.vipSet ?? null;
  const isHero = costume.vipPack === 'superhero_pack' || vipSet === 'iron_striker' || vipSet === 'street_arachnid' || vipSet === 'captain_sentinel';
  const isPrestige = costume.originTag === 'PRESTIGE' || vipSet === 'gold_sovereign';
  const isVip = !isHero && (costume.vipPack === 'mythic_vip' || costume.originTag === 'VIP' || isPrestige);

  if (isHero) {
    if (vipSet === 'iron_striker') {
      return {
        tier: 'hero',
        vipSet,
        primaryHex: 0x4ef8ff,
        secondaryHex: 0xffd23f,
        cssPrimary: '#4ef8ff',
        cssSecondary: '#ff2b2b',
        tierBadge: isId ? '⚡ SUPERHERO FINISH • MK-88 ⚡' : '⚡ SUPERHERO FINISH • MK-88 ⚡',
        signatureKicker: 'ARC REPULSOR OVERKILL',
        matchKoTitle: 'HERO K.O.!',
        roundKoTitle: 'REPULSOR K.O.!',
      };
    }
    if (vipSet === 'street_arachnid') {
      return {
        tier: 'hero',
        vipSet,
        primaryHex: 0x38b6ff,
        secondaryHex: 0xff2942,
        cssPrimary: '#38b6ff',
        cssSecondary: '#ff2942',
        tierBadge: isId ? '⚡ SUPERHERO FINISH • ARACHNID ⚡' : '⚡ SUPERHERO FINISH • ARACHNID ⚡',
        signatureKicker: 'BIO-ELECTRIC WEB STRIKE',
        matchKoTitle: 'HERO K.O.!',
        roundKoTitle: 'VOLTAGE K.O.!',
      };
    }
    return {
      tier: 'hero',
      vipSet,
      primaryHex: 0x2f80ff,
      secondaryHex: 0xff2b3a,
      cssPrimary: '#4aa3ff',
      cssSecondary: '#ff2b3a',
      tierBadge: isId ? '⚡ SUPERHERO FINISH • SENTINEL ⚡' : '⚡ SUPERHERO FINISH • SENTINEL ⚡',
      signatureKicker: 'VIBRANIUM STAR IMPACT',
      matchKoTitle: 'HERO K.O.!',
      roundKoTitle: 'SENTINEL K.O.!',
    };
  }

  if (isVip) {
    if (vipSet === 'barongsai') {
      return {
        tier: 'vip',
        vipSet,
        primaryHex: 0xff3b1f,
        secondaryHex: 0xffd447,
        cssPrimary: '#ffd447',
        cssSecondary: '#ff3b1f',
        tierBadge: '★ MYTHIC VIP • BARONGSAI ★',
        signatureKicker: 'DRAGON FLAME IMPERIAL',
        matchKoTitle: 'MYTHIC K.O.!',
        roundKoTitle: 'IMPERIAL K.O.!',
      };
    }
    if (vipSet === 'gatotkaca') {
      return {
        tier: 'vip',
        vipSet,
        primaryHex: 0x3ef5ff,
        secondaryHex: 0xffd447,
        cssPrimary: '#ffd447',
        cssSecondary: '#3ef5ff',
        tierBadge: '★ MYTHIC VIP • GATOTKACA ★',
        signatureKicker: 'OTOT KAWAT THUNDER',
        matchKoTitle: 'MYTHIC K.O.!',
        roundKoTitle: 'THUNDER K.O.!',
      };
    }
    if (vipSet === 'oni_shogun') {
      return {
        tier: 'vip',
        vipSet,
        primaryHex: 0xff2e93,
        secondaryHex: 0x3ef5ff,
        cssPrimary: '#ff52a8',
        cssSecondary: '#3ef5ff',
        tierBadge: '★ MYTHIC VIP • ONI SHOGUN ★',
        signatureKicker: 'SHOGUN DEMON SLASH',
        matchKoTitle: 'MYTHIC K.O.!',
        roundKoTitle: 'SHOGUN K.O.!',
      };
    }
    return {
      tier: 'vip',
      vipSet,
      primaryHex: 0xffe46b,
      secondaryHex: 0xffffff,
      cssPrimary: '#ffe46b',
      cssSecondary: '#ffffff',
      tierBadge: isPrestige ? '★ 24K GRANDMASTER PRESTIGE ★' : '★ MYTHIC VIP FINISH ★',
      signatureKicker: isPrestige ? '24K SOVEREIGN JUDGMENT' : 'MYTHIC ROYAL FINISHER',
      matchKoTitle: isPrestige ? '24K K.O.!' : 'MYTHIC K.O.!',
      roundKoTitle: isPrestige ? 'SOVEREIGN K.O.!' : 'ROYAL K.O.!',
    };
  }

  return {
    tier: 'standard',
    vipSet: null,
    primaryHex: playerWon ? 0xffd447 : 0xff4540,
    secondaryHex: 0xfff4d4,
    cssPrimary: playerWon ? '#ffd447' : '#ff4b45',
    cssSecondary: '#ffffff',
    tierBadge: '',
    signatureKicker: '',
    matchKoTitle: playerWon ? 'FINAL K.O.!' : isId ? 'KALAH K.O.!' : 'DEFEATED!',
    roundKoTitle: playerWon ? 'ROUND K.O.!' : isId ? 'RONDE KALAH!' : 'DOWN!',
  };
}

function executeKoSequence(
  ev: { playerWonRound: boolean; matchOver: boolean; playerWonMatch: boolean },
  contactPos?: THREE.Vector3
): void {
  clearKoTimeouts();
  enemyFighter.setTelegraph(0);
  const snapNow = combat.getSnapshot();
  const winnerCostume = ev.playerWonRound
    ? getEquippedCostume()
    : currentMode === 'pvp' && activePvpOpponent
      ? activePvpOpponent.costume
      : getCostumeById(snapNow.stage.costumeId);
  const isId = profile.uiLang === 'id';
  const koPres = resolveKoPresentation(winnerCostume, ev.playerWonRound, isId);

  audio.playImpact('ko');
  audio.playKoCutsceneSting(koPres.tier);
  audio.playShutterRattle();
  flashHitVignette(true);
  stage.triggerShutterRattle(ev.playerWonRound ? 2.5 : -2.5, koPres.tier === 'standard' ? 1.45 : 1.85);
  stage.exciteCrowd(1.0);

  hitStopTimer = koPres.tier === 'hero' ? 0.095 : koPres.tier === 'vip' ? 0.088 : 0.075;
  startSlowMo(
    ev.matchOver ? (koPres.tier === 'standard' ? 1.85 : 2.1) : 1.5,
    koPres.tier === 'hero' ? 0.24 : koPres.tier === 'vip' ? 0.26 : 0.3
  );
  cameraRig.addTrauma(koPres.tier === 'standard' ? 0.82 : 0.92);
  cameraRig.triggerFocusPush(1.0);

  const koAnim = pickDramaticKoAnim(lastKillingBlow);
  const vPose: FighterAnimState =
    koPres.tier === 'hero'
      ? 'victory_hero'
      : koPres.tier === 'vip'
        ? 'victory_vip'
        : pickVariedAnim(victoryPoses, lastVictoryPose);
  if (koPres.tier === 'standard') lastVictoryPose = vPose;

  const winnerX = ev.playerWonRound ? playerFighter.getWorldX() : enemyFighter.getWorldX();
  const loserX = ev.playerWonRound ? enemyFighter.getWorldX() : playerFighter.getWorldX();
  cameraRig.startKoCutscene(winnerX, loserX, ev.playerWonRound, ev.matchOver, koPres.tier);
  stage.triggerKoSpotlight(
    winnerX,
    loserX,
    koPres.tier,
    koPres.primaryHex,
    koPres.secondaryHex,
    ev.matchOver ? (koPres.tier === 'standard' ? 2.9 : 3.4) : 2.35
  );

  const impactPt =
    contactPos ??
    (ev.playerWonRound ? enemyFighter.getImpactPointWorld() : playerFighter.getImpactPointWorld());
  const winnerPt = new THREE.Vector3(winnerX, 0.9, 0);
  particles.emitKoCutsceneFx(
    impactPt,
    winnerPt,
    koPres.tier,
    koPres.vipSet,
    koPres.primaryHex,
    koPres.secondaryHex
  );

  const winnerName = (ev.playerWonRound ? profile.playerName : snapNow.stage.name).toUpperCase();
  const moveLabel = lastKillingBlow.replace(/_/g, ' ').toUpperCase();
  const koKicker = koPres.signatureKicker
    ? `${koPres.signatureKicker} • ${moveLabel}`
    : ev.matchOver
      ? isId
        ? `SERANGAN PAMUNGKAS • ${moveLabel}`
        : `FINAL BLOW • ${moveLabel}`
      : `${moveLabel} • IMPACT`;
  const koTitle = ev.matchOver
    ? ev.playerWonMatch
      ? koPres.matchKoTitle
      : koPres.tier !== 'standard'
        ? koPres.matchKoTitle
        : isId
          ? 'KALAH K.O.!'
          : 'DEFEATED!'
    : snapNow.mode === 'endless' && ev.playerWonRound
      ? `WAVE ${snapNow.endlessWave} CLEAR!`
      : koPres.roundKoTitle;
  const koSubtitle = ev.playerWonRound
    ? isId
      ? `${winnerName} MENANG!`
      : `${winnerName} WINS!`
    : isId
      ? `${winnerName} MENJATUHKANMU!`
      : `${winnerName} TAKES IT!`;

  ui.triggerKoCutscene({
    kicker: koKicker,
    title: koTitle,
    subtitle: koSubtitle,
    tone: ev.playerWonRound ? 'gold' : 'crimson',
    tier: koPres.tier,
    tierBadge: koPres.tierBadge || undefined,
    accentHex: koPres.cssPrimary,
    accentHex2: koPres.cssSecondary,
    isMatchOver: ev.matchOver,
  });

  if (ev.playerWonRound) {
    enemyFighter.triggerAnim(koAnim);
    victoryDelayTimeout = window.setTimeout(() => {
      if (ui.getView() === 'fight') playerFighter.triggerAnim(vPose, 3.2);
    }, 680);
    particles.emitImpactSpray(impactPt, 1, 38, 1.82, 'finisher');
    particles.emitFootScuff(enemyFighter.root.position.x, 0, 14);
  } else {
    playerFighter.triggerAnim(koAnim);
    victoryDelayTimeout = window.setTimeout(() => {
      if (ui.getView() === 'fight') enemyFighter.triggerAnim(vPose, 3.2);
    }, 680);
    particles.emitImpactSpray(impactPt, -1, 32, 1.66, 'player_hit');
    particles.emitFootScuff(playerFighter.root.position.x, 0, 14);
  }

  if (ev.matchOver) {
    const snap = combat.getSnapshot();
    lastResultSnapshot = snap;
    const unlocked = evaluateMilestones(profile, {
      won: ev.playerWonMatch,
      stageIndex: snap.stage.stageIndex,
      timeOfDay: snap.stage.timeOfDay,
      wpm: snap.wpm,
      accuracy: snap.accuracy,
      maxCombo: snap.maxCombo,
      perfectParries: snap.perfectParries,
      lostARound: snap.lostARound,
      endlessWave: snap.mode === 'endless' ? snap.endlessWave : undefined,
      isPvp: snap.mode === 'pvp',
    });
    if (snap.mode === 'pvp' && pvp.isConnected()) {
      pvp.setLocalFighter(buildLocalPvpPayload());
      pvp.setInMatch(false);
    }
    // Push immediately to Global Leaderboard (no debounce lag!)
    void cloudService.syncProfileNow(profile);
    ui.setLastMatchUnlocks(unlocked);
    for (const id of unlocked) {
      ui.showToast(
        profile.uiLang === 'id' ? 'KOSTUM TERBUKA' : 'COSTUME UNLOCKED',
        getCostumeCopy(getCostumeById(id), profile.uiLang).name
      );
    }

    resultModalTimeout = window.setTimeout(() => {
      if (ui.getView() === 'fight') ui.showMatchResult(lastResultSnapshot);
    }, koPres.tier === 'standard' ? 2550 : 2850);
  } else if (ev.playerWonRound) {
    // Endless Survival: checkpoint & sync wave + peak WPM/combo after EVERY wave cleared!
    const snap = combat.getSnapshot();
    if (snap.mode === 'endless') {
      let changed = false;
      if (snap.endlessWave > profile.bestEndlessWave) {
        profile.bestEndlessWave = snap.endlessWave;
        changed = true;
      }
      if (Math.round(snap.wpm) > profile.bestWpm) {
        profile.bestWpm = Math.round(snap.wpm);
        changed = true;
      }
      if (snap.maxCombo > profile.bestCombo) {
        profile.bestCombo = snap.maxCombo;
        changed = true;
      }
      if (changed) {
        saveProfile(profile);
        void cloudService.syncProfileNow(profile);
      }
    }
  }
}

function startSlowMo(duration: number, minScale: number): void {
  slowMoDuration = Math.max(0.05, duration);
  slowMoTimer = slowMoDuration;
  slowMoMinScale = minScale;
}

function flashHitVignette(isKo = false): void {
  hitVignette.classList.remove('flash', 'ko-flash');
  hitVignette.classList.add(isKo ? 'ko-flash' : 'flash');
  window.clearTimeout(hitFlashTimeout);
  hitFlashTimeout = window.setTimeout(
    () => hitVignette.classList.remove('flash', 'ko-flash'),
    isKo ? 135 : 160
  );
}

function applyStageEnvironment(
  time: TimeOfDay,
  weather: WeatherMode = profile.weather,
  arena: ArenaId = profile.preferredArena
): void {
  stage.setArena(arena);
  stage.setTimeOfDay(time);
  particles.setTimeOfDay(time);
  audio.setTimeOfDay(time);
  applyWeather(weather);
}

function syncPvpHpToPeer(): void {
  if (currentMode !== 'pvp' || !pvp.isConnected()) return;
  const s = combat.getSnapshot();
  pvp.send({
    type: 'hp_sync',
    hp: s.playerHp,
    maxHp: s.playerMaxHp,
    wpm: s.wpm,
    combo: s.comboWords,
    roundsWon: s.playerRoundsWon,
    overdrive: Math.round(s.overdrive),
  });
}

function launchPvpMatch(
  lang: WordLang,
  timeOfDay: TimeOfDay,
  weather: WeatherMode = profile.weather,
  roundsToWin: number = pvpRoundsToWin
): void {
  const opp = pvp.getStatus().opponent;
  if (!opp) return;
  activePvpOpponent = opp;
  ui.closeSettings();
  ui.closeLeaderboard();
  ui.closeSupport();
  audio.unlock();
  (document.activeElement as HTMLElement | null)?.blur?.();

  currentMode = 'pvp';
  pvp.setInMatch(true);
  ui.setLastMatchUnlocks([]);
  playerFighter.applyCostume(getEquippedCostume());
  particles.setActiveVipSet(getEquippedCostume().extras.vipSet ?? null);
  playerFighter.setAppearance({
    skinTone: profile.skinTone,
    hairStyle: profile.hairStyle,
    hairColor: profile.hairColor,
    stance: profile.stance,
  });
  enemyFighter.root.visible = true;

  const oppStage = createPvpOpponentStage(
    opp.name,
    timeOfDay,
    opp.costume.id,
    opp.skinTone,
    opp.hairStyle,
    opp.hairColor
  );
  combat.startPvpMatch(oppStage, lang, roundsToWin);
  const snap = combat.getSnapshot();
  applyStageEnvironment(timeOfDay, weather);
  swapEnemyFighter(oppStage, opp);
  cameraRig.setMode('fight');
  ui.mountFightHud(snap, profile, audio.isMuted());
  ui.focusMobileKeyboard();
  syncPvpHpToPeer();
}

const ui = new GameUI(uiRoot, {
  onStartMatch: (mode, stageIdx) => {
    if (mode === 'ladder' && stageIdx > 0 && !profile.defeatedStages.includes(stageIdx - 1)) {
      ui.showToast('STAGE LOCKED', `Kalahkan Stage ${stageIdx} terlebih dahulu!`);
      return;
    }
    ui.closeSettings();
    ui.closeLeaderboard();
    ui.closeSupport();
    audio.unlock();
    (document.activeElement as HTMLElement | null)?.blur?.();
    currentMode = mode;
    currentStageIndex = stageIdx;
    activePvpOpponent = null;
    ui.setLastMatchUnlocks([]);
    playerFighter.applyCostume(getEquippedCostume());
    particles.setActiveVipSet(getEquippedCostume().extras.vipSet ?? null);
    enemyFighter.root.visible = true;
    combat.startMatch(mode, stageIdx, mode === 'ladder' ? undefined : profile.preferredTime);
    const snap = combat.getSnapshot();
    const matchArena = mode === 'ladder' ? snap.stage.arena ?? 'gang-ruko' : profile.preferredArena;
    applyStageEnvironment(snap.stage.timeOfDay, profile.weather, matchArena);
    swapEnemyFighter(snap.stage);
    cameraRig.setMode('fight');
    ui.mountFightHud(snap, profile, audio.isMuted());
    ui.focusMobileKeyboard();
  },
  onPreviewStage: (stageIdx) => {
    const st = STREET_LADDER[Math.max(0, Math.min(STREET_LADDER.length - 1, stageIdx))];
    if (!st) return;
    applyStageEnvironment(st.timeOfDay, profile.weather, st.arena ?? 'gang-ruko');
    swapEnemyFighter(st);
  },
  onOpenLocker: () => {
    ui.closeSettings();
    ui.closeLeaderboard();
    ui.closeSupport();
    audio.unlock();
    combat.stop();
    enemyFighter.root.visible = false;
    playerFighter.triggerAnim('idle');
    const rainWet = profile.weather === 'storm' ? 0.9 : profile.weather === 'rain' ? 0.55 : 0;
    playerFighter.setWear(0.05, rainWet, 0);
    applyStageEnvironment(profile.preferredTime, profile.weather);
    cameraRig.setMode('locker');
    ui.renderLocker(profile);
  },
  onCloseLocker: () => {
    playerFighter.applyCostume(getEquippedCostume());
    enemyFighter.root.visible = true;
    cameraRig.setMode('menu');
    ui.renderMenu(profile, audio.isMuted());
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
  },
  onPreviewCostume: (costumeId) => {
    playerFighter.applyCostume(getCostumeById(costumeId, profile.customCostumes));
  },
  onPreviewCustomDraft: (draft: CustomCostumeData) => {
    const clean = sanitizeCustomCostume(draft, profile.unlockedCostumes);
    playerFighter.applyCostume(customDataToCostume(clean));
  },
  onSaveCustomCostume: (draft: CustomCostumeData, equipNow: boolean) => {
    const clean = sanitizeCustomCostume(draft, profile.unlockedCostumes);
    const idx = profile.customCostumes.findIndex((c) => c.id === clean.id);
    if (idx >= 0) profile.customCostumes[idx] = clean;
    else profile.customCostumes.push(clean);
    if (equipNow) profile.equippedCostume = clean.id;
    saveProfile(profile);
    cloudService.scheduleSync(profile);
    const built = customDataToCostume(clean);
    playerFighter.applyCostume(built);
    if (equipNow) particles.setActiveVipSet(built.extras.vipSet ?? null);
    ui.showToast('CUSTOM FIT SAVED', clean.name || 'Custom Street Fit');
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
  },
  onEquipCostume: (costumeId) => {
    const isCustom = profile.customCostumes.some((c) => c.id === costumeId);
    if (!isCustom && !profile.unlockedCostumes.includes(costumeId)) return;
    profile.equippedCostume = costumeId;
    saveProfile(profile);
    cloudService.scheduleSync(profile);
    const c = getEquippedCostume();
    playerFighter.applyCostume(c);
    particles.setActiveVipSet(c.extras.vipSet ?? null);
    ui.showToast(
      profile.uiLang === 'id' ? 'KOSTUM DIPAKAI' : 'OUTFIT EQUIPPED',
      getCostumeCopy(c, profile.uiLang).name
    );
    ui.renderLocker(profile);
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
  },
  onUpdateAppearance: (patch) => {
    if (patch.playerName !== undefined) profile.playerName = patch.playerName;
    if (patch.skinTone !== undefined) profile.skinTone = patch.skinTone;
    if (patch.hairStyle !== undefined) profile.hairStyle = patch.hairStyle;
    if (patch.hairColor !== undefined) profile.hairColor = patch.hairColor;
    if (patch.stance !== undefined) profile.stance = patch.stance;
    saveProfile(profile);
    cloudService.scheduleSync(profile);
    playerFighter.setAppearance({
      skinTone: profile.skinTone,
      hairStyle: profile.hairStyle,
      hairColor: profile.hairColor,
      stance: profile.stance,
    });
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
  },
  onChangeTimeOfDay: (time) => {
    profile.preferredTime = time;
    saveProfile(profile);
    combat.setPreferredTime(time);
    applyStageEnvironment(time, profile.weather, profile.preferredArena);
    if (ui.getView() === 'locker') ui.renderLocker(profile);
    else if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeArena: (arena: ArenaId) => {
    profile.preferredArena = arena;
    saveProfile(profile);
    applyStageEnvironment(profile.preferredTime, profile.weather, arena);
    if (ui.getView() === 'locker') ui.renderLocker(profile);
    else if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeWeather: (weather: WeatherMode) => {
    profile.weather = weather;
    saveProfile(profile);
    applyWeather(weather);
    if (ui.getView() === 'locker') {
      const rainWet = weather === 'storm' ? 0.9 : weather === 'rain' ? 0.55 : 0;
      playerFighter.setWear(0.05, rainWet, 0);
      ui.renderLocker(profile);
    } else if (ui.getView() === 'menu') {
      ui.renderMenu(profile, audio.isMuted());
    }
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeFontTheme: (font: FontTheme) => {
    profile.fontTheme = font;
    saveProfile(profile);
    applyFontTheme(font);
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeHitFxTheme: (theme: HitFxTheme) => {
    if (theme !== 'classic' && !profile.isSupporter) return;
    profile.hitFxTheme = theme;
    saveProfile(profile);
    cloudService.scheduleSync(profile);
    particles.setHitFxTheme(theme);
    audio.setHitFxTheme(theme);
    audio.playHitFxPreview(theme);
    ui.syncSettings(profile, audio.isMuted());
  },
  onTestHitFx: (theme: HitFxTheme) => {
    audio.unlock();
    particles.setHitFxTheme(theme);
    particles.setActiveVipSet(getEquippedCostume().extras.vipSet ?? null);
    audio.playHitFxPreview(theme);
    const strikePool: FighterAnimState[] = playerFighter.hasHandheldWeapon()
      ? ['weapon_bonk', 'weapon_slash', 'weapon_whip']
      : ['hook', 'uppercut', 'overhand', 'roundhouse'];
    const anim = strikePool[Math.floor(Math.random() * strikePool.length)];
    playerFighter.triggerAnim(anim);
    const origin = new THREE.Vector3(playerFighter.getWorldX() + 0.42, 1.32, 0.18);
    particles.emitImpactSpray(origin, 1, 24, 1.25, 'heavy');
    cameraRig.addTrauma(0.16);
  },
  onRedeemCode: async (code: string) => {
    if (cloudService.isConfigured() && !cloudService.getUser()) {
      return {
        ok: false,
        message:
          profile.uiLang === 'id'
            ? 'Masuk dengan Google dulu sebelum klaim VIP supaya paketmu tersimpan permanen di Cloud!'
            : 'Sign in with Google first before claiming VIP so your pack stays permanently saved in the Cloud!',
      };
    }
    const res = await verifyRedeemCode(code, profile.redeemedCodes);
    if (!res.ok || !res.reward) {
      return { ok: false, message: res.message };
    }
    const newlyUnlocked = applyRedeemReward(profile, res.reward);
    if (res.reward.grantsSupporter && profile.hitFxTheme === 'classic') {
      profile.hitFxTheme = 'gold';
      saveProfile(profile);
      particles.setHitFxTheme('gold');
      audio.setHitFxTheme('gold');
    }
    ui.showToast(res.reward.title, res.reward.description);
    for (const id of newlyUnlocked) {
      ui.showToast(
        profile.uiLang === 'id' ? 'KOSTUM TERBUKA' : 'OUTFIT UNLOCKED',
        getCostumeCopy(getCostumeById(id), profile.uiLang).name
      );
    }
    if (ui.getView() === 'locker') ui.renderLocker(profile);
    else if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
    cloudService.scheduleSync(profile, 200);
    return { ok: true, message: res.message };
  },
  onChangeLang: (lang: WordLang) => {
    profile.lang = lang;
    saveProfile(profile);
    combat.setLanguage(lang);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    else if (ui.getView() === 'fight') ui.updateFightHud(combat.getSnapshot(), audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeUiLang: (uiLang: UiLang) => {
    profile.uiLang = uiLang;
    saveProfile(profile);
    cloudService.scheduleSync(profile);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    else if (ui.getView() === 'locker') ui.renderLocker(profile);
    else if (ui.getView() === 'fight') ui.mountFightHud(combat.getSnapshot(), profile, audio.isMuted());
    else if (ui.getView() === 'photo') ui.renderPhotoModeHud(lastResultSnapshot, profile);
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeAudioMode: (mode: AudioMode) => {
    profile.audioMode = mode;
    saveProfile(profile);
    audio.setAudioMode(mode);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeVolume: (channel, value) => {
    audio.unlock();
    if (channel === 'master') profile.masterVolume = value;
    else if (channel === 'sfx') profile.sfxVolume = value;
    else profile.ambienceVolume = value;
    saveProfile(profile);
    audio.setVolumes(profile.masterVolume, profile.sfxVolume, profile.ambienceVolume);
  },
  onChangeQuality: (quality: GraphicsQuality) => {
    profile.graphicsQuality = quality;
    profile.graphicsLockedByUser = true;
    lowFpsStreak = 0;
    saveProfile(profile);
    applyGraphicsQuality(quality);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeCameraStyle: (style: CameraStyle) => {
    profile.cameraStyle = style;
    saveProfile(profile);
    cameraRig.setStyle(style);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeShowFps: (show: boolean) => {
    profile.showFps = show;
    saveProfile(profile);
    ui.setShowFps(show);
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeShowBlood: (show: boolean) => {
    profile.showBlood = show;
    saveProfile(profile);
    particles.setShowBlood(show);
    ui.syncSettings(profile, audio.isMuted());
  },
  onChangeShowAura: (show: boolean) => {
    profile.showAura = show;
    saveProfile(profile);
    playerFighter.setShowAura(show);
    cloudService.scheduleSync(profile);
    if (ui.getView() === 'locker') {
      ui.renderLocker(profile);
    }
  },
  onToggleMute: () => {
    audio.unlock();
    audio.setMuted(!audio.isMuted());
    if (ui.getView() === 'fight') ui.updateFightHud(combat.getSnapshot(), audio.isMuted());
    ui.syncSettings(profile, audio.isMuted());
  },
  onTogglePause: () => {
    togglePause();
  },
  onReturnMenu: () => {
    ui.closeSettings();
    clearKoTimeouts();
    stage.clearKoSpotlight();
    particles.clearKoCutsceneFx();
    particles.clearBloodDecals();
    combat.stop();
    pvp.setInMatch(false);
    slowMoTimer = 0;
    slowMoMinScale = 1;
    enemyFighter.root.visible = true;
    playerFighter.triggerAnim('idle');
    enemyFighter.triggerAnim('idle');
    playerFighter.applyCostume(getEquippedCostume());
    applyStageEnvironment(profile.preferredTime);
    cameraRig.setMode('menu');
    ui.renderMenu(profile, audio.isMuted());
  },
  onNextStage: () => {
    clearKoTimeouts();
    const nextIdx = Math.min(STREET_LADDER.length - 1, currentStageIndex + 1);
    currentStageIndex = nextIdx;
    ui.setLastMatchUnlocks([]);
    combat.startMatch('ladder', nextIdx);
    const snap = combat.getSnapshot();
    applyStageEnvironment(snap.stage.timeOfDay, profile.weather, snap.stage.arena ?? 'gang-ruko');
    swapEnemyFighter(snap.stage);
    cameraRig.setMode('fight');
    ui.mountFightHud(snap, profile, audio.isMuted());
    ui.focusMobileKeyboard();
  },
  onRematch: () => {
    clearKoTimeouts();
    if (currentMode === 'pvp') {
      if (pvp.isConnected()) {
        pvp.send({ type: 'rematch_request' });
        if (pvp.getStatus().role === 'host') {
          pvp.send({
            type: 'start_match',
            lang: profile.lang,
            timeOfDay: profile.preferredTime,
            weather: profile.weather,
            roundsToWin: pvpRoundsToWin,
          });
          launchPvpMatch(profile.lang, profile.preferredTime, profile.weather, pvpRoundsToWin);
        } else {
          ui.showToast('REMATCH SENT', 'Waiting for host to restart duel...');
        }
      }
      return;
    }
    ui.setLastMatchUnlocks([]);
    combat.startMatch(
      currentMode,
      currentStageIndex,
      currentMode === 'ladder' ? undefined : profile.preferredTime
    );
    const snap = combat.getSnapshot();
    const rematchArena = currentMode === 'ladder' ? snap.stage.arena ?? 'gang-ruko' : profile.preferredArena;
    applyStageEnvironment(snap.stage.timeOfDay, profile.weather, rematchArena);
    swapEnemyFighter(snap.stage);
    cameraRig.setMode('fight');
    ui.mountFightHud(snap, profile, audio.isMuted());
    ui.focusMobileKeyboard();
  },
  onEnterPhotoMode: () => {
    cameraRig.setMode('photo_mode', lastResultSnapshot.playerWonMatch ? 0.65 : -0.65);
    ui.renderPhotoModeHud(lastResultSnapshot, profile);
  },
  onExitPhotoMode: () => {
    cameraRig.setMode('ko_replay', lastResultSnapshot.playerWonMatch ? 0.65 : -0.65);
    ui.mountFightHud(lastResultSnapshot, profile, audio.isMuted());
    ui.showMatchResult(lastResultSnapshot);
  },
  onPvpCreateRoom: () => {
    if (cloudService.isConfigured() && !cloudService.getUser()) {
      ui.showToast(
        'ONLINE PVP',
        profile.uiLang === 'id'
          ? 'Masuk dengan Google dulu untuk main Online PvP!'
          : 'Sign in with Google first to play Online PvP!'
      );
      return;
    }
    audio.unlock();
    pvp.createRoom(buildLocalPvpPayload());
  },
  onPvpJoinRoom: (code: string) => {
    if (cloudService.isConfigured() && !cloudService.getUser()) {
      ui.showToast(
        'ONLINE PVP',
        profile.uiLang === 'id'
          ? 'Masuk dengan Google dulu untuk gabung Room PvP!'
          : 'Sign in with Google first to join a PvP Room!'
      );
      return;
    }
    audio.unlock();
    pvp.joinRoom(code, buildLocalPvpPayload());
  },
  onChangePvpRounds: (roundsToWin: 1 | 2 | 3 | 4) => {
    pvpRoundsToWin = roundsToWin;
    ui.setPvpRoundsToWin(roundsToWin);
    if (pvp.isConnected() && pvp.getStatus().role === 'host') {
      pvp.send({ type: 'match_config', roundsToWin });
    }
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
  },
  onPvpStartMatch: () => {
    if (!pvp.isConnected()) return;
    pvp.send({
      type: 'start_match',
      lang: profile.lang,
      timeOfDay: profile.preferredTime,
      weather: profile.weather,
      roundsToWin: pvpRoundsToWin,
    });
    launchPvpMatch(profile.lang, profile.preferredTime, profile.weather, pvpRoundsToWin);
  },
  onPvpDisconnect: () => {
    pvp.disconnect(true);
    activePvpOpponent = null;
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
  },
  onMobileTypeChar: (ch: string) => {
    if (ui.getView() !== 'fight' || ui.isModalOpen()) return;
    if (combat.getSnapshot().paused) return;
    audio.unlock();
    combat.handleKeyDown(ch);
  },
  onGoogleLogin: async () => {
    const res = await cloudService.signInWithGoogle();
    if (!res.ok) {
      ui.resetAuthLoginSpinner();
      ui.showToast('GOOGLE LOGIN', res.error ?? 'Gagal membuka login Google.');
    }
  },
  onGoogleLogout: async () => {
    setGuestModeSaved(false);
    pvp.disconnect(true);
    activePvpOpponent = null;
    await cloudService.signOut();
    ui.setAuthState(true, null, profile, false);
    ui.showToast(
      'SIGNED OUT',
      profile.uiLang === 'id'
        ? 'Berhasil keluar. Masuk Google atau coba Mode Tamu kapan saja.'
        : 'Signed out. Sign in with Google or try Guest Mode anytime.'
    );
  },
  onContinueAsGuest: () => {
    setGuestModeSaved(true);
    ui.setAuthState(true, null, profile, true);
    ui.showToast(
      profile.uiLang === 'id' ? 'MODE TAMU AKTIF' : 'GUEST MODE ACTIVE',
      profile.uiLang === 'id'
        ? 'Progres tersimpan lokal & otomatis tergabung saat kamu masuk Google nanti!'
        : 'Progress saves locally & auto-merges whenever you sign in with Google!'
    );
  },
});

const GUEST_MODE_KEY = 'keystrike_guest_mode_v1';

function isGuestModeSaved(): boolean {
  try {
    return localStorage.getItem(GUEST_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

function setGuestModeSaved(active: boolean): void {
  try {
    if (active) localStorage.setItem(GUEST_MODE_KEY, '1');
    else localStorage.removeItem(GUEST_MODE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function handleCloudSignedIn(user: CloudUser): Promise<void> {
  setGuestModeSaved(false);
  ui.setAuthState(true, user, profile, false);
  const { merged, restoredFromCloud } = await cloudService.loadAndMergeProfile(profile);
  if (merged) {
    playerFighter.applyCostume(getEquippedCostume());
    particles.setActiveVipSet(getEquippedCostume().extras.vipSet ?? null);
    playerFighter.setAppearance({
      skinTone: profile.skinTone,
      hairStyle: profile.hairStyle,
      hairColor: profile.hairColor,
      stance: profile.stance,
    });
    particles.setHitFxTheme(profile.hitFxTheme);
    audio.setHitFxTheme(profile.hitFxTheme);
    ui.setAuthState(true, user, profile, false);
    ui.syncSettings(profile, audio.isMuted());
    if (pvp.isConnected()) pvp.setLocalFighter(buildLocalPvpPayload());
    ui.showToast(
      restoredFromCloud ? 'CLOUD SAVE RESTORED' : 'GOOGLE CONNECTED',
      `Halo ${profile.playerName}! Skor & ★ VIP otomatis tersinkron ke World Leaderboard.`
    );
  }
}

// Check URL (or post-OAuth sessionStorage) for ?room=XXXXX invite link!
let pendingRoom = new URLSearchParams(window.location.search).get('room');
if (!pendingRoom) {
  try {
    pendingRoom = sessionStorage.getItem('keystrike_pending_room');
    if (pendingRoom) sessionStorage.removeItem('keystrike_pending_room');
  } catch {
    pendingRoom = null;
  }
}
if (pendingRoom && pendingRoom.trim().length >= 4) {
  ui.setInitialPvpCode(pendingRoom);
}

// Show auth gate while verifying session unless returning Guest without a pending PvP invite
ui.setAuthState(false, null, profile, isGuestModeSaved() && !pendingRoom);

void cloudService
  .init((user) => {
    if (user) {
      void handleCloudSignedIn(user);
    } else {
      ui.setAuthState(true, null, profile, isGuestModeSaved() && !pendingRoom);
    }
  })
  .then((initialUser) => {
    if (initialUser) {
      void handleCloudSignedIn(initialUser);
    } else {
      ui.setAuthState(true, null, profile, isGuestModeSaved() && !pendingRoom);
    }
  });

pvp.onStatusChange((st) => {
  ui.updatePvpStatus(st);
  if (st.opponent) {
    upsertFriendLeaderboardEntry(st.opponent.leaderboard);
    // Live preview your friend right across from you in the Menu arena!
    if (ui.getView() === 'menu') {
      const previewStage = createPvpOpponentStage(
        st.opponent.name,
        profile.preferredTime,
        st.opponent.costume.id,
        st.opponent.skinTone,
        st.opponent.hairStyle,
        st.opponent.hairColor
      );
      swapEnemyFighter(previewStage, st.opponent);
    }
  }
});

pvp.onPacket((pkt) => {
  if (pkt.type === 'hello') {
    upsertFriendLeaderboardEntry(pkt.fighter.leaderboard);
    if (pvp.getStatus().role === 'host') {
      pvp.send({ type: 'match_config', roundsToWin: pvpRoundsToWin });
    }
    ui.showToast('FRIEND CONNECTED', `${pkt.fighter.name} joined your street arena!`);
    return;
  }

  if (pkt.type === 'match_config') {
    const r = Math.max(1, Math.min(4, Math.round(pkt.roundsToWin))) as 1 | 2 | 3 | 4;
    pvpRoundsToWin = r;
    ui.setPvpRoundsToWin(r);
    if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
    return;
  }

  if (pkt.type === 'start_match') {
    const r = pkt.roundsToWin ? (Math.max(1, Math.min(4, Math.round(pkt.roundsToWin))) as 1 | 2 | 3 | 4) : pvpRoundsToWin;
    pvpRoundsToWin = r;
    ui.setPvpRoundsToWin(r);
    launchPvpMatch(pkt.lang, pkt.timeOfDay, pkt.weather ?? profile.weather, r);
    return;
  }

  if (pkt.type === 'rematch_request') {
    if (pvp.getStatus().role === 'host') {
      pvp.send({
        type: 'start_match',
        lang: profile.lang,
        timeOfDay: profile.preferredTime,
        weather: profile.weather,
        roundsToWin: pvpRoundsToWin,
      });
      launchPvpMatch(profile.lang, profile.preferredTime, profile.weather, pvpRoundsToWin);
    } else {
      ui.showToast('REMATCH', 'Host is starting a rematch!');
    }
    return;
  }

  if (currentMode !== 'pvp' || !combat.getSnapshot().active) return;

  if (pkt.type === 'hp_sync') {
    combat.syncPvpEnemyHp(pkt.hp);
    if (typeof pkt.overdrive === 'number') combat.syncPvpEnemyOverdrive(pkt.overdrive);
    return;
  }

  if (pkt.type === 'typo') {
    if (typeof pkt.overdrive === 'number') combat.syncPvpEnemyOverdrive(pkt.overdrive);
    enemyFighter.triggerAnim('whiff', 0.34);
    particles.emitFootScuff(enemyFighter.root.position.x, 0, 5);
    return;
  }

  if (pkt.type === 'attack') {
    if (typeof pkt.overdrive === 'number') combat.syncPvpEnemyOverdrive(pkt.overdrive);
    lastEnemyStrike = pkt.anim;
    lastKillingBlow = pkt.anim;
    const res = combat.receivePvpIncomingAttack(pkt.kind, pkt.damage);
    if (!res.triggeredParry) {
      // Immediate true-contact strike from friend!
      enemyFighter.triggerStrike(pkt.anim, playerFighter.getWorldX(), (contactPos) => {
        if (!isKoAnimState(playerFighter.getAnimState())) {
          playerFighter.triggerAnim(getMatchedReaction(pkt.anim, pkt.kind !== 'light'), 0.44);
        }
        audio.triggerMuffledPlayerHit();
        hitStopTimer = pkt.kind === 'finisher' ? 0.095 : pkt.kind === 'light' ? 0.036 : 0.068;
        cameraRig.addTrauma(pkt.kind === 'finisher' ? 0.88 : pkt.kind === 'light' ? 0.34 : 0.72);
        cameraRig.triggerActionBeat('player_hit');
        flashHitVignette(pkt.kind === 'finisher');
        particles.emitImpactSpray(
          contactPos,
          -1,
          pkt.kind === 'finisher' ? 24 : pkt.kind === 'light' ? 10 : 18,
          pkt.kind === 'finisher' ? 1.45 : 1.15,
          pkt.kind === 'finisher' ? 'finisher' : 'player_hit'
        );
        particles.emitFootScuff(playerFighter.root.position.x, 0, pkt.kind === 'finisher' ? 10 : 6);
        stage.addPuddleRipple(playerFighter.root.position.x, 0, pkt.kind === 'finisher' ? 1.1 : 0.85);
        if (pkt.kind === 'finisher') {
          stage.triggerShutterRattle(playerFighter.root.position.x, 1.1);
          audio.playShutterRattle();
        }
      });
      syncPvpHpToPeer();
      if (res.localKo) {
        pvp.send({ type: 'round_lost', killingBlow: pkt.anim });
      }
    }
    return;
  }

  if (pkt.type === 'parry_counter') {
    if (typeof pkt.overdrive === 'number') combat.syncPvpEnemyOverdrive(pkt.overdrive);
    lastEnemyStrike = pkt.anim;
    lastKillingBlow = pkt.anim;
    const localKo = combat.receivePvpParryCounter(pkt.damage);
    enemyFighter.triggerStrike(pkt.anim, playerFighter.getWorldX(), (contactPos) => {
      if (!isKoAnimState(playerFighter.getAnimState())) {
        playerFighter.triggerAnim('stagger_spin', 0.65);
      }
      audio.playParryDeflect();
      hitStopTimer = 0.075;
      cameraRig.addTrauma(0.68);
      flashHitVignette(false);
      particles.emitImpactSpray(contactPos, -1, 20, 1.25, 'parry');
    });
    syncPvpHpToPeer();
    if (localKo) {
      pvp.send({ type: 'round_lost', killingBlow: pkt.anim });
    }
    return;
  }

  if (pkt.type === 'round_lost') {
    lastKillingBlow = pkt.killingBlow;
    combat.receivePvpEnemyRoundLost();
  }
});

combat.onEvent((ev) => {
  switch (ev.type) {
    case 'stage_ready':
      clearKoTimeouts();
      stage.clearKoSpotlight();
      particles.clearKoCutsceneFx();
      particles.clearBloodDecals();
      applyStageEnvironment(
        ev.stage.timeOfDay,
        profile.weather,
        currentMode === 'ladder' ? ev.stage.arena ?? 'gang-ruko' : profile.preferredArena
      );
      swapEnemyFighter(ev.stage, currentMode === 'pvp' ? activePvpOpponent ?? undefined : undefined);
      playerFighter.triggerAnim('idle');
      enemyFighter.triggerAnim('idle');
      enemyFighter.setTelegraph(0);
      slowMoTimer = 0;
      slowMoMinScale = 1.0;
      ui.clearKoCutscene();
      cameraRig.setMode('fight');
      if (currentMode !== 'pvp') {
        audio.playRoundBell();
      }
      stage.exciteCrowd(0.65);
      if (currentMode === 'pvp') syncPvpHpToPeer();
      break;

    case 'countdown_tick':
      audio.playCountdownBeep(ev.value);
      if (ev.value === 0) stage.exciteCrowd(0.85);
      break;

    case 'keystroke':
      audio.playKeystroke(ev.combo, ev.isParry);
      break;

    case 'typo':
      audio.playTypoWhiff();
      playerFighter.triggerAnim('whiff', 0.36);
      cameraRig.addTrauma(0.24);
      ui.triggerTypoShake();
      particles.emitFootScuff(playerFighter.root.position.x, 0, 5);
      if (currentMode === 'pvp') {
        pvp.send({ type: 'typo', overdrive: Math.round(combat.getSnapshot().overdrive) });
      }
      break;

    case 'player_strike': {
      const hasWeap = playerFighter.hasHandheldWeapon();
      const anim =
        ev.kind === 'finisher'
          ? pickVariedAnim(hasWeap ? weaponFinisherStrikes : finisherStrikes, lastPlayerStrike)
          : ev.kind === 'heavy'
            ? pickVariedAnim(hasWeap ? weaponHeavyStrikes : heavyStrikes, lastPlayerStrike)
            : pickVariedAnim(hasWeap ? weaponLightStrikes : lightStrikes, lastPlayerStrike);
      lastPlayerStrike = anim;
      lastKillingBlow = anim;

      audio.playFootScuff();

      if (currentMode === 'pvp') {
        const snap = combat.getSnapshot();
        pvp.send({
          type: 'attack',
          kind: ev.kind,
          damage: ev.damage,
          anim,
          combo: ev.combo,
          wpm: snap.wpm,
          overdrive: Math.round(snap.overdrive),
        });
      }

      // TRUE PHYSICAL CONTACT: Attacker steps in & connects at exact impact frame!
      playerFighter.triggerStrike(anim, enemyFighter.getWorldX(), (contactPos) => {
        if (pendingKoEvent && pendingKoEvent.playerWonRound) {
          const koEv = pendingKoEvent;
          pendingKoEvent = null;
          executeKoSequence(koEv, contactPos);
          return;
        }
        if (!isKoAnimState(enemyFighter.getAnimState())) {
          enemyFighter.triggerAnim(getMatchedReaction(anim, ev.kind !== 'light'));
        }
        audio.playImpact(ev.kind);

        particles.emitImpactSpray(
          contactPos,
          1,
          ev.kind === 'light' ? 10 : 19,
          ev.kind === 'finisher' ? 1.48 : ev.kind === 'heavy' ? 1.18 : 0.92,
          ev.kind
        );
        particles.emitFootScuff(enemyFighter.root.position.x, 0, ev.kind === 'light' ? 4 : 9);
        stage.addPuddleRipple(enemyFighter.root.position.x, 0, ev.kind === 'light' ? 0.5 : 1.0);

        if (ev.kind === 'heavy' || ev.kind === 'finisher') {
          hitStopTimer = ev.kind === 'finisher' ? 0.095 : 0.056;
          cameraRig.addTrauma(ev.kind === 'finisher' ? 0.78 : 0.48);
          cameraRig.triggerFocusPush(ev.kind === 'finisher' ? 1.0 : 0.54);
          cameraRig.triggerActionBeat(ev.kind);
          stage.triggerShutterRattle(enemyFighter.root.position.x, ev.kind === 'finisher' ? 1.15 : 0.78);
          audio.playShutterRattle();
        } else {
          hitStopTimer = 0.034;
          cameraRig.addTrauma(0.24);
          cameraRig.triggerActionBeat('light');
          stage.exciteCrowd(0.38);
        }
      });
      break;
    }

    case 'enemy_telegraph': {
      const teleAnim: FighterAnimState = Math.random() < 0.45 ? 'telegraph_low' : 'telegraph';
      enemyFighter.triggerAnim(teleAnim, 3.4);
      enemyFighter.setTelegraph(ev.urgency);
      cameraRig.triggerActionBeat('parry_warn');
      audio.playFootScuff();
      audio.playTelegraphWarn();
      break;
    }

    case 'parry_success': {
      enemyFighter.setTelegraph(0);
      const pMove = pickVariedAnim(parryMoves, lastParryMove);
      lastParryMove = pMove;
      lastKillingBlow = pMove;

      if (currentMode === 'pvp') {
        const snap = combat.getSnapshot();
        pvp.send({
          type: 'parry_counter',
          damage: ev.damage,
          anim: pMove,
          wpm: snap.wpm,
          overdrive: Math.round(snap.overdrive),
        });
      }

      playerFighter.triggerStrike(pMove, enemyFighter.getWorldX(), (contactPos) => {
        if (pendingKoEvent && pendingKoEvent.playerWonRound) {
          const koEv = pendingKoEvent;
          pendingKoEvent = null;
          executeKoSequence(koEv, contactPos);
          return;
        }
        if (!isKoAnimState(enemyFighter.getAnimState())) {
          enemyFighter.triggerAnim(pMove === 'parry_low' ? 'stagger_spin' : 'stagger', 0.72);
        }
        audio.playParryDeflect();
        hitStopTimer = 0.08;
        startSlowMo(0.36, 0.34);
        cameraRig.addTrauma(0.58);
        cameraRig.triggerFocusPush(0.95);
        cameraRig.triggerActionBeat('parry_ok');
        stage.exciteCrowd(1.0);
        particles.emitImpactSpray(contactPos, 1, 22, 1.32, 'parry');
        stage.addPuddleRipple(contactPos.x, 0, 1.0);
      });
      break;
    }

    case 'overdrive_guarded': {
      enemyFighter.setTelegraph(0);
      const odAnim = lastEnemyStrike || 'dragon_upper';
      lastKillingBlow = odAnim;

      if (currentMode === 'pvp') {
        syncPvpHpToPeer();
        if (ev.localKo) {
          pvp.send({ type: 'round_lost', killingBlow: odAnim });
        }
      }

      enemyFighter.triggerStrike(odAnim, playerFighter.getWorldX(), (contactPos) => {
        if (pendingKoEvent && !pendingKoEvent.playerWonRound) {
          const koEv = pendingKoEvent;
          pendingKoEvent = null;
          executeKoSequence(koEv, contactPos);
          return;
        }
        if (!isKoAnimState(playerFighter.getAnimState())) {
          playerFighter.triggerAnim('stagger', 0.46);
        }
        audio.playParryDeflect();
        audio.playImpact('heavy');
        hitStopTimer = 0.082;
        startSlowMo(0.26, 0.42);
        cameraRig.addTrauma(0.55);
        cameraRig.triggerFocusPush(0.75);
        cameraRig.triggerActionBeat('player_hit');
        stage.exciteCrowd(0.85);
        particles.emitImpactSpray(contactPos, -1, 22, 1.25, 'parry');
        particles.emitFootScuff(playerFighter.root.position.x, 0, 8);
        stage.addPuddleRipple(playerFighter.root.position.x, 0, 0.9);
        stage.triggerShutterRattle(playerFighter.root.position.x, 0.85);
      });
      break;
    }

    case 'player_hit': {
      enemyFighter.setTelegraph(0);
      const gimmick = combat.getSnapshot().stage.gimmick;
      const enemyPool: FighterAnimState[] = enemyFighter.hasHandheldWeapon()
        ? ['weapon_bonk', 'weapon_slash', 'weapon_whip', 'weapon_bonk', 'roundhouse']
        : gimmick === 'silat'
          ? ['spinning_elbow', 'spinning_back_kick', 'spinning_backfist', 'hurricane_kick', 'axe_kick', 'front_kick']
          : gimmick === 'brawler'
            ? ['superman_punch', 'flying_knee', 'spinning_elbow', 'overhand', 'hook', 'knee_strike']
            : ['spinning_back_kick', 'superman_punch', 'axe_kick', 'spinning_backfist', 'hook', 'cross'];
      const eStrike = pickVariedAnim(enemyPool, lastEnemyStrike);
      lastEnemyStrike = eStrike;
      lastKillingBlow = eStrike;

      if (currentMode === 'pvp') {
        syncPvpHpToPeer();
        if (combat.getSnapshot().playerHp <= 0) {
          pvp.send({ type: 'round_lost', killingBlow: eStrike });
        }
      }

      enemyFighter.triggerStrike(eStrike, playerFighter.getWorldX(), (contactPos) => {
        if (pendingKoEvent && !pendingKoEvent.playerWonRound) {
          const koEv = pendingKoEvent;
          pendingKoEvent = null;
          executeKoSequence(koEv, contactPos);
          return;
        }
        if (!isKoAnimState(playerFighter.getAnimState())) {
          playerFighter.triggerAnim(getMatchedReaction(eStrike, true), 0.56);
        }
        audio.triggerMuffledPlayerHit();
        hitStopTimer = 0.068;
        cameraRig.addTrauma(0.75);
        cameraRig.triggerActionBeat('player_hit');
        flashHitVignette(false);
        particles.emitImpactSpray(contactPos, -1, 18, 1.18, 'player_hit');
        particles.emitFootScuff(playerFighter.root.position.x, 0, 7);
        stage.addPuddleRipple(playerFighter.root.position.x, 0, 0.95);
        stage.triggerShutterRattle(playerFighter.root.position.x, 0.8);
      });
      break;
    }

    case 'round_ko': {
      const attackerHasPending = ev.playerWonRound
        ? playerFighter.hasPendingImpact()
        : enemyFighter.hasPendingImpact();
      if (attackerHasPending) {
        // Wait ~0.12s for the killing blow fist/foot to physically land, then launch KO right on contact!
        pendingKoEvent = {
          playerWonRound: ev.playerWonRound,
          matchOver: ev.matchOver,
          playerWonMatch: ev.playerWonMatch,
        };
      } else {
        executeKoSequence(ev);
      }
      break;
    }
  }
});

function togglePause(): void {
  const snap = combat.getSnapshot();
  if (!snap.active || snap.ended) return;
  combat.setPaused(!snap.paused);
  ui.blurMobileKeyboard();
  (document.activeElement as HTMLElement | null)?.blur?.();
  if (ui.getView() === 'fight') {
    ui.updateFightHud(combat.getSnapshot(), audio.isMuted());
  }
}

window.addEventListener(
  'keydown',
  (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const activeTag = (document.activeElement?.tagName ?? '').toUpperCase();
    const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    if (e.key === 'Escape' || e.code === 'Escape') {
      e.preventDefault();
      if (ui.isAuthGateOpen()) return;
      if (ui.isSupportOpen()) {
        ui.closeSupport();
        return;
      }
      if (ui.isSettingsOpen()) {
        ui.closeSettings();
        return;
      }
      if (ui.isLeaderboardOpen()) {
        ui.closeLeaderboard();
        return;
      }
      if (ui.isMenuSubpageOpen()) {
        ui.backToMenuHome();
        return;
      }
      if (ui.getView() === 'photo') {
        cameraRig.setMode('ko_replay', lastResultSnapshot.playerWonMatch ? 0.65 : -0.65);
        ui.mountFightHud(lastResultSnapshot, profile, audio.isMuted());
        ui.showMatchResult(lastResultSnapshot);
      } else if (ui.getView() === 'fight') {
        togglePause();
      }
      return;
    }

    if (isTypingInInput || ui.isModalOpen()) return;
    if (ui.getView() === 'fight') {
      if (combat.getSnapshot().paused) return;
      audio.unlock();
      if (e.key === ' ') e.preventDefault();
      combat.handleKeyDown(e.key);
    }
  },
  { capture: true }
);

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  cameraRig.resize(w, h);
});

// Keep mobile HUD & typing deck cleanly framed inside iOS / Android VisualViewport when virtual keyboard opens!
if (window.visualViewport) {
  const syncMobileKeyboardOffset = () => {
    const vv = window.visualViewport;
    if (!vv) return;
    const vvTop = Math.max(0, Math.round(vv.offsetTop));
    const kbTotal = Math.max(0, Math.round(window.innerHeight - vv.height));
    const kbBottom = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty('--vv-top', `${vvTop}px`);
    document.documentElement.style.setProperty('--kb-offset', `${kbBottom}px`);
    document.documentElement.classList.toggle('kb-open', kbTotal > 100);
  };
  window.visualViewport.addEventListener('resize', syncMobileKeyboardOffset);
  window.visualViewport.addEventListener('scroll', syncMobileKeyboardOffset);
  syncMobileKeyboardOffset();
}

ui.setShowFps(profile.showFps);
ui.renderMenu(profile, audio.isMuted());

let lastNow = performance.now();
let fpsFrames = 0;
let fpsClock = 0;
let lowFpsStreak = 0;
let fpsWarmupClock = 0;

function animate(now: number): void {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;

  fpsFrames++;
  fpsClock += rawDt;
  fpsWarmupClock += rawDt;
  if (fpsClock >= 0.5) {
    const fps = Math.round(fpsFrames / fpsClock);
    const drawCalls = renderer.info.render.calls;
    ui.updateFps(fps, drawCalls, profile.graphicsQuality);

    // Only auto-downgrade for first-time players who haven't manually picked a Graphics Quality,
    // after initial shader warmup, and only if sustained framerate is severely low (<18 FPS for 4s).
    if (!profile.graphicsLockedByUser && !document.hidden && fpsWarmupClock > 4.0 && fps < 18 && profile.graphicsQuality !== 'fast') {
      lowFpsStreak++;
      if (lowFpsStreak >= 8) {
        lowFpsStreak = 0;
        profile.graphicsQuality = 'fast';
        saveProfile(profile);
        applyGraphicsQuality('fast');
        ui.showToast('AUTO FPS BOOST', 'Switched to FAST mode for smoother framerate');
        if (ui.getView() === 'menu') ui.renderMenu(profile, audio.isMuted());
        ui.syncSettings(profile, audio.isMuted());
      }
    } else {
      lowFpsStreak = 0;
    }

    fpsFrames = 0;
    fpsClock = 0;
  }

  if (hitStopTimer > 0) {
    hitStopTimer = Math.max(0, hitStopTimer - rawDt);
    const midX = (playerFighter.root.position.x + enemyFighter.root.position.x) * 0.5;
    stage.update(0, midX, rawDt);
    particles.update(0, rawDt);
    cameraRig.update(rawDt, midX);
    renderer.render(scene, cameraRig.camera);
    return;
  }

  let simDt = rawDt;
  if (slowMoTimer > 0) {
    slowMoTimer = Math.max(0, slowMoTimer - rawDt);
    const progress = THREE.MathUtils.clamp(1 - slowMoTimer / Math.max(0.05, slowMoDuration), 0, 1);
    // Smooth cosine speed-ramp: holds silky bullet-time on impact then glides back to 1.0x seamlessly!
    const ramp = progress < 0.25 ? 0 : 0.5 - 0.5 * Math.cos(((progress - 0.25) / 0.75) * Math.PI);
    const scale = THREE.MathUtils.lerp(slowMoMinScale, 1.0, ramp);
    simDt = rawDt * scale;
  }

  const inPhotoMode = ui.getView() === 'photo';
  const snap = combat.getSnapshot();
  const isPaused = ui.getView() === 'fight' && snap.paused && !snap.ended;

  const midX = (playerFighter.root.position.x + enemyFighter.root.position.x) * 0.5;

  if (!inPhotoMode && !isPaused) {
    combat.update(rawDt);
    stage.update(simDt, midX, rawDt);
    particles.update(simDt, rawDt);
    playerFighter.update(simDt);
    enemyFighter.update(simDt);

    if (snap.active) {
      const pFatigue = 1 - snap.playerHp / Math.max(1, snap.playerMaxHp);
      const eFatigue = 1 - snap.enemyHp / Math.max(1, snap.enemyMaxHp);
      const rainWet =
        stage.getWeather() === 'storm' ? 1.0 : stage.getWeather() === 'rain' ? 0.8 : 0;
      const boutHeat = Math.min(1, 0.15 + (snap.roundNumber - 1) * 0.35 + pFatigue * 0.55);
      playerFighter.setWear(boutHeat, rainWet, pFatigue);
      enemyFighter.setWear(
        Math.min(1, 0.15 + (snap.roundNumber - 1) * 0.35 + eFatigue * 0.55),
        rainWet,
        eFatigue
      );

      breathTimer += simDt;
      if (breathTimer > 1.35 - pFatigue * 0.6) {
        breathTimer = 0;
        if (pFatigue > 0.35) particles.emitBreathVapor(playerFighter.getMouthWorldPos(), 1);
        if (eFatigue > 0.35) particles.emitBreathVapor(enemyFighter.getMouthWorldPos(), -1);
      }
    }

    audio.update(rawDt, snap.active && !snap.paused && !snap.ended, snap.wpm);
    if (ui.getView() === 'fight') {
      ui.updateFightHud(combat.getSnapshot(), audio.isMuted());
    }
    cameraRig.update(rawDt, midX);
  } else if (inPhotoMode) {
    cameraRig.update(rawDt, midX);
  }

  renderer.render(scene, cameraRig.camera);
}

requestAnimationFrame(animate);
