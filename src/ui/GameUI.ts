import {
  COSTUMES,
  CustomCostumeData,
  FabricPattern,
  GearKey,
  getCostumeById,
  getDiyPartUnlockHint,
  getUnlockedDiyParts,
  HeadAccessoryKey,
  PANTS_STYLE_OPTIONS,
  PantsStyle,
  PATTERN_OPTIONS,
  SHOE_STYLE_OPTIONS,
  ShoeStyle,
  SPECIAL_3D_GEAR_OPTIONS,
  createDefaultCustomCostume,
  sanitizeCustomCostume,
} from '../data/costumes';
import type { StreetPropSetId } from '../fighters/StreetProps3D';
import type { VipGearSetId } from '../fighters/VipGear3D';
import { CombatSnapshot } from '../combat/TypingCombatEngine';
import { ArenaId, GameMode, STREET_LADDER, TimeOfDay, WeatherMode } from '../data/stages';
import { WordLang } from '../data/words';
import {
  HIT_FX_THEME_OPTIONS,
  HitFxTheme,
  MONETIZATION_CONFIG,
  SUPERHERO_COSTUME_IDS,
  SUPPORTER_COSTUME_IDS,
} from '../data/monetization';
import {
  AudioMode,
  CameraStyle,
  FONT_THEME_OPTIONS,
  FontTheme,
  getGoldPrestigeProgress,
  GraphicsQuality,
  PlayerProfile,
} from '../core/persistence';
import { getLeaderboard, LeaderboardEntry, LeaderboardSort } from '../core/leaderboard';
import { cloudService, CloudUser } from '../core/cloudService';
import { getCostumeCopy, getUiText, type UiLang } from '../core/i18n';
import { PvpStatusSnapshot } from '../net/OnlinePvpManager';
import {
  HAIR_COLOR_PRESETS,
  HAIR_STYLES,
  HairStyleId,
  SKIN_TONE_PRESETS,
} from '../fighters/HairStyles';
import { FighterStance, STANCE_OPTIONS } from '../fighters/FighterRig';

export type ScreenView = 'menu' | 'fight' | 'locker' | 'photo';
export type VolumeChannel = 'master' | 'sfx' | 'ambience';
type LockerTab = 'outfits' | 'character' | 'fx' | 'studio';
type OutfitFilter = 'all' | 'free' | 'vip' | 'diy';
type MenuPage = 'home' | 'stages' | 'findmatch' | 'pvp' | 'endless' | 'practice';

export interface UIActions {
  onStartMatch: (mode: GameMode, stageIndex: number) => void;
  onPreviewStage: (stageIndex: number) => void;
  onOpenLocker: () => void;
  onCloseLocker: () => void;
  onPreviewCostume: (costumeId: string) => void;
  onPreviewCustomDraft: (draft: CustomCostumeData) => void;
  onSaveCustomCostume: (draft: CustomCostumeData, equipNow: boolean) => void;
  onEquipCostume: (costumeId: string) => void;
  onUpdateAppearance: (patch: {
    playerName?: string;
    skinTone?: string;
    hairStyle?: HairStyleId;
    hairColor?: string;
    stance?: FighterStance;
  }) => void;
  onChangeTimeOfDay: (time: TimeOfDay) => void;
  onChangeArena: (arena: ArenaId) => void;
  onChangeWeather: (weather: WeatherMode) => void;
  onChangeFontTheme: (font: FontTheme) => void;
  onChangeHitFxTheme: (theme: HitFxTheme) => void;
  onTestHitFx: (theme: HitFxTheme) => void;
  onRedeemCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onChangeLang: (lang: WordLang) => void;
  onChangeUiLang: (uiLang: UiLang) => void;
  onChangeAudioMode: (mode: AudioMode) => void;
  onChangeVolume: (channel: VolumeChannel, value: number) => void;
  onChangeQuality: (quality: GraphicsQuality) => void;
  onChangeCameraStyle: (style: CameraStyle) => void;
  onChangeShowFps: (show: boolean) => void;
  onChangeShowBlood: (show: boolean) => void;
  onChangeShowAura: (show: boolean) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onReturnMenu: () => void;
  onNextStage: () => void;
  onRematch: () => void;
  onEnterPhotoMode: () => void;
  onExitPhotoMode: () => void;
  onPvpCreateRoom: () => void;
  onPvpJoinRoom: (code: string) => void;
  onChangePvpRounds: (roundsToWin: 1 | 2 | 3 | 4) => void;
  onPvpStartMatch: () => void;
  onPvpDisconnect: () => void;
  onMobileTypeChar: (ch: string) => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onContinueAsGuest: () => void;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 22;

const GEAR_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

const LOCKER_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`;

const TROPHY_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;

const SUPPORT_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;

const GOOGLE_G_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

const PLAYER_ICON = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M4 20.5c0-4.2 3.6-7 8-7s8 2.8 8 7v.5H4v-.5z"/></svg>`;

const VOL_ON_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

const VOL_MUTE_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

const GEAR_TOGGLE_ITEMS: { key: GearKey; label: string }[] = [
  { key: 'LongSleeves', label: 'Long Sleeves' },
  { key: 'JacketCollar', label: 'Collar' },
  { key: 'Hood', label: 'Hood' },
  { key: 'Helmet_Ojol', label: 'Ojol Helmet' },
  { key: 'NeckGaiter', label: 'Neck Mask' },
  { key: 'SlingBag', label: 'Sling Bag' },
  { key: 'WaistSash', label: 'Songket Sash' },
  { key: 'CoatTails', label: 'Long Coat' },
  { key: 'Gloves', label: 'Riding Gloves' },
  { key: 'HandWraps', label: 'Hand Wraps' },
  { key: 'KnuckleRings', label: 'Gold Rings' },
];

const HEAD_ACCESSORY_ITEMS: { key: HeadAccessoryKey; label: string }[] = [
  { key: 'shades', label: 'Shades' },
  { key: 'bandana', label: 'Bandana' },
  { key: 'cap', label: 'Street Cap' },
  { key: 'beanie', label: 'Beanie' },
  { key: 'headphones', label: 'Headphones' },
  { key: 'cyber_visor', label: 'Cyber Visor' },
];

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GameUI {
  private readonly root: HTMLElement;
  private readonly toastStack: HTMLElement;
  private readonly fpsPill: HTMLElement;
  private readonly settingsOverlay: HTMLElement;
  private readonly leaderboardOverlay: HTMLElement;
  private readonly supportOverlay: HTMLElement;
  private readonly authGateOverlay: HTMLElement;
  private readonly actions: UIActions;

  private view: ScreenView = 'menu';
  private menuPage: MenuPage = 'home';
  private selectedStage = 0;
  private lockerTab: LockerTab = 'outfits';
  private outfitFilter: OutfitFilter = 'all';
  private previewCostumeId = 'kaos-polos';
  private studioDraft: CustomCostumeData = createDefaultCustomCostume();
  private lastUnlockedInMatch: string[] = [];
  private settingsOpen = false;
  private leaderboardOpen = false;
  private supportOpen = false;
  private lockerEnvOpen = false;
  private lockerScrollPos: Record<LockerTab, number> = { outfits: 0, character: 0, fx: 0, studio: 0 };
  private lastRenderedLockerTab: LockerTab = 'outfits';
  private stageListScrollPos = 0;
  private redeemFeedback: { ok: boolean; message: string } | null = null;
  private redeemDraftCode = '';
  private leaderboardSort: LeaderboardSort = 'power';
  private leaderboardTab: 'world' | 'local' = 'world';
  private cloudUser: CloudUser | null = null;
  private authChecked = false;
  private authLoggingIn = false;
  private guestMode = false;
  private forceAuthGate = false;
  private authGateReason: 'default' | 'saweria' = 'default';
  private worldRows: LeaderboardEntry[] = [];
  private worldLoading = false;
  private worldError: string | null = null;
  private worldRequestToken = 0;
  private latestProfile: PlayerProfile | null = null;
  private latestMuted = false;
  private pvpStatus: PvpStatusSnapshot = {
    state: 'idle',
    role: null,
    roomCode: '',
    transport: null,
    statusText: 'Create a room or enter your friend’s code to battle live.',
    opponent: null,
    opponentWpm: 0,
    opponentCombo: 0,
  };
  private joinCodeInput = '';
  private pvpRoundsToWin: 1 | 2 | 3 | 4 = 2;

  private cache = {
    pHpPct: -1,
    eHpPct: -1,
    pPips: '',
    ePips: '',
    countdown: -1,
    roundLabel: '',
    gimmick: '',
    calloutKey: '',
    promptKey: '',
    promptKind: '',
    nextWord: '',
    wpm: -1,
    acc: -1,
    combo: -1,
    overdrive: -1,
    eOverdrive: -1,
    paused: false,
    muted: false,
  };

  private hudRefs: {
    pHp: HTMLElement;
    pTrail: HTMLElement;
    pOdWrap: HTMLElement;
    pOdFill: HTMLElement;
    pOdLabel: HTMLElement;
    eHp: HTMLElement;
    eTrail: HTMLElement;
    eOdWrap: HTMLElement;
    eOdFill: HTMLElement;
    eOdLabel: HTMLElement;
    pPips: HTMLElement;
    ePips: HTMLElement;
    round: HTMLElement;
    gimmick: HTMLElement;
    comboFloat: HTMLElement;
    comboNum: HTMLElement;
    callout: HTMLElement;
    promptShell: HTMLElement;
    promptKind: HTMLElement;
    promptNext: HTMLElement;
    promptWord: HTMLElement;
    parryRingFg: SVGCircleElement;
    wpm: HTMLElement;
    acc: HTMLElement;
    overdrive: HTMLElement;
    koCutscene: HTMLElement;
    koBadge: HTMLElement;
    koKicker: HTMLElement;
    koTitle: HTMLElement;
    koSub: HTMLElement;
    pauseOverlay: HTMLElement;
    resultOverlay: HTMLElement;
    countdownOverlay: HTMLElement;
    countdownNum: HTMLElement;
    countdownSub: HTMLElement;
    mobileInput: HTMLInputElement | null;
    mobileKbHint: HTMLElement | null;
    muteBtn: HTMLElement;
  } | null = null;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;

    this.toastStack = document.createElement('div');
    this.toastStack.className = 'toast-stack';
    document.body.appendChild(this.toastStack);

    this.fpsPill = document.createElement('div');
    this.fpsPill.className = 'fps-pill good';
    this.fpsPill.textContent = '-- FPS';
    document.body.appendChild(this.fpsPill);

    this.settingsOverlay = document.createElement('div');
    this.settingsOverlay.className = 'modal-backdrop settings-backdrop pointer-on';
    this.settingsOverlay.style.display = 'none';
    this.settingsOverlay.addEventListener('click', (e) => {
      if (e.target === this.settingsOverlay) this.closeSettings();
    });
    document.body.appendChild(this.settingsOverlay);

    this.leaderboardOverlay = document.createElement('div');
    this.leaderboardOverlay.className = 'modal-backdrop settings-backdrop pointer-on';
    this.leaderboardOverlay.style.display = 'none';
    this.leaderboardOverlay.addEventListener('click', (e) => {
      if (e.target === this.leaderboardOverlay) this.closeLeaderboard();
    });
    document.body.appendChild(this.leaderboardOverlay);

    this.supportOverlay = document.createElement('div');
    this.supportOverlay.className = 'modal-backdrop settings-backdrop pointer-on';
    this.supportOverlay.style.display = 'none';
    this.supportOverlay.addEventListener('click', (e) => {
      if (e.target === this.supportOverlay) this.closeSupport();
    });
    document.body.appendChild(this.supportOverlay);

    this.authGateOverlay = document.createElement('div');
    this.authGateOverlay.className = 'modal-backdrop auth-gate-backdrop pointer-on';
    this.authGateOverlay.style.display = 'none';
    document.body.appendChild(this.authGateOverlay);
  }

  public setPvpRoundsToWin(roundsToWin: 1 | 2 | 3 | 4): void {
    this.pvpRoundsToWin = roundsToWin;
  }

  public setInitialPvpCode(code: string): void {
    this.joinCodeInput = code.trim().toUpperCase();
    this.menuPage = 'pvp';
  }

  public isMenuSubpageOpen(): boolean {
    return this.view === 'menu' && this.menuPage !== 'home';
  }

  public backToMenuHome(): void {
    if (this.view === 'menu' && this.menuPage !== 'home' && this.latestProfile) {
      this.menuPage = 'home';
      this.renderMenu(this.latestProfile, this.latestMuted);
    }
  }

  public updatePvpStatus(status: PvpStatusSnapshot): void {
    this.pvpStatus = status;
    if (this.view === 'menu' && (this.menuPage === 'pvp' || this.menuPage === 'home') && this.latestProfile) {
      this.renderMenu(this.latestProfile, this.latestMuted);
    }
  }

  public setShowFps(visible: boolean): void {
    this.fpsPill.style.display = visible ? 'block' : 'none';
  }

  public updateFps(fps: number, drawCalls: number, quality: GraphicsQuality): void {
    this.fpsPill.textContent = `${fps} FPS • ${drawCalls} DC • ${quality.toUpperCase()}`;
    this.fpsPill.className = fps >= 50 ? 'fps-pill good' : fps >= 35 ? 'fps-pill warn' : 'fps-pill';
  }

  public showToast(title: string, message: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<strong>${escHtml(title)}</strong>${escHtml(message)}`;
    this.toastStack.appendChild(el);
    window.setTimeout(() => el.remove(), 3400);
  }

  public setLastMatchUnlocks(ids: string[]): void {
    this.lastUnlockedInMatch = ids;
  }

  public getView(): ScreenView {
    return this.view;
  }

  public isAuthGateOpen(): boolean {
    return this.authGateOverlay.style.display !== 'none';
  }

  public isModalOpen(): boolean {
    return this.isAuthGateOpen() || this.settingsOpen || this.leaderboardOpen || this.supportOpen;
  }

  public isSettingsOpen(): boolean {
    return this.settingsOpen;
  }

  public isLeaderboardOpen(): boolean {
    return this.leaderboardOpen;
  }

  public isSupportOpen(): boolean {
    return this.supportOpen;
  }

  public openSettings(profile: PlayerProfile, muted: boolean): void {
    this.closeLeaderboard();
    this.closeSupport();
    this.latestProfile = profile;
    this.latestMuted = muted;
    this.settingsOpen = true;
    this.renderSettingsModal();
    this.settingsOverlay.style.display = 'flex';
  }

  public syncSettings(profile: PlayerProfile, muted: boolean): void {
    this.latestProfile = profile;
    this.latestMuted = muted;
    if (this.settingsOpen) this.renderSettingsModal();
    if (this.supportOpen) this.renderSupportModal();
  }

  public closeSettings(): void {
    this.settingsOpen = false;
    this.settingsOverlay.style.display = 'none';
  }

  public openLeaderboard(profile: PlayerProfile): void {
    this.closeSettings();
    this.closeSupport();
    this.latestProfile = profile;
    this.leaderboardOpen = true;
    this.renderLeaderboardModal();
    this.leaderboardOverlay.style.display = 'flex';
    if (this.leaderboardTab === 'world') {
      void this.refreshWorldLeaderboard();
    }
  }

  public setAuthState(
    checked: boolean,
    user: CloudUser | null,
    profile?: PlayerProfile,
    guestMode?: boolean
  ): void {
    this.authChecked = checked;
    this.cloudUser = user;
    if (user) {
      this.authLoggingIn = false;
      this.guestMode = false;
      this.forceAuthGate = false;
      this.authGateReason = 'default';
    } else if (guestMode !== undefined) {
      this.guestMode = guestMode;
      if (guestMode) {
        this.forceAuthGate = false;
        this.authGateReason = 'default';
      }
    }
    if (profile) this.latestProfile = profile;

    this.renderAuthGate();

    if (this.view === 'menu' && this.latestProfile) {
      this.renderMenu(this.latestProfile, this.latestMuted);
    }
    if (this.supportOpen) {
      this.renderSupportModal();
    }
    if (this.leaderboardOpen) {
      this.renderLeaderboardModal();
      if (this.leaderboardTab === 'world') {
        void this.refreshWorldLeaderboard();
      }
    }
  }

  private isGuestOnlineLocked(): boolean {
    return cloudService.isConfigured() && !this.cloudUser;
  }

  private getOwnedPackFlags(p: PlayerProfile): { hasMythic: boolean; hasHero: boolean } {
    const hasHero =
      p.ownedPacks.includes('superhero_pack') ||
      SUPERHERO_COSTUME_IDS.every((id) => p.unlockedCostumes.includes(id));
    const hasMythic =
      p.ownedPacks.includes('mythic_vip') ||
      SUPPORTER_COSTUME_IDS.every((id) => p.unlockedCostumes.includes(id)) ||
      (p.isSupporter && !hasHero);
    return { hasMythic, hasHero };
  }

  private promptGoogleLogin(reason: 'default' | 'saweria' = 'default'): void {
    this.authGateReason = reason;
    this.forceAuthGate = true;
    this.renderAuthGate();
  }

  public resetAuthLoginSpinner(): void {
    if (!this.authLoggingIn) return;
    this.authLoggingIn = false;
    this.renderAuthGate();
  }

  private getUiLang(): UiLang {
    return this.latestProfile?.uiLang ?? 'id';
  }

  private renderAuthGate(): void {
    if (!cloudService.isConfigured() || this.cloudUser || (this.guestMode && !this.forceAuthGate)) {
      this.authGateOverlay.style.display = 'none';
      return;
    }

    const t = getUiText(this.getUiLang());
    const isSaweriaGate = this.authGateReason === 'saweria';
    this.closeSettings();
    this.closeLeaderboard();
    this.closeSupport();
    this.authGateOverlay.style.display = 'flex';

    if (!this.authChecked) {
      this.authGateOverlay.innerHTML = `
        <div class="modal-card auth-gate-card checking">
          <div class="auth-gate-kicker">${escHtml(t.brandTagline)}</div>
          <div class="auth-gate-brand">KEYSTRIKE</div>
          <div class="auth-gate-checking-text">${escHtml(t.authChecking)}</div>
        </div>
      `;
      return;
    }

    this.authGateOverlay.innerHTML = `
      <div class="modal-card auth-gate-card">
        <div class="auth-gate-kicker">${escHtml(isSaweriaGate ? t.authSaweriaKicker : t.authKicker)}</div>
        <div class="auth-gate-brand">KEYSTRIKE</div>
        <p class="auth-gate-sub">${isSaweriaGate ? t.authSaweriaSub : t.authSub}</p>

        <div class="auth-gate-perks">
          <div class="auth-perk-item">
            <span class="auth-perk-badge">🌍</span>
            <div><strong>${escHtml(t.authPerk1Title)}</strong><span>${escHtml(t.authPerk1Sub)}</span></div>
          </div>
          <div class="auth-perk-item">
            <span class="auth-perk-badge">⚔️</span>
            <div><strong>${escHtml(t.authPerk2Title)}</strong><span>${escHtml(t.authPerk2Sub)}</span></div>
          </div>
          <div class="auth-perk-item">
            <span class="auth-perk-badge">☁️</span>
            <div><strong>${escHtml(t.authPerk3Title)}</strong><span>${escHtml(t.authPerk3Sub)}</span></div>
          </div>
        </div>

        <button class="btn btn-google auth-gate-cta" id="btn-auth-gate-google" ${this.authLoggingIn ? 'disabled' : ''}>
          ${GOOGLE_G_ICON}
          <span>${escHtml(this.authLoggingIn ? t.authCtaLoading : t.authCta)}</span>
        </button>

        <button class="btn auth-gate-guest-btn" id="btn-auth-gate-guest" ${this.authLoggingIn ? 'disabled' : ''}>
          ${escHtml(isSaweriaGate ? t.back : t.authGuestCta)}
        </button>

        <div class="auth-gate-footnote">${escHtml(t.authFootnote)}</div>
      </div>
    `;

    this.authGateOverlay.querySelector('#btn-auth-gate-google')?.addEventListener('click', () => {
      if (this.authLoggingIn) return;
      this.authLoggingIn = true;
      this.renderAuthGate();
      void this.actions.onGoogleLogin();
    });

    this.authGateOverlay.querySelector('#btn-auth-gate-guest')?.addEventListener('click', () => {
      if (this.authLoggingIn) return;
      if (this.forceAuthGate && this.guestMode) {
        this.forceAuthGate = false;
        this.authGateReason = 'default';
        this.renderAuthGate();
        return;
      }
      this.actions.onContinueAsGuest();
    });
  }

  public setCloudUser(user: CloudUser | null, profile?: PlayerProfile): void {
    this.setAuthState(this.authChecked, user, profile);
  }

  public async refreshWorldLeaderboard(): Promise<void> {
    if (!cloudService.isConfigured()) {
      this.worldLoading = false;
      this.worldError = null;
      this.worldRows = [];
      if (this.leaderboardOpen) this.renderLeaderboardModal();
      return;
    }

    const reqId = ++this.worldRequestToken;
    this.worldLoading = true;
    this.worldError = null;
    if (this.leaderboardOpen) this.renderLeaderboardModal();

    // Push latest local stats first when signed in so Leaderboard & Sync ALWAYS reflect recent matches!
    if (cloudService.getUser() && this.latestProfile) {
      await cloudService.syncProfileNow(this.latestProfile);
    }

    const res = await cloudService.fetchGlobalLeaderboard(this.leaderboardSort, 100);
    if (reqId !== this.worldRequestToken) return;

    this.worldLoading = false;
    if (res.ok) {
      this.worldRows = res.entries;
      this.worldError = null;
    } else {
      this.worldError = res.error ?? 'Gagal memuat World Leaderboard.';
    }
    if (this.leaderboardOpen) this.renderLeaderboardModal();
  }

  public closeLeaderboard(): void {
    this.leaderboardOpen = false;
    this.leaderboardOverlay.style.display = 'none';
  }

  public openSupport(profile: PlayerProfile): void {
    this.closeSettings();
    this.closeLeaderboard();
    this.latestProfile = profile;
    this.supportOpen = true;
    this.renderSupportModal();
    this.supportOverlay.style.display = 'flex';
  }

  public closeSupport(): void {
    this.supportOpen = false;
    this.supportOverlay.style.display = 'none';
  }

  private renderSupportModal(): void {
    const p = this.latestProfile;
    if (!p) return;
    const t = getUiText(p.uiLang);

    const { hasMythic: ownsMythic, hasHero: ownsHero } = this.getOwnedPackFlags(p);
    const ownsAll = ownsMythic && ownsHero;
    const guestLocked = this.isGuestOnlineLocked();
    const kickerLabel = ownsAll
      ? t.vipAllActiveTag
      : ownsHero
        ? t.vipHeroActiveTag
        : ownsMythic
          ? t.vipActiveTag
          : t.vipPackTag(MONETIZATION_CONFIG.packPriceLabel);
    const kickerClass = ownsHero && !ownsMythic ? 'tag-hero' : 'tag-vip';

    const heroPayBtnHtml = guestLocked
      ? `<button type="button" class="btn btn-primary btn-sm vpc-pay-btn" data-guest-saweria="1">🔒 ${escHtml(t.vipPayBtn(MONETIZATION_CONFIG.heroPriceLabel))}</button>`
      : `<a class="btn btn-primary btn-sm vpc-pay-btn" href="${escHtml(MONETIZATION_CONFIG.saweriaUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(t.vipPayBtn(MONETIZATION_CONFIG.heroPriceLabel))}</a>`;
    const mythicPayBtnHtml = guestLocked
      ? `<button type="button" class="btn btn-primary btn-sm vpc-pay-btn" data-guest-saweria="1">🔒 ${escHtml(t.vipPayBtn(MONETIZATION_CONFIG.packPriceLabel))}</button>`
      : `<a class="btn btn-primary btn-sm vpc-pay-btn" href="${escHtml(MONETIZATION_CONFIG.saweriaUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(t.vipPayBtn(MONETIZATION_CONFIG.packPriceLabel))}</a>`;
    const bundleCardHtml = guestLocked
      ? `
          <button type="button" class="support-link-btn saweria solo bundle-btn" data-guest-saweria="1">
            <div class="sl-left">
              <span class="sl-top">🔒 ${escHtml(t.vipBundleBadge)} • ${escHtml(t.vipSaweriaTop)}</span>
              <strong>${escHtml(t.vipBundleTitle)} — ${escHtml(MONETIZATION_CONFIG.bundlePriceLabel)} →</strong>
              <span class="sl-sub">${escHtml(t.vipBundleDesc)}</span>
            </div>
            <span class="sl-price-pill">${escHtml(MONETIZATION_CONFIG.bundlePriceLabel)}</span>
          </button>
        `
      : `
          <a class="support-link-btn saweria solo bundle-btn" href="${escHtml(MONETIZATION_CONFIG.saweriaUrl)}" target="_blank" rel="noopener noreferrer">
            <div class="sl-left">
              <span class="sl-top">${escHtml(t.vipBundleBadge)} • ${escHtml(t.vipSaweriaTop)}</span>
              <strong>${escHtml(t.vipBundleTitle)} — ${escHtml(MONETIZATION_CONFIG.bundlePriceLabel)} →</strong>
              <span class="sl-sub">${escHtml(t.vipBundleDesc)}</span>
            </div>
            <span class="sl-price-pill">${escHtml(MONETIZATION_CONFIG.bundlePriceLabel)}</span>
          </a>
        `;

    const renderChips = (ids: readonly string[]) =>
      ids
        .map((id) => getCostumeById(id))
        .map(
          (c) => `
            <button class="vip-outfit-chip" data-vip-preview="${c.id}">
              <span class="vip-swatch" style="background:${c.torsoColor};border-color:${c.accentColor};"></span>
              <span>${escHtml(getCostumeCopy(c, p.uiLang).name)}</span>
            </button>
          `
        )
        .join('');

    const mythicPreviewBtns = renderChips(SUPPORTER_COSTUME_IDS);
    const heroPreviewBtns = renderChips(SUPERHERO_COSTUME_IDS);

    const feedbackHtml = this.redeemFeedback
      ? `<div class="redeem-feedback ${this.redeemFeedback.ok ? 'ok' : 'err'}">${escHtml(this.redeemFeedback.message)}</div>`
      : '';

    this.supportOverlay.innerHTML = `
      <div class="modal-card support-card">
        <div class="settings-header">
          <div>
            <div class="support-kicker-row">
              <span class="tag ${kickerClass}">${escHtml(kickerLabel)}</span>
            </div>
            <div class="modal-title settings-title">${escHtml(t.vipTitle)}</div>
            <div class="settings-sub">${escHtml(t.vipSub())}</div>
          </div>
          <button class="btn btn-sm" id="btn-support-close">${escHtml(t.close)}</button>
        </div>

        <div class="vip-pack-grid">
          <div class="vip-pack-card hero-card ${ownsHero ? 'owned' : ''}">
            <div class="vpc-head">
              <div>
                <div class="vpc-badges">
                  <span class="tag tag-hero">${escHtml(t.vipHeroBadge)}</span>
                  ${ownsHero ? `<span class="tag tag-eq">${escHtml(t.vipOwnedPill)}</span>` : ''}
                </div>
                <div class="vpc-title">${escHtml(t.vipHeroTitle)}</div>
              </div>
              ${heroPayBtnHtml}
            </div>
            <div class="vpc-desc">${escHtml(t.vipHeroDesc)}</div>
            <div class="vpc-preview-lbl">${escHtml(t.vipPreviewHint)}</div>
            <div class="vip-outfit-row">${heroPreviewBtns}</div>
          </div>

          <div class="vip-pack-card mythic-card ${ownsMythic ? 'owned' : ''}">
            <div class="vpc-head">
              <div>
                <div class="vpc-badges">
                  <span class="tag tag-vip">★ MYTHIC</span>
                  ${ownsMythic ? `<span class="tag tag-eq">${escHtml(t.vipOwnedPill)}</span>` : ''}
                </div>
                <div class="vpc-title">${escHtml(t.vipMythicTitle)}</div>
              </div>
              ${mythicPayBtnHtml}
            </div>
            <div class="vpc-desc">${escHtml(t.vipMythicDesc)}</div>
            <div class="vpc-preview-lbl">${escHtml(t.vipPreviewHint)}</div>
            <div class="vip-outfit-row">${mythicPreviewBtns}</div>
          </div>

          ${bundleCardHtml}
        </div>

        <div class="settings-section">
          <div class="settings-section-title">${escHtml(t.vipClaimTitle)}</div>
          ${
            this.isGuestOnlineLocked()
              ? `
                <div class="guest-lock-banner">
                  <div class="glb-text">
                    <strong>${escHtml(t.vipGuestTitle)}</strong>
                    <span>${escHtml(t.vipGuestDesc)}</span>
                  </div>
                  <button class="btn btn-google" id="btn-vip-google-login">
                    ${GOOGLE_G_ICON}
                    <span>${escHtml(t.vipGuestBtn)}</span>
                  </button>
                </div>
              `
              : `
                <div class="redeem-row">
                  <input
                    type="text"
                    id="inp-redeem-code"
                    class="text-input"
                    maxlength="80"
                    placeholder="${escHtml(t.vipClaimPlaceholder)}"
                    value="${escHtml(this.redeemDraftCode)}"
                  />
                  <button class="btn btn-primary" id="btn-redeem-submit">${escHtml(t.vipClaimBtn)}</button>
                </div>
                ${feedbackHtml}
                <div class="redeem-note">${t.vipClaimNote()}</div>
              `
          }
        </div>
      </div>
    `;

    this.supportOverlay.querySelector('#btn-support-close')?.addEventListener('click', () => this.closeSupport());
    this.supportOverlay.querySelector('#btn-vip-google-login')?.addEventListener('click', () => {
      void this.actions.onGoogleLogin();
    });
    this.supportOverlay.querySelectorAll<HTMLButtonElement>('[data-guest-saweria]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.promptGoogleLogin('saweria');
      });
    });
    this.supportOverlay.querySelectorAll<HTMLButtonElement>('[data-vip-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.vipPreview!;
        this.previewCostumeId = cid;
        this.lockerTab = 'outfits';
        this.closeSupport();
        if (this.view !== 'locker') {
          this.actions.onOpenLocker();
        }
        this.actions.onPreviewCostume(cid);
        if (this.latestProfile) this.renderLocker(this.latestProfile);
      });
    });

    const inp = this.supportOverlay.querySelector<HTMLInputElement>('#inp-redeem-code');
    inp?.addEventListener('input', () => {
      this.redeemDraftCode = inp.value;
    });

    const doRedeem = async () => {
      const code = (inp?.value ?? this.redeemDraftCode).trim();
      this.redeemDraftCode = code;
      const submitBtn = this.supportOverlay.querySelector<HTMLButtonElement>('#btn-redeem-submit');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '...';
      }
      const res = await this.actions.onRedeemCode(code);
      this.redeemFeedback = res;
      if (res.ok) this.redeemDraftCode = '';
      if (this.supportOpen) this.renderSupportModal();
    };

    this.supportOverlay.querySelector('#btn-redeem-submit')?.addEventListener('click', () => {
      void doRedeem();
    });
    inp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void doRedeem();
      }
    });
  }

  private renderLeaderboardModal(): void {
    const p = this.latestProfile;
    if (!p) return;
    const t = getUiText(p.uiLang);
    const outfit = getCostumeById(p.equippedCostume, p.customCostumes);
    const isWorld = this.leaderboardTab === 'world';
    const configured = cloudService.isConfigured();

    const selfPacks = this.getOwnedPackFlags(p);
    const renderRow = (r: LeaderboardEntry, idx: number) => {
      const rank = idx + 1;
      const medal = rank === 1 ? 'rank-gold' : rank === 2 ? 'rank-silver' : rank === 3 ? 'rank-bronze' : '';
      const isYou = r.tag === 'YOU';
      const showHero = isYou ? selfPacks.hasHero : Boolean(r.hasHero);
      const showMythic = isYou
        ? selfPacks.hasMythic
        : typeof r.hasMythic === 'boolean'
          ? r.hasMythic
          : Boolean(r.isSupporter) && !showHero;
      const tagBadge =
        r.tag === 'YOU'
          ? `<span class="tag tag-eq">${escHtml(t.lbTagYou)}</span>`
          : r.tag === 'WORLD'
            ? `<span class="tag tag-world tag-icon-only" title="${escHtml(t.lbTagWorld)}" aria-label="${escHtml(t.lbTagWorld)}">${PLAYER_ICON}</span>`
            : r.tag === 'FRIEND'
              ? `<span class="tag tag-friend">${escHtml(t.lbTagFriend)}</span>`
              : `<span class="tag tag-id">${escHtml(t.lbTagRival)}</span>`;
      const packBadgesHtml = `${showMythic ? '<span class="tag tag-vip">★ VIP</span>' : ''}${showHero ? '<span class="tag tag-hero">⚡ HERO</span>' : ''}`;
      const avatarHtml = isWorld
        ? r.avatarUrl
          ? `<img class="lb-avatar" src="${escHtml(r.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`
          : `<div class="lb-avatar lb-avatar-fallback">${escHtml((r.name[0] || 'K').toUpperCase())}</div>`
        : '';
      const waveDisplay = r.bestEndlessWave > 0 ? `W${r.bestEndlessWave}` : '—';
      const totalStages = STREET_LADDER.length;
      let statColsHtml = '';
      if (this.leaderboardSort === 'endless') {
        statColsHtml = `
          <div class="lb-stat lb-stat-wpm">${r.bestWpm}<span>WPM</span></div>
          <div class="lb-stat lb-stat-stg">${r.stagesCleared}/${totalStages}<span>STG</span></div>
          <div class="lb-stat lb-stat-pvp">${r.powerScore}<span>PTS</span></div>
          <div class="lb-score">${waveDisplay}<span>MAX WAVE</span></div>
        `;
      } else if (this.leaderboardSort === 'wpm') {
        statColsHtml = `
          <div class="lb-stat lb-stat-wpm">${r.powerScore}<span>PTS</span></div>
          <div class="lb-stat lb-stat-stg">${r.stagesCleared}/${totalStages}<span>STG</span></div>
          <div class="lb-stat lb-stat-pvp">${waveDisplay}<span>WAVE</span></div>
          <div class="lb-score">${r.bestWpm}<span>BEST WPM</span></div>
        `;
      } else if (this.leaderboardSort === 'pvp') {
        statColsHtml = `
          <div class="lb-stat lb-stat-wpm">${r.bestWpm}<span>WPM</span></div>
          <div class="lb-stat lb-stat-stg">${r.stagesCleared}/${totalStages}<span>STG</span></div>
          <div class="lb-stat lb-stat-pvp">${r.powerScore}<span>PTS</span></div>
          <div class="lb-score">${r.pvpWins}<span>PVP WIN</span></div>
        `;
      } else {
        statColsHtml = `
          <div class="lb-stat lb-stat-wpm">${r.bestWpm}<span>WPM</span></div>
          <div class="lb-stat lb-stat-stg">${r.stagesCleared}/${totalStages}<span>STG</span></div>
          <div class="lb-stat lb-stat-pvp">${r.pvpWins}<span>PVP</span></div>
          <div class="lb-score">${r.powerScore}<span>PTS</span></div>
        `;
      }

      return `
        <div class="lb-row ${isWorld ? 'lb-world-row' : ''} ${isYou ? 'lb-you' : ''}">
          <div class="lb-rank ${medal}">#${rank}</div>
          ${avatarHtml}
          <div class="lb-name-col">
            <div class="lb-name-line">
              <strong>${escHtml(r.name)}</strong>
              ${packBadgesHtml}
              ${tagBadge}
            </div>
            <div class="lb-outfit">${escHtml(r.outfitName)}</div>
          </div>
          ${statColsHtml}
        </div>
      `;
    };

    let accountBannerHtml = '';
    if (!configured) {
      accountBannerHtml = `
        <div class="cloud-banner setup">
          <div class="cb-left">
            <div class="cb-title">${escHtml(t.lbSetupTitle)}</div>
            <div class="cb-sub">${t.lbSetupSub}</div>
          </div>
          <button class="btn btn-sm" id="btn-lb-goto-local">${escHtml(t.lbGotoLocal)}</button>
        </div>
      `;
    } else if (this.cloudUser) {
      const av = this.cloudUser.avatarUrl
        ? `<img class="cb-avatar" src="${escHtml(this.cloudUser.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`
        : `<div class="cb-avatar cb-avatar-fallback">${escHtml((this.cloudUser.displayName[0] || 'G').toUpperCase())}</div>`;
      accountBannerHtml = `
        <div class="cloud-banner signed-in">
          <div class="cb-user">
            ${av}
            <div class="cb-left">
              <div class="cb-title">${escHtml(p.playerName)} <span class="tag tag-cloud">${escHtml(t.lbCloudOn)}</span></div>
              <div class="cb-sub">${escHtml(t.lbCloudSub(this.cloudUser.email || 'Google'))}</div>
            </div>
          </div>
          <div class="cb-actions">
            <button class="btn btn-sm" id="btn-lb-refresh">${escHtml(t.lbSyncBtn)}</button>
            <button class="btn btn-sm" id="btn-lb-logout">${escHtml(t.lbSignOut)}</button>
          </div>
        </div>
      `;
    } else {
      accountBannerHtml = `
        <div class="cloud-banner guest">
          <div class="cb-left">
            <div class="cb-title">${escHtml(t.lbGuestTitle)}</div>
            <div class="cb-sub">${escHtml(t.lbGuestSub)}</div>
          </div>
          <button class="btn btn-google" id="btn-lb-google-login">
            ${GOOGLE_G_ICON}
            <span>${escHtml(t.lbGoogleLogin)}</span>
          </button>
        </div>
      `;
    }

    let listContentHtml = '';
    if (isWorld) {
      if (!configured) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>${escHtml(t.lbNotConnectedTitle)}</strong>
            <span>${escHtml(t.lbNotConnectedSub)}</span>
          </div>
        `;
      } else if (this.worldLoading) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>${escHtml(t.lbLoadingTitle)}</strong>
            <span>${escHtml(t.lbLoadingSub)}</span>
          </div>
        `;
      } else if (this.worldError) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>${escHtml(t.lbErrorTitle)}</strong>
            <span>${escHtml(this.worldError)}</span>
            <button class="btn btn-sm btn-primary" id="btn-lb-retry" style="margin-top:8px;">${escHtml(t.lbRetry)}</button>
          </div>
        `;
      } else if (this.worldRows.length === 0) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>${escHtml(t.lbEmptyTitle)}</strong>
            <span>${escHtml(t.lbEmptySub)}</span>
          </div>
        `;
      } else {
        listContentHtml = this.worldRows.map(renderRow).join('');
      }
    } else {
      const localRows = getLeaderboard(p, outfit.name, this.leaderboardSort);
      listContentHtml = localRows.map(renderRow).join('');
    }

    this.leaderboardOverlay.innerHTML = `
      <div class="modal-card lb-card">
        <div class="settings-header">
          <div>
            <div class="modal-title settings-title">${escHtml(t.lbTitle)}</div>
            <div class="settings-sub">${escHtml(t.lbSub)}</div>
          </div>
          <button class="btn btn-sm" id="btn-lb-close">${escHtml(t.close)}</button>
        </div>

        <div class="lb-mode-tabs">
          <button class="lb-tab-btn ${isWorld ? 'active' : ''}" data-lb-tab="world">${escHtml(t.lbTabWorld)}</button>
          <button class="lb-tab-btn ${!isWorld ? 'active' : ''}" data-lb-tab="local">${escHtml(t.lbTabLocal)}</button>
        </div>

        ${accountBannerHtml}

        <div class="lb-toolbar">
          <div class="seg-group">
            <button class="seg-btn ${this.leaderboardSort === 'power' ? 'active' : ''}" data-lb-sort="power">${escHtml(t.lbSortPower)}</button>
            <button class="seg-btn ${this.leaderboardSort === 'wpm' ? 'active' : ''}" data-lb-sort="wpm">${escHtml(t.lbSortWpm)}</button>
            <button class="seg-btn ${this.leaderboardSort === 'pvp' ? 'active' : ''}" data-lb-sort="pvp">${escHtml(t.lbSortPvp)}</button>
            <button class="seg-btn ${this.leaderboardSort === 'endless' ? 'active' : ''}" data-lb-sort="endless">${escHtml(t.lbSortEndless)}</button>
          </div>
          <div class="lb-name-edit">
            <input type="text" id="lb-player-name" class="text-input sm" maxlength="18" value="${escHtml(p.playerName)}" placeholder="${escHtml(t.lbNamePlaceholder)}" />
            <button class="btn btn-sm btn-primary" id="btn-lb-save-name">${escHtml(t.lbSetName)}</button>
          </div>
        </div>

        <div class="lb-list">${listContentHtml}</div>
      </div>
    `;

    this.leaderboardOverlay.querySelector('#btn-lb-close')?.addEventListener('click', () => this.closeLeaderboard());
    this.leaderboardOverlay.querySelectorAll<HTMLButtonElement>('[data-lb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.lbTab as 'world' | 'local';
        if (nextTab === this.leaderboardTab) return;
        this.leaderboardTab = nextTab;
        this.renderLeaderboardModal();
        if (nextTab === 'world') void this.refreshWorldLeaderboard();
      });
    });
    this.leaderboardOverlay.querySelector('#btn-lb-goto-local')?.addEventListener('click', () => {
      this.leaderboardTab = 'local';
      this.renderLeaderboardModal();
    });
    this.leaderboardOverlay.querySelector('#btn-lb-google-login')?.addEventListener('click', () => {
      void this.actions.onGoogleLogin();
    });
    this.leaderboardOverlay.querySelector('#btn-lb-logout')?.addEventListener('click', () => {
      void this.actions.onGoogleLogout();
    });
    this.leaderboardOverlay.querySelector('#btn-lb-refresh')?.addEventListener('click', () => {
      void this.refreshWorldLeaderboard();
    });
    this.leaderboardOverlay.querySelector('#btn-lb-retry')?.addEventListener('click', () => {
      void this.refreshWorldLeaderboard();
    });
    this.leaderboardOverlay.querySelectorAll<HTMLButtonElement>('[data-lb-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.leaderboardSort = btn.dataset.lbSort as LeaderboardSort;
        this.renderLeaderboardModal();
        if (this.leaderboardTab === 'world') void this.refreshWorldLeaderboard();
      });
    });
    const saveName = () => {
      const inp = this.leaderboardOverlay.querySelector<HTMLInputElement>('#lb-player-name');
      if (!inp) return;
      const val = inp.value.trim().slice(0, 18) || 'Street Fighter';
      this.actions.onUpdateAppearance({ playerName: val });
      this.renderLeaderboardModal();
      if (this.leaderboardTab === 'world') void this.refreshWorldLeaderboard();
      this.showToast('NAME UPDATED', `Now fighting as ${val}`);
    };
    this.leaderboardOverlay.querySelector('#btn-lb-save-name')?.addEventListener('click', saveName);
  }

  private renderSettingsModal(): void {
    const p = this.latestProfile;
    if (!p) return;
    const prevScroll = this.settingsOverlay.querySelector<HTMLElement>('.settings-card')?.scrollTop ?? 0;
    const t = getUiText(p.uiLang);
    const muted = this.latestMuted;

    this.settingsOverlay.innerHTML = `
      <div class="modal-card settings-card">
        <div class="settings-header">
          <div>
            <div class="modal-title settings-title">${escHtml(t.settingsTitle)}</div>
            <div class="settings-sub">${escHtml(t.settingsSub)}</div>
          </div>
          <button class="btn btn-sm" id="btn-settings-x" aria-label="Close settings">${escHtml(t.close)}</button>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">${escHtml(t.secGameplay)}</div>
          <div class="settings-grid">
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.uiLanguage)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.uiLang === 'id' ? 'active' : ''}" data-set-uilang="id">Indonesia</button>
                <button class="seg-btn ${p.uiLang === 'en' ? 'active' : ''}" data-set-uilang="en">English</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.wordBank)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.lang === 'id' ? 'active' : ''}" data-set-lang="id">Indonesia</button>
                <button class="seg-btn ${p.lang === 'en' ? 'active' : ''}" data-set-lang="en">English</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.arenaLabel)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.preferredArena === 'gang-ruko' ? 'active' : ''}" data-set-arena="gang-ruko">${escHtml(t.arenaGang)}</button>
                <button class="seg-btn ${p.preferredArena === 'pasar-malam' ? 'active' : ''}" data-set-arena="pasar-malam">🎪 ${escHtml(t.arenaPasar)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.arenaTime)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.preferredTime === 'day' ? 'active' : ''}" data-set-time="day">${escHtml(t.day)}</button>
                <button class="seg-btn ${p.preferredTime === 'dusk' ? 'active' : ''}" data-set-time="dusk">${escHtml(t.dusk)}</button>
                <button class="seg-btn ${p.preferredTime === 'night' ? 'active' : ''}" data-set-time="night">${escHtml(t.night)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.weather)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.weather === 'clear' ? 'active' : ''}" data-set-weather="clear">${escHtml(t.clear)}</button>
                <button class="seg-btn ${p.weather === 'rain' ? 'active' : ''}" data-set-weather="rain">${escHtml(t.rain)}</button>
                <button class="seg-btn ${p.weather === 'storm' ? 'active' : ''}" data-set-weather="storm">${escHtml(t.storm)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.cameraAngle)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.cameraStyle === 'brawler' ? 'active' : ''}" data-set-cam="brawler">${escHtml(t.camBrawler)}</button>
                <button class="seg-btn ${p.cameraStyle === 'side' ? 'active' : ''}" data-set-cam="side">${escHtml(t.camSide)}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">${escHtml(t.secAudio)}</div>
          <div class="settings-grid">
            <div class="vol-row">
              <button class="vol-mute-btn ${muted || p.masterVolume === 0 ? 'muted' : ''}" id="btn-set-mute-icon" title="Mute / Unmute" aria-label="Toggle Mute">
                ${muted || p.masterVolume === 0 ? VOL_MUTE_ICON : VOL_ON_ICON}
              </button>
              <div class="vol-col">
                <div class="vol-head">
                  <span class="setting-label">${escHtml(t.masterVol)}</span>
                  <span class="vol-pct" id="val-vol-master">${muted ? escHtml(t.mutedLabel) : `${Math.round(p.masterVolume * 100)}%`}</span>
                </div>
                <input
                  type="range"
                  class="vol-slider"
                  data-vol="master"
                  min="0"
                  max="100"
                  value="${Math.round(p.masterVolume * 100)}"
                  style="--pct:${muted ? 0 : Math.round(p.masterVolume * 100)}%"
                />
              </div>
            </div>

            <div class="vol-row compact">
              <div class="vol-col">
                <div class="vol-head">
                  <span class="setting-label">${escHtml(t.sfxVol)}</span>
                  <span class="vol-pct" id="val-vol-sfx">${Math.round(p.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  class="vol-slider"
                  data-vol="sfx"
                  min="0"
                  max="100"
                  value="${Math.round(p.sfxVolume * 100)}"
                  style="--pct:${Math.round(p.sfxVolume * 100)}%"
                />
              </div>
            </div>

            <div class="vol-row compact">
              <div class="vol-col">
                <div class="vol-head">
                  <span class="setting-label">${escHtml(t.ambienceVol)}</span>
                  <span class="vol-pct" id="val-vol-ambience">${Math.round(p.ambienceVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  class="vol-slider"
                  data-vol="ambience"
                  min="0"
                  max="100"
                  value="${Math.round(p.ambienceVolume * 100)}"
                  style="--pct:${Math.round(p.ambienceVolume * 100)}%"
                />
              </div>
            </div>

            <div class="setting-row">
              <span class="setting-label">${escHtml(t.audioMix)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.audioMode === 'adaptive' ? 'active' : ''}" data-set-audio="adaptive">${escHtml(t.audioAdaptive)}</button>
                <button class="seg-btn ${p.audioMode === 'pure' ? 'active' : ''}" data-set-audio="pure">${escHtml(t.audioPure)}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">${escHtml(t.secGraphics)}</div>
          <div class="settings-grid">
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.graphicsQuality)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.graphicsQuality === 'fast' ? 'active' : ''}" data-set-quality="fast">${escHtml(t.qualFast)}</button>
                <button class="seg-btn ${p.graphicsQuality === 'balanced' ? 'active' : ''}" data-set-quality="balanced">${escHtml(t.qualBalanced)}</button>
                <button class="seg-btn ${p.graphicsQuality === 'high' ? 'active' : ''}" data-set-quality="high">${escHtml(t.qualHigh)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.showBlood)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.showBlood ? 'active' : ''}" data-set-blood="show">${escHtml(t.on)}</button>
                <button class="seg-btn ${!p.showBlood ? 'active' : ''}" data-set-blood="hide">${escHtml(t.off)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.fpsCounter)}</span>
              <div class="seg-group">
                <button class="seg-btn ${p.showFps ? 'active' : ''}" data-set-fps="show">${escHtml(t.show)}</button>
                <button class="seg-btn ${!p.showFps ? 'active' : ''}" data-set-fps="hide">${escHtml(t.hide)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.hitImpactFx)} ${p.isSupporter ? '<span class="tag tag-vip">VIP</span>' : ''}</span>
              <button class="btn btn-sm" id="btn-settings-open-fx">${escHtml(t.hitFxMovedStudio)}</button>
            </div>
            <div class="setting-row-stack">
              <span class="setting-label">${escHtml(t.uiFontStyle)}</span>
              <div class="font-theme-grid">
                ${FONT_THEME_OPTIONS.map(
                  (ft) =>
                    `<button class="font-theme-btn ${p.fontTheme === ft.id ? 'active' : ''}" data-set-font="${ft.id}" style="font-family:${ft.sampleFont};">${ft.label}</button>`
                ).join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="settings-footer">
          <span class="settings-hint">${escHtml(t.settingsHint)}</span>
          <button class="btn btn-primary" id="btn-settings-done">${escHtml(t.done)}</button>
        </div>
      </div>
    `;

    this.settingsOverlay.querySelector('#btn-settings-x')?.addEventListener('click', () => this.closeSettings());
    this.settingsOverlay.querySelector('#btn-settings-done')?.addEventListener('click', () => this.closeSettings());
    const settingsCardEl = this.settingsOverlay.querySelector<HTMLElement>('.settings-card');
    if (settingsCardEl && prevScroll > 0) settingsCardEl.scrollTop = prevScroll;

    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-uilang]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeUiLang(btn.dataset.setUilang as UiLang));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeLang(btn.dataset.setLang as WordLang));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-arena]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeArena(btn.dataset.setArena as ArenaId));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-time]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeTimeOfDay(btn.dataset.setTime as TimeOfDay));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-weather]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeWeather(btn.dataset.setWeather as WeatherMode));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-font]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeFontTheme(btn.dataset.setFont as FontTheme));
    });
    this.settingsOverlay.querySelector('#btn-settings-open-fx')?.addEventListener('click', () => {
      this.closeSettings();
      this.lockerTab = 'fx';
      this.previewCostumeId = p.equippedCostume;
      this.actions.onOpenLocker();
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-cam]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeCameraStyle(btn.dataset.setCam as CameraStyle));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-audio]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeAudioMode(btn.dataset.setAudio as AudioMode));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-quality]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeQuality(btn.dataset.setQuality as GraphicsQuality));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-fps]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeShowFps(btn.dataset.setFps === 'show'));
    });
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-blood]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeShowBlood(btn.dataset.setBlood === 'show'));
    });
    this.settingsOverlay.querySelector('#btn-set-mute-icon')?.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
    this.settingsOverlay.querySelectorAll<HTMLInputElement>('[data-vol]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const ch = slider.dataset.vol as VolumeChannel;
        const pct = Number(slider.value);
        slider.style.setProperty('--pct', `${pct}%`);
        const lbl = this.settingsOverlay.querySelector(`#val-vol-${ch}`);
        if (lbl) lbl.textContent = `${pct}%`;
        if (ch === 'master' && pct > 0 && this.latestMuted) {
          this.latestMuted = false;
          this.actions.onToggleMute();
        }
        this.actions.onChangeVolume(ch, pct / 100);
      });
    });
  }

  private isStageUnlocked(stageIndex: number, profile: PlayerProfile): boolean {
    if (stageIndex <= 0) return true;
    return profile.defeatedStages.includes(stageIndex - 1);
  }

  private getHighestUnlockedStage(profile: PlayerProfile): number {
    let highest = 0;
    for (let i = 1; i < STREET_LADDER.length; i++) {
      if (this.isStageUnlocked(i, profile)) highest = i;
      else break;
    }
    return highest;
  }

  public renderMenu(profile: PlayerProfile, muted = this.latestMuted): void {
    const prevStageScroll = this.root.querySelector<HTMLElement>('.stage-vertical-list')?.scrollTop;
    if (prevStageScroll !== undefined) this.stageListScrollPos = prevStageScroll;
    this.view = 'menu';
    this.hudRefs = null;
    this.latestProfile = profile;
    this.latestMuted = muted;
    const t = getUiText(profile.uiLang);

    const equipped = getCostumeById(profile.equippedCostume, profile.customCostumes);
    const equippedName = getCostumeCopy(equipped, profile.uiLang).name;
    const highestUnlocked = this.getHighestUnlockedStage(profile);
    if (!this.isStageUnlocked(this.selectedStage, profile)) {
      this.selectedStage = highestUnlocked;
    }
    const activeStage = STREET_LADDER[this.selectedStage] ?? STREET_LADDER[0];

    let leftPanelHtml = '';

    if (this.menuPage === 'home') {
      const totalStages = STREET_LADDER.length;
      const nextStageNum = Math.min(totalStages, highestUnlocked + 1);
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="left-menu-head">
            <span class="left-menu-kicker">${escHtml(t.selectMode)}</span>
            <span class="meta-chip">${escHtml(equippedName)}</span>
          </div>

          <div class="mode-stack">
            <button class="mode-nav-btn primary" data-open-page="stages">
              <div class="mnb-main">
                <span class="mnb-title">${escHtml(t.streetLadder)}</span>
                <span class="mnb-sub">${escHtml(t.ladderSub(nextStageNum, totalStages))}</span>
              </div>
              <span class="mnb-badge">${profile.defeatedStages.length}/${totalStages}</span>
            </button>

            <button class="mode-nav-btn mode-nav-soon" data-open-page="findmatch">
              <div class="mnb-main">
                <span class="mnb-title">${escHtml(t.findMatchTitle)}</span>
                <span class="mnb-sub">${escHtml(t.findMatchSub)}</span>
              </div>
              <span class="mnb-badge mnb-badge-soon">${escHtml(t.findMatchComingSoon)}</span>
            </button>

            <button class="mode-nav-btn" data-open-page="pvp">
              <div class="mnb-main">
                <span class="mnb-title">${escHtml(t.onlinePvp)}</span>
                <span class="mnb-sub">${escHtml(
                  this.isGuestOnlineLocked()
                    ? t.pvpSubGuest
                    : this.pvpStatus.state === 'connected'
                      ? t.pvpSubConnected
                      : t.pvpSubIdle
                )}</span>
              </div>
              <span class="mnb-arrow">${this.isGuestOnlineLocked() ? '🔒' : '→'}</span>
            </button>

            <button class="mode-nav-btn" data-open-page="endless">
              <div class="mnb-main">
                <span class="mnb-title">${escHtml(t.endlessSurvival)}</span>
                <span class="mnb-sub">${escHtml(t.endlessSub(profile.bestEndlessWave))}</span>
              </div>
              <span class="mnb-arrow">→</span>
            </button>

            <button class="mode-nav-btn" data-open-page="practice">
              <div class="mnb-main">
                <span class="mnb-title">${escHtml(t.freePractice)}</span>
                <span class="mnb-sub">${escHtml(t.practiceSub)}</span>
              </div>
              <span class="mnb-arrow">→</span>
            </button>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'findmatch') {
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">${escHtml(t.findMatchHeading)}</div>
              <div class="subpage-sub">${escHtml(t.findMatchSub)}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
          </div>

          <div class="findmatch-soon-card">
            <div class="fms-radar">
              <span class="fms-ring"></span>
              <span class="fms-icon">🌐</span>
            </div>
            <span class="fms-stamp">COMING SOON</span>
            <p class="fms-desc">${escHtml(t.findMatchDesc)}</p>
            <div class="mode-pills" style="justify-content:center;">
              <span class="meta-chip">${escHtml(t.findMatchChip1)}</span>
              <span class="meta-chip">${escHtml(t.findMatchChip2)}</span>
              <span class="meta-chip">${escHtml(t.findMatchChip3)}</span>
            </div>
            <div class="fms-note">${escHtml(t.findMatchNote)}</div>
            <button class="btn btn-primary btn-cta full-w" data-open-page="pvp">${escHtml(t.findMatchCtaPvp)}</button>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'stages') {
      const stageRows = STREET_LADDER.map((st) => {
        const unlocked = this.isStageUnlocked(st.stageIndex, profile);
        const cleared = profile.defeatedStages.includes(st.stageIndex);
        const sel = this.selectedStage === st.stageIndex ? 'selected' : '';
        const isNext = unlocked && !cleared;
        const timeLabel = st.timeOfDay === 'day' ? t.day : st.timeOfDay === 'dusk' ? t.dusk : t.night;
        const badgeText = !unlocked
          ? t.stageLockedTag
          : cleared
            ? t.stageCleared
            : isNext
              ? t.stageNext
              : timeLabel.toUpperCase();
        const badgeClass = !unlocked ? 'locked' : cleared ? 'cleared' : isNext ? 'next' : '';
        const isPasar = st.arena === 'pasar-malam';

        return `
          <button class="stage-row-btn ${sel} ${unlocked ? '' : 'locked'}" data-stage="${st.stageIndex}" data-stage-locked="${unlocked ? '0' : '1'}">
            <div class="sr-num ${isPasar ? 'sr-num-pasar' : ''}">${st.stageIndex + 1}</div>
            <div class="sr-info">
              <div class="sr-name">${escHtml(st.name)} ${isPasar ? '<span class="tag tag-pasar">🎪 PASAR MALAM</span>' : ''}</div>
              <div class="sr-sub">${unlocked ? escHtml(st.title.replace(/^Stage \d+ — /, '')) : escHtml(t.stageUnlockRule(st.stageIndex))}</div>
            </div>
            <span class="st-badge ${badgeClass}">${escHtml(badgeText)}</span>
          </button>
        `;
      }).join('');

      leftPanelHtml = `
        <div class="dock-panel left-menu-card stages-panel pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">${escHtml(t.streetLadder)}</div>
              <div class="subpage-sub">${escHtml(t.stagesSub(profile.defeatedStages.length, STREET_LADDER.length))}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
          </div>

          <div class="stage-vertical-list">${stageRows}</div>

          <div class="stage-selected-box">
            <div class="ss-title">${escHtml(activeStage.title)}</div>
            <div class="ss-gimmick">${escHtml(activeStage.gimmickLabel)}</div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.weather)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">${escHtml(t.clear)}</button>
                <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">${escHtml(t.rain)}</button>
                <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">${escHtml(t.storm)}</button>
              </div>
            </div>
            <button class="btn btn-primary btn-cta full-w" id="btn-play-stage">${escHtml(t.fightStage(this.selectedStage + 1))}</button>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'pvp') {
      if (this.isGuestOnlineLocked()) {
        leftPanelHtml = `
          <div class="dock-panel left-menu-card pointer-on">
            <div class="subpage-head">
              <div>
                <div class="subpage-title">${escHtml(t.onlinePvp)}</div>
                <div class="subpage-sub">${escHtml(t.pvpSubGuest)}</div>
              </div>
              <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
            </div>
            <div class="guest-lock-card">
              <div class="glc-icon">⚔️</div>
              <div class="glc-title">${escHtml(t.pvpGuestTitle)}</div>
              <p class="glc-desc">${escHtml(t.pvpGuestDesc)}</p>
              <button class="btn btn-google auth-gate-cta" id="btn-pvp-google-login">
                ${GOOGLE_G_ICON}
                <span>${escHtml(t.lbGoogleLogin)}</span>
              </button>
            </div>
          </div>
        `;
      } else {
      const ps = this.pvpStatus;
      const isConn = ps.state === 'connected' || ps.state === 'in_match';
      const isWaiting = ps.state === 'waiting' || ps.state === 'creating';

      const roomBlock =
        isConn && ps.opponent
          ? `
            <div class="pvp-connected-box vertical">
              <div class="pvp-conn-badge">CONNECTED • ${(ps.transport ?? 'webrtc').toUpperCase()}</div>
              <div class="pvp-vs-title">${escHtml(profile.playerName)} <span class="vs-sep">VS</span> ${escHtml(ps.opponent.name)}</div>
              <div class="pvp-opp-meta">${escHtml(t.pvpOppMeta(ps.opponent.costume.name, ps.opponent.leaderboard.bestWpm))}</div>
              <div class="pvp-actions-row">
                ${
                  ps.role === 'host'
                    ? `<button class="btn btn-primary btn-cta full-w" id="btn-pvp-start">${escHtml(t.startPvpDuel)}</button>`
                    : `<span class="meta-chip">${escHtml(t.waitingHost)}</span>`
                }
                <button class="btn btn-sm" id="btn-pvp-leave">${escHtml(t.leave)}</button>
              </div>
            </div>
          `
          : `
            <div class="pvp-stack">
              <div class="pvp-col">
                <div class="pvp-col-title">${escHtml(t.hostRoom)}</div>
                ${
                  isWaiting
                    ? `
                      <div class="pvp-code-box">
                        <span class="pvp-code">${ps.roomCode}</span>
                        <button class="btn btn-sm btn-primary" id="btn-pvp-copy-link">${escHtml(t.copyLink)}</button>
                        <button class="btn btn-sm" id="btn-pvp-leave">${escHtml(t.cancel)}</button>
                      </div>
                    `
                    : `<button class="btn btn-primary full-w" id="btn-pvp-create">${escHtml(t.createFriendRoom)}</button>`
                }
              </div>
              <div class="pvp-col">
                <div class="pvp-col-title">${escHtml(t.joinFriendRoom)}</div>
                <div class="pvp-join-row">
                  <input type="text" id="inp-pvp-code" class="text-input" maxlength="8" placeholder="${escHtml(t.roomCodePlaceholder)}" value="${escHtml(this.joinCodeInput)}" />
                  <button class="btn btn-primary" id="btn-pvp-join">${escHtml(t.joinBtn)}</button>
                </div>
              </div>
            </div>
          `;

      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">${escHtml(t.onlinePvp)}</div>
              <div class="subpage-sub">${escHtml(t.pvpRecord(profile.pvpWins, profile.pvpLosses))}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
          </div>
          ${roomBlock}
          <div class="left-sub-footer">
            <div class="meta-text">${escHtml(ps.statusText)}</div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.pvpRoundsLabel)}</span>
              <div class="seg-group">
                <button class="seg-btn ${this.pvpRoundsToWin === 1 ? 'active' : ''}" data-pvp-rounds="1" ${isConn && ps.role === 'guest' ? 'disabled' : ''}>BO1</button>
                <button class="seg-btn ${this.pvpRoundsToWin === 2 ? 'active' : ''}" data-pvp-rounds="2" ${isConn && ps.role === 'guest' ? 'disabled' : ''}>BO3</button>
                <button class="seg-btn ${this.pvpRoundsToWin === 3 ? 'active' : ''}" data-pvp-rounds="3" ${isConn && ps.role === 'guest' ? 'disabled' : ''}>BO5</button>
                <button class="seg-btn ${this.pvpRoundsToWin === 4 ? 'active' : ''}" data-pvp-rounds="4" ${isConn && ps.role === 'guest' ? 'disabled' : ''}>BO7</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.arenaLabel)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.preferredArena === 'gang-ruko' ? 'active' : ''}" data-arena="gang-ruko">${escHtml(t.arenaGang)}</button>
                <button class="seg-btn ${profile.preferredArena === 'pasar-malam' ? 'active' : ''}" data-arena="pasar-malam">🎪 ${escHtml(t.arenaPasar)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.arenaTime)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">${escHtml(t.day)}</button>
                <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">${escHtml(t.dusk)}</button>
                <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">${escHtml(t.night)}</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">${escHtml(t.weather)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">${escHtml(t.clear)}</button>
                <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">${escHtml(t.rain)}</button>
                <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">${escHtml(t.storm)}</button>
              </div>
            </div>
          </div>
        </div>
      `;
      }
    } else if (this.menuPage === 'endless') {
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">${escHtml(t.endlessSurvival)}</div>
              <div class="subpage-sub">${escHtml(t.bestWaveLabel(profile.bestEndlessWave))}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
          </div>
          <p class="mode-brief-desc">${escHtml(t.endlessDesc)}</p>
          <div class="mode-pills">
            <span class="meta-chip">${escHtml(t.oneLife)}</span>
            <span class="meta-chip">${escHtml(t.wordBankTag(profile.lang.toUpperCase()))}</span>
            <span class="meta-chip">${escHtml(equippedName)}</span>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.arenaLabel)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredArena === 'gang-ruko' ? 'active' : ''}" data-arena="gang-ruko">${escHtml(t.arenaGang)}</button>
              <button class="seg-btn ${profile.preferredArena === 'pasar-malam' ? 'active' : ''}" data-arena="pasar-malam">🎪 ${escHtml(t.arenaPasar)}</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.arenaTime)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">${escHtml(t.day)}</button>
              <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">${escHtml(t.dusk)}</button>
              <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">${escHtml(t.night)}</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.weather)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">${escHtml(t.clear)}</button>
              <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">${escHtml(t.rain)}</button>
              <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">${escHtml(t.storm)}</button>
            </div>
          </div>
          <button class="btn btn-primary btn-cta full-w" id="btn-play-endless">${escHtml(t.startEndless)}</button>
        </div>
      `;
    } else {
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">${escHtml(t.freePractice)}</div>
              <div class="subpage-sub">${escHtml(t.practiceSub)}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">${escHtml(t.backArrow)}</button>
          </div>
          <p class="mode-brief-desc">${escHtml(t.practiceDesc)}</p>
          <div class="mode-pills">
            <span class="meta-chip">${escHtml(t.noDamagePenalty)}</span>
            <span class="meta-chip">${escHtml(t.wordBankTag(profile.lang.toUpperCase()))}</span>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.arenaLabel)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredArena === 'gang-ruko' ? 'active' : ''}" data-arena="gang-ruko">${escHtml(t.arenaGang)}</button>
              <button class="seg-btn ${profile.preferredArena === 'pasar-malam' ? 'active' : ''}" data-arena="pasar-malam">🎪 ${escHtml(t.arenaPasar)}</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.arenaTime)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">${escHtml(t.day)}</button>
              <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">${escHtml(t.dusk)}</button>
              <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">${escHtml(t.night)}</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">${escHtml(t.weather)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">${escHtml(t.clear)}</button>
              <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">${escHtml(t.rain)}</button>
              <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">${escHtml(t.storm)}</button>
            </div>
          </div>
          <button class="btn btn-primary btn-cta full-w" id="btn-play-practice">${escHtml(t.enterPractice)}</button>
        </div>
      `;
    }

    const { hasMythic, hasHero } = this.getOwnedPackFlags(profile);
    const brandBadgePrefix =
      hasMythic && hasHero
        ? '★ VIP • ⚡ HERO • '
        : hasHero
          ? '⚡ HERO • '
          : hasMythic
            ? '★ VIP • '
            : this.isGuestOnlineLocked()
              ? `${escHtml(t.guestTag)} • `
              : '';
    const supportNavLabel = hasMythic ? t.vip : hasHero ? t.hero : t.support;

    this.root.innerHTML = `
      <div class="menu-shell left-layout">
        <div class="menu-topbar">
          <div class="brand-block">
            <h1 class="brand-title">KEYSTRIKE</h1>
            <div class="brand-pill">${brandBadgePrefix}${escHtml(profile.playerName.toUpperCase())} • ${escHtml(t.brandTagline)}</div>
          </div>

          <div class="topbar-right pointer-on">
            <div class="top-record-strip">
              <div class="rec-cell"><div class="rec-val">${profile.bestWpm}</div><div class="rec-lbl">${escHtml(t.bestWpm)}</div></div>
              <div class="rec-cell"><div class="rec-val">${profile.defeatedStages.length}/${STREET_LADDER.length}</div><div class="rec-lbl">${escHtml(t.stages)}</div></div>
              <div class="rec-cell"><div class="rec-val">${profile.totalWins}</div><div class="rec-lbl">${escHtml(t.wins)}</div></div>
            </div>
            <div class="topbar-nav">
              ${
                this.cloudUser
                  ? `<button class="btn btn-icon btn-account signed-in" id="btn-google-account">
                      ${
                        this.cloudUser.avatarUrl
                          ? `<img class="nav-avatar" src="${escHtml(this.cloudUser.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`
                          : `<span class="nav-avatar-dot">☁</span>`
                      }
                      <span>${escHtml(profile.playerName.split(' ')[0].slice(0, 10))}</span>
                    </button>`
                  : `<button class="btn btn-icon btn-google-top" id="btn-google-signin">
                      ${GOOGLE_G_ICON}
                      <span>${escHtml(t.login)}</span>
                    </button>`
              }
              <button class="btn btn-icon btn-support ${hasMythic || hasHero ? 'vip-active' : ''}" id="btn-open-support">
                ${SUPPORT_ICON}
                <span>${escHtml(supportNavLabel)}</span>
              </button>
              <button class="btn btn-icon" id="btn-open-leaderboard">
                ${TROPHY_ICON}
                <span>${escHtml(t.ranks)}</span>
              </button>
              <button class="btn btn-icon" id="btn-open-locker">
                ${LOCKER_ICON}
                <span>${escHtml(t.studio)}</span>
                <span class="btn-count">${profile.unlockedCostumes.length}/${COSTUMES.length}</span>
              </button>
              <button class="btn btn-icon" id="btn-open-settings" aria-label="Settings">
                ${GEAR_ICON}
                <span>${escHtml(t.settings)}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="menu-left-rail">
          ${leftPanelHtml}
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('[data-open-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = btn.dataset.openPage as MenuPage;
        this.menuPage = nextPage;
        if (nextPage === 'stages') {
          this.selectedStage = this.getHighestUnlockedStage(profile);
          this.actions.onPreviewStage(this.selectedStage);
        }
        this.renderMenu(profile, this.latestMuted);
      });
    });

    const stageListEl = this.root.querySelector<HTMLElement>('.stage-vertical-list');
    if (stageListEl && this.stageListScrollPos > 0) {
      stageListEl.scrollTop = this.stageListScrollPos;
    }

    this.root.querySelector('#btn-menu-back')?.addEventListener('click', () => {
      this.menuPage = 'home';
      this.renderMenu(profile, this.latestMuted);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.stage);
        if (btn.dataset.stageLocked === '1') {
          this.showToast('STAGE LOCKED', `Kalahkan Stage ${idx} terlebih dahulu untuk membuka Stage ${idx + 1}!`);
          return;
        }
        this.selectedStage = idx;
        this.actions.onPreviewStage(idx);
        this.renderMenu(profile, this.latestMuted);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-arena]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeArena(btn.dataset.arena as ArenaId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeTimeOfDay(btn.dataset.time as TimeOfDay));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeWeather(btn.dataset.weather as WeatherMode));
    });

    this.root.querySelector('#btn-play-stage')?.addEventListener('click', () => {
      if (!this.isStageUnlocked(this.selectedStage, profile)) {
        this.showToast('STAGE LOCKED', `Kalahkan Stage ${this.selectedStage} terlebih dahulu!`);
        return;
      }
      this.actions.onStartMatch('ladder', this.selectedStage);
    });

    this.root.querySelector('#btn-play-endless')?.addEventListener('click', () => {
      this.actions.onStartMatch('endless', 0);
    });

    this.root.querySelector('#btn-play-practice')?.addEventListener('click', () => {
      this.actions.onStartMatch('practice', 0);
    });

    // Online PvP buttons
    this.root.querySelector('#btn-pvp-google-login')?.addEventListener('click', () => {
      if (this.joinCodeInput.trim().length >= 4) {
        try {
          sessionStorage.setItem('keystrike_pending_room', this.joinCodeInput.trim().toUpperCase());
        } catch {
          // ignore storage error
        }
      }
      void this.actions.onGoogleLogin();
    });
    this.root.querySelector('#btn-pvp-create')?.addEventListener('click', () => this.actions.onPvpCreateRoom());
    this.root.querySelector('#btn-pvp-join')?.addEventListener('click', () => {
      const inp = this.root.querySelector<HTMLInputElement>('#inp-pvp-code');
      const code = (inp?.value ?? this.joinCodeInput).trim().toUpperCase();
      this.joinCodeInput = code;
      this.actions.onPvpJoinRoom(code);
    });
    this.root.querySelector<HTMLInputElement>('#inp-pvp-code')?.addEventListener('input', (e) => {
      this.joinCodeInput = (e.target as HTMLInputElement).value.toUpperCase();
    });
    this.root.querySelector('#btn-pvp-copy-link')?.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}?room=${this.pvpStatus.roomCode}`;
      void navigator.clipboard?.writeText(url);
      this.showToast('INVITE COPIED', `Share code ${this.pvpStatus.roomCode} or link with your friend!`);
    });
    this.root.querySelector('#btn-pvp-start')?.addEventListener('click', () => this.actions.onPvpStartMatch());
    this.root.querySelector('#btn-pvp-leave')?.addEventListener('click', () => this.actions.onPvpDisconnect());
    this.root.querySelectorAll<HTMLButtonElement>('[data-pvp-rounds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.pvpRounds) as 1 | 2 | 3 | 4;
        if (val >= 1 && val <= 4) this.actions.onChangePvpRounds(val);
      });
    });

    this.root.querySelector('#btn-google-signin')?.addEventListener('click', () => {
      if (!cloudService.isConfigured()) {
        this.openLeaderboard(profile);
        return;
      }
      void this.actions.onGoogleLogin();
    });

    this.root.querySelector('#btn-google-account')?.addEventListener('click', () => {
      this.openLeaderboard(profile);
    });

    this.root.querySelector('#btn-open-support')?.addEventListener('click', () => {
      this.redeemFeedback = null;
      this.openSupport(profile);
    });

    this.root.querySelector('#btn-open-leaderboard')?.addEventListener('click', () => {
      this.openLeaderboard(profile);
    });

    this.root.querySelector('#btn-open-locker')?.addEventListener('click', () => {
      this.previewCostumeId = profile.equippedCostume;
      this.studioDraft = { ...(profile.customCostumes[0] ?? createDefaultCustomCostume()) };
      this.studioDraft.gearKeys = [...this.studioDraft.gearKeys];
      this.studioDraft.headAccessories = [...this.studioDraft.headAccessories];
      this.actions.onOpenLocker();
    });

    this.root.querySelector('#btn-open-settings')?.addEventListener('click', () => {
      this.openSettings(profile, this.latestMuted);
    });
  }

  public renderLocker(profile: PlayerProfile): void {
    // Capture current scroll offset before DOM rebuild so clicking any item NEVER jumps back to top!
    if (this.view === 'locker') {
      const activeScrollEl = this.root.querySelector<HTMLElement>('.locker-list, .studio-scroll');
      if (activeScrollEl) {
        this.lockerScrollPos[this.lastRenderedLockerTab] = activeScrollEl.scrollTop;
      }
    }
    this.view = 'locker';
    this.hudRefs = null;
    this.latestProfile = profile;
    this.lastRenderedLockerTab = this.lockerTab;
    const t = getUiText(profile.uiLang);

    let tabContentHtml = '';
    let footerHtml = '';

    if (this.lockerTab === 'outfits') {
      const allOutfits = [
        ...profile.customCostumes.map((c) => getCostumeById(c.id, profile.customCostumes)),
        ...COSTUMES,
      ];
      const filteredOutfits = allOutfits.filter((c) => {
        if (this.outfitFilter === 'all') return true;
        if (this.outfitFilter === 'diy') return Boolean(c.isCustom);
        if (this.outfitFilter === 'vip') return Boolean(c.supporterOnly || c.originTag === 'PRESTIGE');
        return !c.supporterOnly && !c.isCustom && c.originTag !== 'PRESTIGE';
      });
      const preview = getCostumeById(this.previewCostumeId, profile.customCostumes);
      const previewCopy = getCostumeCopy(preview, profile.uiLang);
      const isUnlocked = Boolean(preview.isCustom) || profile.unlockedCostumes.includes(preview.id);
      const isEquipped = profile.equippedCostume === preview.id;

      const listHtml = filteredOutfits
        .map((c) => {
          const copy = getCostumeCopy(c, profile.uiLang);
          const unlocked = Boolean(c.isCustom) || profile.unlockedCostumes.includes(c.id);
          const eq = profile.equippedCostume === c.id;
          const active = this.previewCostumeId === c.id ? 'active' : '';
          return `
            <button class="costume-row ${active} ${unlocked ? '' : 'locked'}" data-costume="${c.id}">
              <div class="swatch" style="background:${c.torsoColor};">
                <div class="swatch-accent" style="background:${c.accentColor};"></div>
              </div>
              <div class="c-meta">
                <div class="c-head">
                  <span class="c-title">${escHtml(copy.name)}</span>
                  <div style="display:flex;gap:4px;">
                    ${c.originTag === 'CUSTOM' ? '<span class="tag tag-friend">DIY</span>' : c.originTag === 'PRESTIGE' ? '<span class="tag tag-prestige">★ 24K</span>' : c.vipPack === 'superhero_pack' ? '<span class="tag tag-hero">⚡ HERO</span>' : c.originTag === 'VIP' ? '<span class="tag tag-vip">★ VIP</span>' : c.originTag === 'ID' ? '<span class="tag tag-id">ID</span>' : ''}
                    ${eq ? `<span class="tag tag-eq">${escHtml(t.tagEquipped)}</span>` : unlocked ? '' : `<span class="tag tag-lock">${escHtml(t.tagLocked)}</span>`}
                  </div>
                </div>
                <div class="c-desc">${escHtml(copy.description)}</div>
                ${
                  !unlocked
                    ? `<div class="c-hint">${
                        c.id === 'sovereign-gold-24k'
                          ? `${escHtml(t.labelProgress)} ${escHtml(getGoldPrestigeProgress(profile, profile.uiLang))}`
                          : `${escHtml(t.labelUnlock)} ${escHtml(copy.unlockHint)}`
                      }</div>`
                    : ''
                }
              </div>
            </button>
          `;
        })
        .join('');

      tabContentHtml = `
        <div class="outfit-filter-bar">
          <button class="of-pill ${this.outfitFilter === 'all' ? 'active' : ''}" data-outfit-filter="all">${escHtml(t.filterAll)}</button>
          <button class="of-pill ${this.outfitFilter === 'free' ? 'active' : ''}" data-outfit-filter="free">${escHtml(t.filterFree)}</button>
          <button class="of-pill ${this.outfitFilter === 'vip' ? 'active' : ''}" data-outfit-filter="vip">${escHtml(t.filterVip)}</button>
          <button class="of-pill ${this.outfitFilter === 'diy' ? 'active' : ''}" data-outfit-filter="diy">${escHtml(t.filterDiy)}</button>
        </div>
        <div class="locker-list">${listHtml}</div>
      `;
      const isVipLocked = !isUnlocked && Boolean(preview.supporterOnly);
      footerHtml = `
        <div class="locker-footer">
          <div style="font-size:12px;color:var(--ash);font-weight:600;">
            ${
              isUnlocked
                ? escHtml(previewCopy.subtitle)
                : preview.id === 'sovereign-gold-24k'
                  ? `${escHtml(t.labelGrandmasterGoal)} ${escHtml(getGoldPrestigeProgress(profile, profile.uiLang))}`
                  : `${escHtml(t.labelGoal)} ${escHtml(previewCopy.unlockHint)}`
            }
          </div>
          ${
            isVipLocked
              ? `<button class="btn btn-primary" id="btn-locker-vip">${escHtml(preview.vipPack === 'superhero_pack' ? t.btnUnlockHero : t.btnUnlockVip)}</button>`
              : `<button
                  class="btn ${isUnlocked && !isEquipped ? 'btn-primary' : ''}"
                  id="btn-equip-costume"
                  ${!isUnlocked || isEquipped ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}
                >
                  ${escHtml(isEquipped ? t.btnEquipped : isUnlocked ? t.btnEquip : t.btnLocked)}
                </button>`
          }
        </div>
      `;
    } else if (this.lockerTab === 'character') {
      const skinSwatches = SKIN_TONE_PRESETS.map(
        (s) =>
          `<button class="color-dot ${profile.skinTone.toLowerCase() === s.hex.toLowerCase() ? 'active' : ''}" data-skin="${s.hex}" title="${s.name}" style="background:${s.hex};"></button>`
      ).join('');
      const hairSwatches = HAIR_COLOR_PRESETS.map(
        (h) =>
          `<button class="color-dot ${profile.hairColor.toLowerCase() === h.hex.toLowerCase() ? 'active' : ''}" data-hair-col="${h.hex}" title="${h.name}" style="background:${h.hex};"></button>`
      ).join('');
      const hairBtns = HAIR_STYLES.map(
        (h) =>
          `<button class="chip-btn ${profile.hairStyle === h.id ? 'active' : ''}" data-hair-style="${h.id}">${h.label}</button>`
      ).join('');

      tabContentHtml = `
        <div class="studio-scroll">
          <div class="studio-group">
            <label class="studio-label">${escHtml(t.charNameLabel)}</label>
            <input type="text" id="inp-char-name" class="text-input" maxlength="18" value="${escHtml(profile.playerName)}" />
          </div>

          <div class="studio-group">
            <div class="studio-label-row">
              <label class="studio-label">${escHtml(t.charSkinLabel)}</label>
              <input type="color" id="inp-skin-custom" class="color-picker-mini" value="${profile.skinTone}" />
            </div>
            <div class="swatch-row">${skinSwatches}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.charHairStyleLabel)}</label>
            <div class="chip-grid">${hairBtns}</div>
          </div>

          <div class="studio-group">
            <div class="studio-label-row">
              <label class="studio-label">${escHtml(t.charHairColorLabel)}</label>
              <input type="color" id="inp-hair-custom" class="color-picker-mini" value="${profile.hairColor}" />
            </div>
            <div class="swatch-row">${hairSwatches}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.charStanceLabel)}</label>
            <div class="chip-grid">
              ${STANCE_OPTIONS.map(
                (st) =>
                  `<button class="chip-btn ${profile.stance === st.id ? 'active' : ''}" data-stance="${st.id}">${st.label}</button>`
              ).join('')}
            </div>
          </div>
        </div>
      `;
      footerHtml = `
        <div class="locker-footer">
          <div style="font-size:11.5px;color:var(--ash);font-weight:600;">${escHtml(t.charFooterNote)}</div>
          <button class="btn btn-primary btn-sm" id="btn-char-done">${escHtml(t.done)}</button>
        </div>
      `;
    } else if (this.lockerTab === 'fx') {
      const ownsHero =
        profile.ownedPacks.includes('superhero_pack') ||
        SUPERHERO_COSTUME_IDS.every((id) => profile.unlockedCostumes.includes(id));

      const fxCardsHtml = HIT_FX_THEME_OPTIONS.map((fx) => {
        const locked =
          fx.packRequired === 'superhero_pack'
            ? !ownsHero
            : fx.supporterOnly && !profile.isSupporter;
        const active = profile.hitFxTheme === fx.id;
        const desc = t.fxDescMap[fx.id] ?? '';
        const packBadge =
          fx.packRequired === 'superhero_pack'
            ? '<span class="tag tag-hero">⚡ HERO</span>'
            : fx.supporterOnly
              ? '<span class="tag tag-vip">★ VIP</span>'
              : '<span class="tag tag-id">FREE</span>';

        return `
          <button class="studio-fx-card ${active ? 'active' : ''} ${locked ? 'locked' : ''}" data-studio-fx="${fx.id}" data-fx-locked="${locked ? '1' : '0'}">
            <div class="sfx-orb" style="--fx-col:${fx.swatch};">
              <span class="sfx-orb-core"></span>
            </div>
            <div class="sfx-body">
              <div class="sfx-head">
                <span class="sfx-title">${locked ? '🔒 ' : ''}${escHtml(fx.label)}</span>
                <div style="display:flex;gap:4px;align-items:center;">
                  ${packBadge}
                  ${active ? `<span class="tag tag-eq">${escHtml(t.tagEquipped)}</span>` : ''}
                </div>
              </div>
              <div class="sfx-desc">${escHtml(desc)}</div>
            </div>
          </button>
        `;
      }).join('');

      tabContentHtml = `
        <div class="studio-scroll">
          <div class="fx-studio-banner">
            <div class="fx-sb-title">${escHtml(t.fxSectionTitle)}</div>
            <div class="fx-sb-sub">${escHtml(t.fxSectionSub)}</div>
          </div>

          <div class="studio-aura-row">
            <span class="studio-label" style="margin:0;">${escHtml(t.fxAuraLabel)}</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.showAura ? 'active' : ''}" data-aura="on">${escHtml(t.on)}</button>
              <button class="seg-btn ${!profile.showAura ? 'active' : ''}" data-aura="off">${escHtml(t.off)}</button>
            </div>
          </div>

          <div class="studio-fx-list">${fxCardsHtml}</div>
        </div>
      `;
      footerHtml = `
        <div class="locker-footer">
          <button class="btn btn-sm" id="btn-test-hit-fx">${escHtml(t.fxTestBtn)}</button>
          <button class="btn btn-primary btn-sm" id="btn-fx-done">${escHtml(t.done)}</button>
        </div>
      `;
    } else {
      // CUSTOM OUTFIT STUDIO (DIY!) — parts unlock as player earns costumes through stages & fights
      const unlockedParts = getUnlockedDiyParts(profile.unlockedCostumes);
      this.studioDraft = sanitizeCustomCostume(this.studioDraft, profile.unlockedCostumes);
      const d = this.studioDraft;

      const patternChips = PATTERN_OPTIONS.map((pt) => {
        const isUnlocked = unlockedParts.patterns.has(pt.id);
        const hint = isUnlocked ? pt.label : getDiyPartUnlockHint('pattern', pt.id, profile.uiLang);
        return `<button class="chip-btn ${d.pattern === pt.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-pattern="${pt.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${pt.label}</button>`;
      }).join('');

      const pantsChips = PANTS_STYLE_OPTIONS.map((ps) => {
        const isUnlocked = unlockedParts.pantsStyles.has(ps.id);
        const hint = isUnlocked ? ps.label : getDiyPartUnlockHint('pantsStyle', ps.id, profile.uiLang);
        return `<button class="chip-btn ${(d.pantsStyle ?? 'cargo') === ps.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-pants="${ps.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${ps.label}</button>`;
      }).join('');

      const shoeChips = SHOE_STYLE_OPTIONS.map((sh) => {
        const isUnlocked = unlockedParts.shoeStyles.has(sh.id);
        const hint = isUnlocked ? sh.label : getDiyPartUnlockHint('shoeStyle', sh.id, profile.uiLang);
        return `<button class="chip-btn ${(d.shoeStyle ?? 'sneakers') === sh.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-shoe="${sh.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${sh.label}</button>`;
      }).join('');

      const gearChips = GEAR_TOGGLE_ITEMS.map((g) => {
        const isUnlocked = unlockedParts.gear.has(g.key);
        const hint = isUnlocked ? g.label : getDiyPartUnlockHint('gear', g.key, profile.uiLang);
        return `<button class="chip-btn ${d.gearKeys.includes(g.key) ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-gear="${g.key}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${g.label}</button>`;
      }).join('');

      const sleevelessUnlocked = unlockedParts.sleeveless;
      const sleevelessHint = sleevelessUnlocked
        ? t.diySleeveless
        : getDiyPartUnlockHint('sleeveless', 'sleeveless', profile.uiLang);

      const accChips = HEAD_ACCESSORY_ITEMS.map((a) => {
        const isUnlocked = unlockedParts.headAccessories.has(a.key);
        const hint = isUnlocked ? a.label : getDiyPartUnlockHint('headAccessory', a.key, profile.uiLang);
        return `<button class="chip-btn ${d.headAccessories.includes(a.key) ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-acc="${a.key}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${a.label}</button>`;
      }).join('');

      const special3dChips =
        `<button class="chip-btn ${!d.propSet && !d.vipSet ? 'active' : ''}" data-st-special-kind="none" data-st-special-id="" data-locked="0">${profile.uiLang === 'id' ? 'Polos (Tanpa Set 3D)' : 'None'}</button>` +
        SPECIAL_3D_GEAR_OPTIONS.map((sp) => {
          const isUnlocked =
            sp.kind === 'prop'
              ? unlockedParts.propSets.has(sp.id as StreetPropSetId)
              : unlockedParts.vipSets.has(sp.id as VipGearSetId);
          const isActive =
            sp.kind === 'prop' ? d.propSet === sp.id : d.vipSet === sp.id;
          const hint = isUnlocked
            ? sp.label
            : getDiyPartUnlockHint(sp.kind === 'prop' ? 'propSet' : 'vipSet', sp.id, profile.uiLang);
          return `<button class="chip-btn ${isActive ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-special-kind="${sp.kind}" data-st-special-id="${sp.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${sp.label}</button>`;
        }).join('');

      const helmetUnlocked = unlockedParts.gear.has('Helmet_Ojol');
      const anyHeadAccUnlocked = unlockedParts.headAccessories.size > 0;

      tabContentHtml = `
        <div class="studio-scroll">
          <div class="diy-progress-banner">
            <strong>${escHtml(t.diyBannerTitle)}</strong>
            <span>${escHtml(
              t.diyBannerCounts(
                unlockedParts.patterns.size,
                PATTERN_OPTIONS.length,
                unlockedParts.pantsStyles.size,
                PANTS_STYLE_OPTIONS.length,
                unlockedParts.shoeStyles.size,
                SHOE_STYLE_OPTIONS.length,
                unlockedParts.gear.size,
                GEAR_TOGGLE_ITEMS.length
              )
            )}</span>
            <small>${escHtml(t.diyBannerHint)}</small>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyNameLabel)}</label>
            <input type="text" id="st-name" class="text-input" maxlength="22" value="${escHtml(d.name)}" />
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyTopLabel)}</label>
            <div class="chip-grid">${patternChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyPantsLabel)}</label>
            <div class="chip-grid">${pantsChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyShoesLabel)}</label>
            <div class="chip-grid">${shoeChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyColorsLabel)}</label>
            <div class="color-grid">
              <label class="color-cell"><span>${escHtml(t.colTop)}</span><input type="color" data-st-col="torsoColor" value="${d.torsoColor}" /></label>
              <label class="color-cell"><span>${escHtml(t.colAccent)}</span><input type="color" data-st-col="accentColor" value="${d.accentColor}" /></label>
              <label class="color-cell"><span>${escHtml(t.colInner)}</span><input type="color" data-st-col="undershirtColor" value="${d.undershirtColor}" /></label>
              <label class="color-cell"><span>${escHtml(t.colPants)}</span><input type="color" data-st-col="pantsColor" value="${d.pantsColor}" /></label>
              <label class="color-cell"><span>${escHtml(t.colShoes)}</span><input type="color" data-st-col="shoeColor" value="${d.shoeColor}" /></label>
              <label class="color-cell"><span>${escHtml(t.colSole)}</span><input type="color" data-st-col="soleColor" value="${d.soleColor ?? '#eee9df'}" /></label>
              <label class="color-cell"><span>${escHtml(t.colWraps)}</span><input type="color" data-st-col="wrapColor" value="${d.wrapColor}" /></label>
              ${helmetUnlocked ? `<label class="color-cell"><span>${escHtml(t.colHelmet)}</span><input type="color" data-st-col="helmetColor" value="${d.helmetColor}" /></label>` : ''}
              ${anyHeadAccUnlocked ? `<label class="color-cell"><span>${escHtml(t.colHeadgear)}</span><input type="color" data-st-col="headAccessoryColor" value="${d.headAccessoryColor}" /></label>` : ''}
            </div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyGearLabel)}</label>
            <div class="chip-grid">
              ${gearChips}
              <button class="chip-btn ${d.sleeveless ? 'active' : ''} ${sleevelessUnlocked ? '' : 'locked-chip'}" id="btn-st-sleeveless" data-locked="${sleevelessUnlocked ? '0' : '1'}" title="${escHtml(sleevelessHint)}">${sleevelessUnlocked ? '' : '🔒 '}${escHtml(t.diySleeveless)}</button>
            </div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${escHtml(t.diyHeadAccLabel)}</label>
            <div class="chip-grid">${accChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">${profile.uiLang === 'id' ? 'SET AKSESORI 3D KHUSUS (STAGE 11–20, VIP & HERO)' : 'SPECIAL 3D GEAR SETS (STAGES 11–20, VIP & HERO)'}</label>
            <div class="chip-grid">${special3dChips}</div>
          </div>
        </div>
      `;
      footerHtml = `
        <div class="locker-footer">
          <button class="btn btn-sm" id="btn-st-new">${escHtml(t.diyNewSlot)}</button>
          <button class="btn btn-primary" id="btn-st-save">${escHtml(t.diySaveEquip)}</button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="locker-shell">
        <div class="locker-stage-controls pointer-on ${this.lockerEnvOpen ? 'mobile-open' : ''}">
          <button type="button" class="locker-env-toggle" id="btn-locker-env-toggle">
            <span>🌍 ${profile.uiLang === 'id' ? 'Arena & Cuaca' : 'Arena & Weather'}</span>
            <span class="let-arrow">${this.lockerEnvOpen ? '▲' : '▼'}</span>
          </button>
          <div class="locker-env-body">
            <div class="locker-orbit-hint">${escHtml(t.studioOrbitHint)}</div>
            <div class="locker-control-row">
              <span class="locker-ctrl-lbl">${escHtml(t.arenaLabel)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.preferredArena === 'gang-ruko' ? 'active' : ''}" data-arena="gang-ruko">${escHtml(t.arenaGang)}</button>
                <button class="seg-btn ${profile.preferredArena === 'pasar-malam' ? 'active' : ''}" data-arena="pasar-malam">🎪 ${escHtml(t.arenaPasar)}</button>
              </div>
            </div>
            <div class="locker-control-row">
              <span class="locker-ctrl-lbl">${escHtml(t.time)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">${escHtml(t.day)}</button>
                <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">${escHtml(t.dusk)}</button>
                <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">${escHtml(t.night)}</button>
              </div>
            </div>
            <div class="locker-control-row">
              <span class="locker-ctrl-lbl">${escHtml(t.weather)}</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">${escHtml(t.clear)}</button>
                <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">${escHtml(t.rain)}</button>
                <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">${escHtml(t.storm)}</button>
              </div>
            </div>
            <div class="locker-control-row">
              <span class="locker-ctrl-lbl">Aura</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.showAura ? 'active' : ''}" data-aura="on">${escHtml(t.on)}</button>
                <button class="seg-btn ${!profile.showAura ? 'active' : ''}" data-aura="off">${escHtml(t.off)}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="locker-mobile-orbit-badge">${profile.uiLang === 'id' ? '↔ Geser 360° • Cubit Zoom' : '↔ Drag 360° • Pinch Zoom'}</div>

        <div class="locker-drawer pointer-on">
          <div class="panel-head locker-head" style="margin-bottom:0;">
            <div>
              <h2 class="locker-title">${escHtml(t.studioTitle)}</h2>
              <div class="locker-subtitle">${escHtml(t.studioSub(profile.unlockedCostumes.length, COSTUMES.length))}</div>
            </div>
            <button class="btn btn-sm" id="btn-close-locker">${escHtml(t.back)}</button>
          </div>

          <div class="locker-tabs">
            <button class="locker-tab ${this.lockerTab === 'outfits' ? 'active' : ''}" data-ltab="outfits">${escHtml(t.tabOutfits(COSTUMES.length + profile.customCostumes.length))}</button>
            <button class="locker-tab ${this.lockerTab === 'character' ? 'active' : ''}" data-ltab="character">${escHtml(t.tabCharacter)}</button>
            <button class="locker-tab ${this.lockerTab === 'fx' ? 'active' : ''}" data-ltab="fx">⚡ ${escHtml(t.tabFx)}</button>
            <button class="locker-tab ${this.lockerTab === 'studio' ? 'active' : ''}" data-ltab="studio">${escHtml(t.tabDiy)}</button>
          </div>

          ${tabContentHtml}
          ${footerHtml}
        </div>
      </div>
    `;

    // Restore exact scroll offset synchronously after DOM rebuild
    const restoredScrollEl = this.root.querySelector<HTMLElement>('.locker-list, .studio-scroll');
    if (restoredScrollEl) {
      restoredScrollEl.scrollTop = this.lockerScrollPos[this.lockerTab] ?? 0;
    }

    // Shared locker listeners
    this.root.querySelector('#btn-locker-env-toggle')?.addEventListener('click', () => {
      const curScrollEl = this.root.querySelector<HTMLElement>('.locker-list, .studio-scroll');
      if (curScrollEl) this.lockerScrollPos[this.lockerTab] = curScrollEl.scrollTop;
      this.lockerEnvOpen = !this.lockerEnvOpen;
      this.renderLocker(profile);
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-ltab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const curScrollEl = this.root.querySelector<HTMLElement>('.locker-list, .studio-scroll');
        if (curScrollEl) {
          this.lockerScrollPos[this.lockerTab] = curScrollEl.scrollTop;
        }
        this.lockerTab = btn.dataset.ltab as LockerTab;
        if (this.lockerTab === 'studio') {
          this.actions.onPreviewCustomDraft(this.studioDraft);
        } else {
          this.actions.onPreviewCostume(this.previewCostumeId);
        }
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-arena]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeArena(btn.dataset.arena as ArenaId));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeTimeOfDay(btn.dataset.time as TimeOfDay));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeWeather(btn.dataset.weather as WeatherMode));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-aura]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeShowAura(btn.dataset.aura === 'on'));
    });
    this.root.querySelector('#btn-close-locker')?.addEventListener('click', () => this.actions.onCloseLocker());

    // Outfits filter & list listeners
    this.root.querySelectorAll<HTMLButtonElement>('[data-outfit-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.outfitFilter = btn.dataset.outfitFilter as OutfitFilter;
        this.lockerScrollPos.outfits = 0;
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-costume]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.costume!;
        this.previewCostumeId = id;
        this.actions.onPreviewCostume(id);
        this.renderLocker(profile);
      });
    });
    this.root.querySelector('#btn-equip-costume')?.addEventListener('click', () => {
      this.actions.onEquipCostume(this.previewCostumeId);
    });
    this.root.querySelector('#btn-locker-vip')?.addEventListener('click', () => {
      this.redeemFeedback = null;
      this.openSupport(profile);
    });

    // Hit FX tab listeners (in Studio!)
    this.root.querySelectorAll<HTMLButtonElement>('[data-studio-fx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fxId = btn.dataset.studioFx as HitFxTheme;
        if (btn.dataset.fxLocked === '1') {
          this.showToast(
            profile.uiLang === 'id' ? 'KHUSUS VIP / HERO' : 'VIP / HERO EXCLUSIVE',
            profile.uiLang === 'id'
              ? 'Buka paket VIP / Superhero di Saweria untuk memakai Hit FX ini!'
              : 'Unlock the VIP / Superhero Pack via Saweria to equip this Hit FX!'
          );
          this.openSupport(profile);
          return;
        }
        this.actions.onChangeHitFxTheme(fxId);
        this.actions.onTestHitFx(fxId);
        this.renderLocker(profile);
      });
    });
    this.root.querySelector('#btn-test-hit-fx')?.addEventListener('click', () => {
      this.actions.onTestHitFx(profile.hitFxTheme);
    });
    this.root.querySelector('#btn-fx-done')?.addEventListener('click', () => this.actions.onCloseLocker());

    // Character tab listeners
    this.root.querySelector<HTMLInputElement>('#inp-char-name')?.addEventListener('change', (e) => {
      const v = (e.target as HTMLInputElement).value.trim().slice(0, 18) || 'Street Fighter';
      this.actions.onUpdateAppearance({ playerName: v });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.actions.onUpdateAppearance({ skinTone: btn.dataset.skin! });
        this.renderLocker(profile);
      });
    });
    this.root.querySelector<HTMLInputElement>('#inp-skin-custom')?.addEventListener('input', (e) => {
      this.actions.onUpdateAppearance({ skinTone: (e.target as HTMLInputElement).value });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-hair-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.actions.onUpdateAppearance({ hairStyle: btn.dataset.hairStyle as HairStyleId });
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-hair-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.actions.onUpdateAppearance({ hairColor: btn.dataset.hairCol! });
        this.renderLocker(profile);
      });
    });
    this.root.querySelector<HTMLInputElement>('#inp-hair-custom')?.addEventListener('input', (e) => {
      this.actions.onUpdateAppearance({ hairColor: (e.target as HTMLInputElement).value });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-stance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.actions.onUpdateAppearance({ stance: btn.dataset.stance as FighterStance });
        this.renderLocker(profile);
      });
    });
    this.root.querySelector('#btn-char-done')?.addEventListener('click', () => this.actions.onCloseLocker());

    // Custom DIY Studio listeners (strictly gated by unlocked costumes!)
    this.root.querySelector<HTMLInputElement>('#st-name')?.addEventListener('input', (e) => {
      this.studioDraft.name = (e.target as HTMLInputElement).value;
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pt = btn.dataset.stPattern as FabricPattern;
        if (btn.dataset.locked === '1') {
          this.showToast(profile.uiLang === 'id' ? 'MODEL TERKUNCI' : 'STYLE LOCKED', getDiyPartUnlockHint('pattern', pt, profile.uiLang));
          return;
        }
        this.studioDraft.pattern = pt;
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-pants]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ps = btn.dataset.stPants as PantsStyle;
        if (btn.dataset.locked === '1') {
          this.showToast(profile.uiLang === 'id' ? 'CELANA TERKUNCI' : 'PANTS LOCKED', getDiyPartUnlockHint('pantsStyle', ps, profile.uiLang));
          return;
        }
        this.studioDraft.pantsStyle = ps;
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-shoe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sh = btn.dataset.stShoe as ShoeStyle;
        if (btn.dataset.locked === '1') {
          this.showToast(profile.uiLang === 'id' ? 'SEPATU TERKUNCI' : 'FOOTWEAR LOCKED', getDiyPartUnlockHint('shoeStyle', sh, profile.uiLang));
          return;
        }
        this.studioDraft.shoeStyle = sh;
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLInputElement>('[data-st-col]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.stCol as keyof CustomCostumeData;
        (this.studioDraft as unknown as Record<string, string>)[key] = inp.value;
        this.actions.onPreviewCustomDraft(this.studioDraft);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-gear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.stGear as GearKey;
        if (btn.dataset.locked === '1') {
          this.showToast(profile.uiLang === 'id' ? 'AKSESORI TERKUNCI' : 'GEAR LOCKED', getDiyPartUnlockHint('gear', key, profile.uiLang));
          return;
        }
        const idx = this.studioDraft.gearKeys.indexOf(key);
        if (idx >= 0) this.studioDraft.gearKeys.splice(idx, 1);
        else {
          this.studioDraft.gearKeys.push(key);
          if (key === 'LongSleeves') this.studioDraft.sleeveless = false;
        }
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelector<HTMLButtonElement>('#btn-st-sleeveless')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      if (btn.dataset.locked === '1') {
        this.showToast(profile.uiLang === 'id' ? 'MODEL TERKUNCI' : 'STYLE LOCKED', getDiyPartUnlockHint('sleeveless', 'sleeveless', profile.uiLang));
        return;
      }
      this.studioDraft.sleeveless = !this.studioDraft.sleeveless;
      if (this.studioDraft.sleeveless) {
        this.studioDraft.gearKeys = this.studioDraft.gearKeys.filter((g) => g !== 'LongSleeves');
      }
      this.actions.onPreviewCustomDraft(this.studioDraft);
      this.renderLocker(profile);
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.stAcc as HeadAccessoryKey;
        if (btn.dataset.locked === '1') {
          this.showToast(profile.uiLang === 'id' ? 'AKSESORI TERKUNCI' : 'ACCESSORY LOCKED', getDiyPartUnlockHint('headAccessory', key, profile.uiLang));
          return;
        }
        const idx = this.studioDraft.headAccessories.indexOf(key);
        if (idx >= 0) this.studioDraft.headAccessories.splice(idx, 1);
        else this.studioDraft.headAccessories.push(key);
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-st-special-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.stSpecialKind as 'none' | 'prop' | 'vip';
        const id = btn.dataset.stSpecialId ?? '';
        if (btn.dataset.locked === '1') {
          this.showToast(
            profile.uiLang === 'id' ? 'SET 3D TERKUNCI' : '3D SET LOCKED',
            getDiyPartUnlockHint(kind === 'prop' ? 'propSet' : 'vipSet', id, profile.uiLang)
          );
          return;
        }
        if (kind === 'none') {
          this.studioDraft.propSet = undefined;
          this.studioDraft.vipSet = undefined;
        } else if (kind === 'prop') {
          this.studioDraft.propSet = this.studioDraft.propSet === id ? undefined : (id as StreetPropSetId);
          this.studioDraft.vipSet = undefined;
        } else {
          this.studioDraft.vipSet = this.studioDraft.vipSet === id ? undefined : (id as VipGearSetId);
          this.studioDraft.propSet = undefined;
        }
        this.actions.onPreviewCustomDraft(this.studioDraft);
        this.renderLocker(profile);
      });
    });
    this.root.querySelector('#btn-st-new')?.addEventListener('click', () => {
      this.studioDraft = {
        ...createDefaultCustomCostume(),
        id: `custom-${Date.now().toString(36)}`,
        name: `Custom Fit #${profile.customCostumes.length + 1}`,
      };
      this.actions.onPreviewCustomDraft(this.studioDraft);
      this.renderLocker(profile);
    });
    this.root.querySelector('#btn-st-save')?.addEventListener('click', () => {
      this.previewCostumeId = this.studioDraft.id;
      this.actions.onSaveCustomCostume(
        {
          ...this.studioDraft,
          gearKeys: [...this.studioDraft.gearKeys],
          headAccessories: [...this.studioDraft.headAccessories],
        },
        true
      );
      this.lockerTab = 'outfits';
      this.renderLocker(profile);
    });
  }

  public mountFightHud(snapshot: CombatSnapshot, profile: PlayerProfile, muted: boolean): void {
    this.view = 'fight';
    this.latestProfile = profile;
    this.latestMuted = muted;
    this.resetCache();
    const t = getUiText(profile.uiLang);
    const equipped = getCostumeById(profile.equippedCostume, profile.customCostumes);
    const equippedLabel = getCostumeCopy(equipped, profile.uiLang).name;

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="fighter-hud">
          <div class="fighter-meta">
            <span class="fighter-name">${escHtml(profile.playerName)}</span>
            <span class="fighter-sub">${escHtml(equippedLabel)}</span>
          </div>
          <div class="hp-frame">
            <div class="hp-trail" id="hud-p-trail"></div>
            <div class="hp-fill" id="hud-p-hp"></div>
          </div>
          <div class="hud-od-row" id="hud-p-od-wrap">
            <div class="hud-od-track"><div class="hud-od-fill" id="hud-p-od-fill"></div></div>
            <span class="hud-od-label" id="hud-p-od-label">OD 0%</span>
          </div>
          <div class="round-row" id="hud-p-pips"></div>
        </div>

        <div class="hud-center-box pointer-on">
          <div class="hud-round-title" id="hud-round">ROUND 1</div>
          <div class="hud-gimmick-text" id="hud-gimmick">${escHtml(snapshot.stage.gimmickLabel)}</div>
          <div class="hud-quick-actions">
            <button class="seg-btn" id="hud-mute">${escHtml(muted ? t.hudMuted : t.hudAudio)}</button>
            <button class="seg-btn" id="hud-pause">${escHtml(t.hudPause)}</button>
          </div>
        </div>

        <div class="fighter-hud right">
          <div class="fighter-meta">
            <span class="fighter-name">${escHtml(snapshot.stage.name)}</span>
            <span class="fighter-sub">${escHtml(snapshot.stage.title)}</span>
          </div>
          <div class="hp-frame">
            <div class="hp-trail" id="hud-e-trail"></div>
            <div class="hp-fill enemy" id="hud-e-hp"></div>
          </div>
          <div class="hud-od-row right" id="hud-e-od-wrap">
            <span class="hud-od-label" id="hud-e-od-label">${snapshot.mode === 'pvp' ? 'OD 0%' : 'CHARGE'}</span>
            <div class="hud-od-track"><div class="hud-od-fill enemy" id="hud-e-od-fill"></div></div>
          </div>
          <div class="round-row" id="hud-e-pips"></div>
        </div>
      </div>

      <div class="ko-cutscene-overlay" id="hud-ko-cutscene" aria-hidden="true">
        <div class="ko-vignette-frame"></div>
        <div class="ko-letterbox ko-letterbox-top"></div>
        <div class="ko-letterbox ko-letterbox-bottom"></div>
        <div class="ko-speedlines"></div>
        <div class="ko-diag-slash"></div>
        <div class="ko-flash-burst"></div>
        <div class="ko-stamp-wrap">
          <div class="ko-tier-badge" id="hud-ko-badge" style="display:none;"></div>
          <div class="ko-stamp-kicker" id="hud-ko-kicker">OVERDRIVE FINISH</div>
          <div class="ko-stamp-title" id="hud-ko-title">K.O.!</div>
          <div class="ko-stamp-sub" id="hud-ko-sub"></div>
        </div>
      </div>

      <div class="combo-float" id="hud-combo-float">
        <div class="combo-num" id="hud-combo-num">0</div>
        <div class="combo-label">${escHtml(t.wordCombo)}</div>
      </div>

      <div class="pvp-countdown-overlay" id="hud-countdown-overlay" style="display:none;">
        <div class="pvp-countdown-card">
          <div class="pvp-countdown-sub" id="hud-countdown-sub">ROUND 1 • GET READY!</div>
          <div class="pvp-countdown-num" id="hud-countdown-num">3</div>
        </div>
      </div>

      <div class="typing-deck">
        <div class="callout-banner" id="hud-callout"></div>
        <div class="prompt-shell pointer-on" id="hud-prompt-shell">
          <div class="parry-ring-wrap">
            <svg class="parry-ring-svg" viewBox="0 0 54 54">
              <circle class="parry-ring-bg" cx="27" cy="27" r="22"></circle>
              <circle class="parry-ring-fg" id="hud-parry-ring" cx="27" cy="27" r="22"></circle>
            </svg>
            <div class="parry-ring-icon">!</div>
          </div>
          <div class="prompt-body">
            <div class="prompt-meta-row">
              <span class="prompt-kind" id="hud-prompt-kind">${escHtml(t.promptLight)}</span>
              <span class="prompt-next" id="hud-prompt-next">${escHtml(t.promptNext('—'))}</span>
            </div>
            <div class="prompt-word" id="hud-prompt-word"></div>
          </div>
          <input
            type="text"
            id="mobile-type-input"
            class="mobile-type-input"
            inputmode="text"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            enterkeyhint="done"
            aria-label="Mobile typing input"
          />
        </div>
        <button type="button" class="mobile-kb-hint pointer-on" id="btn-mobile-kb-hint">${escHtml(t.mobileTapToType)}</button>

        <div class="telemetry-strip">
          <div class="tel-kv"><span>WPM</span><strong id="hud-wpm">0</strong></div>
          <div class="tel-kv"><span>ACC</span><strong id="hud-acc">100%</strong></div>
          <div class="od-box">
            <span class="od-label">OVERDRIVE</span>
            <div class="od-track"><div class="od-fill" id="hud-overdrive"></div></div>
          </div>
        </div>
      </div>

      <div class="modal-backdrop pointer-on" id="hud-pause-overlay" style="display:none;">
        <div class="modal-card pause-card">
          <div class="modal-title">${escHtml(t.pauseTitle)}</div>
          <div class="pause-sub">${escHtml(snapshot.stage.title)} • ${escHtml(snapshot.stage.gimmickLabel)}</div>
          <div class="pause-actions">
            <button class="btn btn-primary" id="btn-resume">${escHtml(t.btnResume)}</button>
            <button class="btn btn-icon" id="btn-pause-settings">${GEAR_ICON}<span>${escHtml(t.settings)}</span></button>
            <div class="pause-secondary-row">
              ${snapshot.mode !== 'pvp' ? `<button class="btn" id="btn-pause-rematch">${escHtml(t.btnRestart)}</button>` : ''}
              <button class="btn" id="btn-pause-menu">${escHtml(t.btnMainMenu)}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-backdrop pointer-on" id="hud-result-overlay" style="display:none;"></div>
    `;

    this.hudRefs = {
      pHp: this.root.querySelector('#hud-p-hp')!,
      pTrail: this.root.querySelector('#hud-p-trail')!,
      pOdWrap: this.root.querySelector('#hud-p-od-wrap')!,
      pOdFill: this.root.querySelector('#hud-p-od-fill')!,
      pOdLabel: this.root.querySelector('#hud-p-od-label')!,
      eHp: this.root.querySelector('#hud-e-hp')!,
      eTrail: this.root.querySelector('#hud-e-trail')!,
      eOdWrap: this.root.querySelector('#hud-e-od-wrap')!,
      eOdFill: this.root.querySelector('#hud-e-od-fill')!,
      eOdLabel: this.root.querySelector('#hud-e-od-label')!,
      pPips: this.root.querySelector('#hud-p-pips')!,
      ePips: this.root.querySelector('#hud-e-pips')!,
      round: this.root.querySelector('#hud-round')!,
      gimmick: this.root.querySelector('#hud-gimmick')!,
      comboFloat: this.root.querySelector('#hud-combo-float')!,
      comboNum: this.root.querySelector('#hud-combo-num')!,
      callout: this.root.querySelector('#hud-callout')!,
      promptShell: this.root.querySelector('#hud-prompt-shell')!,
      promptKind: this.root.querySelector('#hud-prompt-kind')!,
      promptNext: this.root.querySelector('#hud-prompt-next')!,
      promptWord: this.root.querySelector('#hud-prompt-word')!,
      parryRingFg: this.root.querySelector('#hud-parry-ring')!,
      wpm: this.root.querySelector('#hud-wpm')!,
      acc: this.root.querySelector('#hud-acc')!,
      overdrive: this.root.querySelector('#hud-overdrive')!,
      koCutscene: this.root.querySelector('#hud-ko-cutscene')!,
      koBadge: this.root.querySelector('#hud-ko-badge')!,
      koKicker: this.root.querySelector('#hud-ko-kicker')!,
      koTitle: this.root.querySelector('#hud-ko-title')!,
      koSub: this.root.querySelector('#hud-ko-sub')!,
      pauseOverlay: this.root.querySelector('#hud-pause-overlay')!,
      resultOverlay: this.root.querySelector('#hud-result-overlay')!,
      countdownOverlay: this.root.querySelector('#hud-countdown-overlay')!,
      countdownNum: this.root.querySelector('#hud-countdown-num')!,
      countdownSub: this.root.querySelector('#hud-countdown-sub')!,
      mobileInput: this.root.querySelector<HTMLInputElement>('#mobile-type-input'),
      mobileKbHint: this.root.querySelector<HTMLElement>('#btn-mobile-kb-hint'),
      muteBtn: this.root.querySelector('#hud-mute')!,
    };

    const mobileInput = this.hudRefs.mobileInput;
    const mobileKbHint = this.hudRefs.mobileKbHint;
    if (mobileInput) {
      const openKb = () => {
        if (this.view !== 'fight' || this.isModalOpen()) return;
        mobileInput.focus({ preventScroll: true });
      };
      this.hudRefs.promptShell.addEventListener('click', openKb);
      mobileKbHint?.addEventListener('click', openKb);

      mobileInput.addEventListener('focus', () => {
        if (mobileKbHint) mobileKbHint.classList.add('kb-active');
      });
      mobileInput.addEventListener('blur', () => {
        if (mobileKbHint) mobileKbHint.classList.remove('kb-active');
      });
      mobileInput.addEventListener('input', () => {
        const val = mobileInput.value;
        if (!val) return;
        mobileInput.value = '';
        for (const ch of val) {
          this.actions.onMobileTypeChar(ch);
        }
      });
    }

    this.hudRefs.muteBtn.addEventListener('click', () => this.actions.onToggleMute());
    this.root.querySelector('#hud-pause')?.addEventListener('click', () => this.actions.onTogglePause());
    this.root.querySelector('#btn-resume')?.addEventListener('click', () => this.actions.onTogglePause());
    this.root.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      if (this.latestProfile) this.openSettings(this.latestProfile, this.latestMuted);
    });
    this.root.querySelector('#btn-pause-rematch')?.addEventListener('click', () => this.actions.onRematch());
    this.root.querySelector('#btn-pause-menu')?.addEventListener('click', () => this.actions.onReturnMenu());

    this.updateFightHud(snapshot, muted);
  }

  private resetCache(): void {
    this.cache = {
      pHpPct: -1,
      eHpPct: -1,
      pPips: '',
      ePips: '',
      countdown: -1,
      roundLabel: '',
      gimmick: '',
      calloutKey: '',
      promptKey: '',
      promptKind: '',
      nextWord: '',
      wpm: -1,
      acc: -1,
      combo: -1,
      overdrive: -1,
      eOverdrive: -1,
      paused: false,
      muted: false,
    };
  }

  public triggerKoCutscene(opts: {
    kicker: string;
    title: string;
    subtitle: string;
    tone: 'gold' | 'crimson';
    tier?: 'standard' | 'vip' | 'hero';
    tierBadge?: string;
    accentHex?: string;
    accentHex2?: string;
    isMatchOver: boolean;
  }): void {
    if (!this.hudRefs) return;
    const el = this.hudRefs.koCutscene;
    const tier = opts.tier ?? 'standard';
    if (opts.tierBadge) {
      this.hudRefs.koBadge.textContent = opts.tierBadge;
      this.hudRefs.koBadge.style.display = 'inline-block';
    } else {
      this.hudRefs.koBadge.style.display = 'none';
    }
    this.hudRefs.koKicker.textContent = opts.kicker;
    this.hudRefs.koTitle.textContent = opts.title;
    this.hudRefs.koSub.textContent = opts.subtitle;
    el.style.setProperty('--ko-accent', opts.accentHex ?? (opts.tone === 'gold' ? '#ffd447' : '#ff4b45'));
    el.style.setProperty('--ko-accent-2', opts.accentHex2 ?? '#ffffff');
    el.classList.remove(
      'active',
      'gold',
      'crimson',
      'tier-standard',
      'tier-vip',
      'tier-hero',
      'match-over',
      'stamp-hidden'
    );
    void el.offsetWidth;
    el.classList.add('active', opts.tone, `tier-${tier}`);
    if (opts.isMatchOver) el.classList.add('match-over');
  }

  public clearKoCutscene(): void {
    if (!this.hudRefs) return;
    this.hudRefs.koCutscene.classList.remove(
      'active',
      'gold',
      'crimson',
      'tier-standard',
      'tier-vip',
      'tier-hero',
      'match-over',
      'stamp-hidden'
    );
  }

  public focusMobileKeyboard(): void {
    const inp = this.hudRefs?.mobileInput;
    if (!inp) return;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) return;
    inp.focus({ preventScroll: true });
  }

  public blurMobileKeyboard(): void {
    this.hudRefs?.mobileInput?.blur();
  }

  public triggerTypoShake(): void {
    if (!this.hudRefs) return;
    this.hudRefs.promptShell.classList.remove('shake');
    void this.hudRefs.promptShell.offsetWidth;
    this.hudRefs.promptShell.classList.add('shake');
  }

  public updateFightHud(snap: CombatSnapshot, muted: boolean): void {
    this.latestMuted = muted;
    if (this.view !== 'fight' || !this.hudRefs) return;
    const r = this.hudRefs;
    const c = this.cache;

    const pPct = Math.max(0, snap.playerHp / Math.max(1, snap.playerMaxHp));
    if (pPct !== c.pHpPct) {
      c.pHpPct = pPct;
      r.pHp.style.transform = `scaleX(${pPct})`;
      r.pTrail.style.transform = `scaleX(${pPct})`;
    }

    const ePct = Math.max(0, snap.enemyHp / Math.max(1, snap.enemyMaxHp));
    if (ePct !== c.eHpPct) {
      c.eHpPct = ePct;
      r.eHp.style.transform = `scaleX(${ePct})`;
      r.eTrail.style.transform = `scaleX(${ePct})`;
    }

    if (snap.mode === 'ladder' || snap.mode === 'pvp') {
      const targetPips = Math.max(1, snap.roundsToWin || 2);
      const pPipKey = `${snap.playerRoundsWon}/${targetPips}`;
      if (pPipKey !== c.pPips) {
        c.pPips = pPipKey;
        r.pPips.innerHTML = Array.from({ length: targetPips }, (_, i) =>
          `<span class="round-diamond ${snap.playerRoundsWon > i ? 'won' : ''}"></span>`
        ).join('');
      }
      const ePipKey = `${snap.enemyRoundsWon}/${targetPips}`;
      if (ePipKey !== c.ePips) {
        c.ePips = ePipKey;
        r.ePips.innerHTML = Array.from({ length: targetPips }, (_, i) =>
          `<span class="round-diamond ${snap.enemyRoundsWon > i ? 'won' : ''}"></span>`
        ).join('');
      }
    }

    const roundLabel =
      snap.mode === 'pvp'
        ? `PVP ROUND ${snap.roundNumber}`
        : snap.mode === 'ladder'
          ? `ROUND ${snap.roundNumber}`
          : snap.mode === 'endless'
            ? `WAVE ${snap.endlessWave + 1}`
            : 'PRACTICE';
    if (roundLabel !== c.roundLabel) {
      c.roundLabel = roundLabel;
      r.round.textContent = roundLabel;
    }

    const t = getUiText(this.getUiLang());
    const gimmickLine =
      snap.mode === 'pvp'
        ? t.pvpRivalHud(this.pvpStatus.opponentWpm, this.pvpStatus.opponentCombo)
        : snap.stage.gimmickLabel;
    if (gimmickLine !== c.gimmick) {
      c.gimmick = gimmickLine;
      r.gimmick.textContent = gimmickLine;
    }

    if (muted !== c.muted) {
      c.muted = muted;
      r.muteBtn.textContent = muted ? t.hudMuted : t.hudAudio;
    }

    const calloutKey = snap.calloutTimer > 0 ? `${snap.calloutText}|${snap.calloutTone}` : '';
    if (calloutKey !== c.calloutKey) {
      c.calloutKey = calloutKey;
      if (calloutKey) {
        r.callout.textContent = snap.calloutText;
        r.callout.className = `callout-banner visible ${snap.calloutTone}`;
      } else {
        r.callout.className = 'callout-banner';
      }
    }

    const p = snap.prompt;
    const kindKey = `${p.kind}|${p.doubleParryRemaining}|${p.flicker}|${p.isOverdriveGuard ? 1 : 0}|${this.getUiLang()}`;
    if (kindKey !== c.promptKind) {
      c.promptKind = kindKey;
      r.promptShell.classList.toggle('parry', p.kind === 'parry');
      r.promptShell.classList.toggle('overdrive-guard', p.kind === 'parry' && !!p.isOverdriveGuard);
      r.promptShell.classList.toggle('finisher', p.kind === 'finisher');
      r.promptWord.classList.toggle('flicker', p.flicker);
      r.promptKind.textContent =
        p.kind === 'parry'
          ? p.isOverdriveGuard
            ? t.promptOverdriveGuard
            : p.doubleParryRemaining > 0
              ? t.promptParryDouble
              : t.promptParry
          : p.kind === 'finisher'
            ? t.promptFinisher
            : p.kind === 'heavy'
              ? t.promptHeavy
              : t.promptLight;
    }

    if (p.kind === 'parry' && p.timeTotal > 0) {
      const ratio = Math.max(0, Math.min(1, p.timeRemaining / p.timeTotal));
      r.parryRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    }

    const nextText = p.kind === 'parry' ? t.promptBrace : t.promptNext(snap.nextWordPreview);
    if (nextText !== c.nextWord) {
      c.nextWord = nextText;
      r.promptNext.textContent = nextText;
    }

    const countdownVal = snap.countdownValue ?? 0;
    if (countdownVal !== c.countdown) {
      c.countdown = countdownVal;
      if (countdownVal > 0 && !snap.ended) {
        r.countdownOverlay.style.display = 'flex';
        r.countdownSub.textContent = t.pvpReadySub(snap.roundNumber);
        r.countdownNum.textContent = String(countdownVal);
        r.countdownNum.classList.remove('pop');
        void r.countdownNum.offsetWidth;
        r.countdownNum.classList.add('pop');
      } else {
        r.countdownOverlay.style.display = 'none';
      }
    }

    const promptKey = countdownVal > 0 ? `__READY__|${this.getUiLang()}` : `${p.text}|${p.typedIndex}`;
    if (promptKey !== c.promptKey) {
      c.promptKey = promptKey;
      if (countdownVal > 0) {
        r.promptWord.innerHTML = `<span class="ch-rem">${escHtml(t.pvpGetReadyWord)}</span>`;
      } else {
        const done = p.text.slice(0, p.typedIndex);
        const cur = p.text[p.typedIndex] ?? '';
        const rem = p.text.slice(p.typedIndex + 1);
        const escTxt = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const curHtml = cur === ' ' ? '&nbsp;' : escTxt(cur);
        r.promptWord.innerHTML = `<span class="ch-done">${escTxt(done)}</span><span class="ch-cur">${curHtml}</span><span class="ch-rem">${escTxt(rem)}</span>`;
      }
    }

    if (snap.wpm !== c.wpm) {
      c.wpm = snap.wpm;
      r.wpm.textContent = String(snap.wpm);
    }
    if (snap.accuracy !== c.acc) {
      c.acc = snap.accuracy;
      r.acc.textContent = `${snap.accuracy}%`;
    }
    if (snap.comboWords !== c.combo) {
      c.combo = snap.comboWords;
      r.comboNum.textContent = String(snap.comboWords);
      r.comboFloat.classList.toggle('visible', snap.comboWords >= 2);
    }
    if (snap.overdrive !== c.overdrive) {
      c.overdrive = snap.overdrive;
      const odScale = Math.min(1, Math.max(0, snap.overdrive / 100));
      r.overdrive.style.transform = `scaleX(${odScale})`;
      r.pOdFill.style.transform = `scaleX(${odScale})`;
      const pOdMax = snap.overdrive >= 100;
      r.overdrive.classList.toggle('max', pOdMax);
      r.pOdWrap.classList.toggle('max', pOdMax);
      r.pOdLabel.textContent = pOdMax ? 'OVERDRIVE MAX!' : `OD ${Math.round(snap.overdrive)}%`;
    }

    const eOdVal = Math.round(snap.enemyOverdrive ?? 0);
    if (eOdVal !== c.eOverdrive) {
      c.eOverdrive = eOdVal;
      const eOdScale = Math.min(1, Math.max(0, eOdVal / 100));
      r.eOdFill.style.transform = `scaleX(${eOdScale})`;
      const eOdMax = eOdVal >= 100;
      r.eOdWrap.classList.toggle('max', eOdMax);
      r.eOdLabel.textContent =
        snap.mode === 'pvp'
          ? eOdMax
            ? 'OVERDRIVE MAX!'
            : `OD ${eOdVal}%`
          : eOdMax
            ? 'STRIKE!'
            : `CHARGE ${eOdVal}%`;
    }

    const showPause = snap.paused && !snap.ended;
    if (showPause !== c.paused) {
      c.paused = showPause;
      r.pauseOverlay.style.display = showPause ? 'flex' : 'none';
      if (!showPause && this.settingsOpen) this.closeSettings();
    }
  }

  public showMatchResult(snap: CombatSnapshot): void {
    if (!this.hudRefs) return;
    this.hudRefs.koCutscene.classList.add('stamp-hidden');
    this.blurMobileKeyboard();
    const t = getUiText(this.getUiLang());
    const overlay = this.hudRefs.resultOverlay;
    const canNext =
      snap.mode === 'ladder' && snap.playerWonMatch && snap.stage.stageIndex < STREET_LADDER.length - 1;

    const unlockHtml =
      this.lastUnlockedInMatch.length > 0
        ? `<div class="unlock-callout">
             <strong style="color:var(--crimson);display:block;font-family:var(--font-mono);font-size:11px;margin-bottom:3px;">${escHtml(t.newOutfitUnlocked)}</strong>
             ${this.lastUnlockedInMatch.map((id) => escHtml(getCostumeCopy(getCostumeById(id), this.getUiLang()).name)).join(' • ')}
           </div>`
        : '';

    const guestReminderHtml = this.isGuestOnlineLocked()
      ? `
          <div class="result-guest-banner">
            <div class="rgb-text">
              <strong>☁ ${escHtml(t.resGuestTitle)}</strong>
              <span>${escHtml(t.resGuestDesc)}</span>
            </div>
            <button class="btn btn-google btn-sm" id="btn-res-google-login">
              ${GOOGLE_G_ICON}
              <span>${escHtml(t.resGuestBtn)}</span>
            </button>
          </div>
        `
      : '';

    overlay.innerHTML = `
      <div class="modal-card">
        <div style="font-size:12px;color:var(--ash);font-weight:700;">${escHtml(snap.stage.title)}</div>
        <div class="modal-title ${snap.playerWonMatch ? 'win' : 'loss'}">
          ${escHtml(snap.playerWonMatch ? t.resVictory : t.resDefeat)}
        </div>

        <div class="stat-grid">
          <div class="stat-box"><div class="stat-val">${snap.wpm}</div><div class="stat-lbl">${escHtml(t.statAvgWpm)}</div></div>
          <div class="stat-box"><div class="stat-val">${snap.accuracy}%</div><div class="stat-lbl">${escHtml(t.statAccuracy)}</div></div>
          <div class="stat-box"><div class="stat-val">${snap.maxCombo}</div><div class="stat-lbl">${escHtml(t.statMaxCombo)}</div></div>
          <div class="stat-box"><div class="stat-val">${snap.perfectParries}</div><div class="stat-lbl">${escHtml(t.statParries)}</div></div>
        </div>

        ${unlockHtml}
        ${guestReminderHtml}

        <div class="action-bar">
          ${canNext ? `<button class="btn btn-primary" id="btn-res-next">${escHtml(t.btnNextOpp)}</button>` : ''}
          <button class="btn ${canNext ? '' : 'btn-primary'}" id="btn-res-rematch">${escHtml(snap.mode === 'pvp' ? t.btnPvpRematch : t.btnRematch)}</button>
          <button class="btn" id="btn-res-photo">${escHtml(t.btnKoCam)}</button>
          <button class="btn" id="btn-res-locker">${escHtml(t.studio)}</button>
          <button class="btn" id="btn-res-menu">${escHtml(t.btnMenu)}</button>
        </div>
      </div>
    `;
    overlay.style.display = 'flex';

    overlay.querySelector('#btn-res-google-login')?.addEventListener('click', () => {
      void this.actions.onGoogleLogin();
    });

    overlay.querySelector('#btn-res-next')?.addEventListener('click', () => this.actions.onNextStage());
    overlay.querySelector('#btn-res-rematch')?.addEventListener('click', () => this.actions.onRematch());
    overlay.querySelector('#btn-res-photo')?.addEventListener('click', () => this.actions.onEnterPhotoMode());
    overlay.querySelector('#btn-res-locker')?.addEventListener('click', () => this.actions.onOpenLocker());
    overlay.querySelector('#btn-res-menu')?.addEventListener('click', () => this.actions.onReturnMenu());
  }

  public renderPhotoModeHud(snap: CombatSnapshot, profile: PlayerProfile): void {
    this.view = 'photo';
    this.hudRefs = null;
    const t = getUiText(profile.uiLang);
    const outfit = getCostumeById(profile.equippedCostume, profile.customCostumes);
    const outfitLabel = getCostumeCopy(outfit, profile.uiLang).name;

    this.root.innerHTML = `
      <div class="photo-hud">
        <div class="photo-bar">
          <div>REC ● STREET CAM — ${snap.stage.timeOfDay.toUpperCase()} • ${profile.weather.toUpperCase()}</div>
          <div class="pointer-on">
            <button class="btn btn-sm" id="btn-exit-photo">${escHtml(t.exitPhoto)}</button>
          </div>
        </div>
        <div class="photo-bar">
          <div>KEYSTRIKE • ${escHtml(outfitLabel.toUpperCase())}</div>
          <div>${snap.wpm} WPM • ${snap.accuracy}% ACC • ${snap.perfectParries} PARRIES • ${escHtml(t.photoHint)}</div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-exit-photo')?.addEventListener('click', () => this.actions.onExitPhotoMode());
  }
}
