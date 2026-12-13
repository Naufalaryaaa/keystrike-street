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
  createDefaultCustomCostume,
  sanitizeCustomCostume,
} from '../data/costumes';
import { CombatSnapshot } from '../combat/TypingCombatEngine';
import { GameMode, STREET_LADDER, TimeOfDay, WeatherMode } from '../data/stages';
import { WordLang } from '../data/words';
import {
  HIT_FX_THEME_OPTIONS,
  HitFxTheme,
  MONETIZATION_CONFIG,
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
type LockerTab = 'outfits' | 'character' | 'studio';
type MenuPage = 'home' | 'stages' | 'pvp' | 'endless' | 'practice';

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
  onChangeWeather: (weather: WeatherMode) => void;
  onChangeFontTheme: (font: FontTheme) => void;
  onChangeHitFxTheme: (theme: HitFxTheme) => void;
  onRedeemCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onChangeLang: (lang: WordLang) => void;
  onChangeAudioMode: (mode: AudioMode) => void;
  onChangeVolume: (channel: VolumeChannel, value: number) => void;
  onChangeQuality: (quality: GraphicsQuality) => void;
  onChangeCameraStyle: (style: CameraStyle) => void;
  onChangeShowFps: (show: boolean) => void;
  onChangeShowBlood: (show: boolean) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onReturnMenu: () => void;
  onNextStage: () => void;
  onRematch: () => void;
  onEnterPhotoMode: () => void;
  onExitPhotoMode: () => void;
  onPvpCreateRoom: () => void;
  onPvpJoinRoom: (code: string) => void;
  onPvpStartMatch: () => void;
  onPvpDisconnect: () => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 22;

const GEAR_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

const LOCKER_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`;

const TROPHY_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;

const SUPPORT_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;

const GOOGLE_G_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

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
  private previewCostumeId = 'kaos-polos';
  private studioDraft: CustomCostumeData = createDefaultCustomCostume();
  private lastUnlockedInMatch: string[] = [];
  private settingsOpen = false;
  private leaderboardOpen = false;
  private supportOpen = false;
  private redeemFeedback: { ok: boolean; message: string } | null = null;
  private redeemDraftCode = '';
  private leaderboardSort: LeaderboardSort = 'power';
  private leaderboardTab: 'world' | 'local' = 'world';
  private cloudUser: CloudUser | null = null;
  private authChecked = false;
  private authLoggingIn = false;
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

  private cache = {
    pHpPct: -1,
    eHpPct: -1,
    pPips: -1,
    ePips: -1,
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
    paused: false,
    muted: false,
  };

  private hudRefs: {
    pHp: HTMLElement;
    pTrail: HTMLElement;
    eHp: HTMLElement;
    eTrail: HTMLElement;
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
    pauseOverlay: HTMLElement;
    resultOverlay: HTMLElement;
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

  public setAuthState(checked: boolean, user: CloudUser | null, profile?: PlayerProfile): void {
    this.authChecked = checked;
    this.cloudUser = user;
    if (user) this.authLoggingIn = false;
    if (profile) this.latestProfile = profile;

    this.renderAuthGate();

    if (this.view === 'menu' && this.latestProfile) {
      this.renderMenu(this.latestProfile, this.latestMuted);
    }
    if (this.leaderboardOpen) {
      this.renderLeaderboardModal();
      if (this.leaderboardTab === 'world') {
        void this.refreshWorldLeaderboard();
      }
    }
  }

  public resetAuthLoginSpinner(): void {
    if (!this.authLoggingIn) return;
    this.authLoggingIn = false;
    this.renderAuthGate();
  }

  private renderAuthGate(): void {
    if (!cloudService.isConfigured() || this.cloudUser) {
      this.authGateOverlay.style.display = 'none';
      return;
    }

    this.closeSettings();
    this.closeLeaderboard();
    this.closeSupport();
    this.authGateOverlay.style.display = 'flex';

    if (!this.authChecked) {
      this.authGateOverlay.innerHTML = `
        <div class="modal-card auth-gate-card checking">
          <div class="auth-gate-kicker">STREET TYPING BRAWLER</div>
          <div class="auth-gate-brand">KEYSTRIKE</div>
          <div class="auth-gate-checking-text">Memeriksa sesi akun Google...</div>
        </div>
      `;
      return;
    }

    this.authGateOverlay.innerHTML = `
      <div class="modal-card auth-gate-card">
        <div class="auth-gate-kicker">INDONESIAN STREET TYPING BRAWLER • ONLINE</div>
        <div class="auth-gate-brand">KEYSTRIKE</div>
        <p class="auth-gate-sub">Login dengan Google terlebih dahulu untuk mulai bertarung, masuk <strong>World Top 100</strong>, dan menyimpan progresmu otomatis.</p>

        <div class="auth-gate-perks">
          <div class="auth-perk-item">
            <span class="auth-perk-badge">🌍</span>
            <div><strong>World Top 100 Real Players</strong><span>Skor WPM, Combo & PvP langsung masuk ranking dunia.</span></div>
          </div>
          <div class="auth-perk-item">
            <span class="auth-perk-badge">⚔️</span>
            <div><strong>Online PvP 1v1 & 10-Stage Ladder</strong><span>Adu ketik real-time bareng teman + unlock kostum 3D.</span></div>
          </div>
          <div class="auth-perk-item">
            <span class="auth-perk-badge">☁️</span>
            <div><strong>Cloud Save Permanen</strong><span>Stage, kostum DIY, Sovereign 24K & ★ VIP aman lintas perangkat.</span></div>
          </div>
        </div>

        <button class="btn btn-google auth-gate-cta" id="btn-auth-gate-google" ${this.authLoggingIn ? 'disabled' : ''}>
          ${GOOGLE_G_ICON}
          <span>${this.authLoggingIn ? 'Membuka Google Login...' : 'Continue with Google'}</span>
        </button>

        <div class="auth-gate-footnote">Gratis 100% • Tanpa password baru • Langsung masuk arena setelah login</div>
      </div>
    `;

    this.authGateOverlay.querySelector('#btn-auth-gate-google')?.addEventListener('click', () => {
      if (this.authLoggingIn) return;
      this.authLoggingIn = true;
      this.renderAuthGate();
      void this.actions.onGoogleLogin();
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

    const vipCostumes = SUPPORTER_COSTUME_IDS.map((id) => getCostumeById(id));
    const vipPreviewBtns = vipCostumes
      .map(
        (c) => `
          <button class="vip-outfit-chip" data-vip-preview="${c.id}">
            <span class="vip-swatch" style="background:${c.torsoColor};border-color:${c.accentColor};"></span>
            <span>${escHtml(c.name)}</span>
          </button>
        `
      )
      .join('');

    const feedbackHtml = this.redeemFeedback
      ? `<div class="redeem-feedback ${this.redeemFeedback.ok ? 'ok' : 'err'}">${escHtml(this.redeemFeedback.message)}</div>`
      : '';

    this.supportOverlay.innerHTML = `
      <div class="modal-card support-card">
        <div class="settings-header">
          <div>
            <div class="support-kicker-row">
              <span class="tag tag-vip">${p.isSupporter ? '★ MYTHIC VIP ACTIVE' : `SAWERIA VIP PACK • ${escHtml(MONETIZATION_CONFIG.packPriceLabel)}`}</span>
            </div>
            <div class="modal-title settings-title">MYTHIC VIP PACK</div>
            <div class="settings-sub">100% Kosmetik Eksklusif (No Pay-to-Win) • Sekali bayar ${escHtml(MONETIZATION_CONFIG.packPriceLabel)} aktif permanen!</div>
          </div>
          <button class="btn btn-sm" id="btn-support-close">Close</button>
        </div>

        <a class="support-link-btn saweria solo" href="${escHtml(MONETIZATION_CONFIG.saweriaUrl)}" target="_blank" rel="noopener noreferrer">
          <div class="sl-left">
            <span class="sl-top">SAWERIA • QRIS / GOPAY / OVO / DANA • OTOMATIS</span>
            <strong>Buka Mythic VIP Pack — ${escHtml(MONETIZATION_CONFIG.packPriceLabel)} →</strong>
            <span class="sl-sub">Bayar nominal pas ${escHtml(MONETIZATION_CONFIG.packPriceLabel)} pakai email aktif kamu di Saweria, lalu langsung klaim di bawah!</span>
          </div>
          <span class="sl-price-pill">${escHtml(MONETIZATION_CONFIG.packPriceLabel)}</span>
        </a>

        <div class="settings-section vip-perks-box">
          <div class="settings-section-title">${escHtml(MONETIZATION_CONFIG.supporterPackName)} — ISI PAKET</div>
          <div class="vip-perk-list">
            <div><strong>• 3 Kostum 3D Mythic Custom</strong> (klik untuk langsung lihat 360° di 3D Studio!):</div>
            <div class="vip-outfit-row">${vipPreviewBtns}</div>
            <div><strong>• Barongsai Raja:</strong> Topeng Barongsai 3D full mane + tanduk emas + cermin + tunik sisik naga</div>
            <div><strong>• Gatotkaca Besi:</strong> Mahkota Wayang 3D + Sumping + Bintang Kotang nyala + Sayap Besi 3D</div>
            <div><strong>• Cyber Oni Shogun:</strong> Topeng Oni bertaring + Kabuto sabit emas + Sode + Dual Katana 3D</div>
            <div><strong>• Bonus:</strong> 3 Tema Hit Impact FX (24K Gold / Cyber Neon / Blood Ink) + Badge <strong>★ VIP</strong> di Menu, Ranks & Online PvP!</div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Klaim VIP Otomatis (Email Saweria / Kode Redeem)</div>
          <div class="redeem-row">
            <input
              type="text"
              id="inp-redeem-code"
              class="text-input"
              maxlength="80"
              placeholder="EMAIL SAWERIA ATAU KODE KS-XXXX-XXXX"
              value="${escHtml(this.redeemDraftCode)}"
            />
            <button class="btn btn-primary" id="btn-redeem-submit">Klaim VIP</button>
          </div>
          ${feedbackHtml}
          <div class="redeem-note">Sudah sawer ${escHtml(MONETIZATION_CONFIG.packPriceLabel)}? Masukkan <strong>Email Saweria</strong> kamu (atau kode redeem) — otomatis verifikasi & buka permanen!</div>
        </div>
      </div>
    `;

    this.supportOverlay.querySelector('#btn-support-close')?.addEventListener('click', () => this.closeSupport());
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
    const outfit = getCostumeById(p.equippedCostume, p.customCostumes);
    const isWorld = this.leaderboardTab === 'world';
    const configured = cloudService.isConfigured();

    const renderRow = (r: LeaderboardEntry, idx: number) => {
      const rank = idx + 1;
      const medal = rank === 1 ? 'rank-gold' : rank === 2 ? 'rank-silver' : rank === 3 ? 'rank-bronze' : '';
      const isYou = r.tag === 'YOU';
      const tagBadge =
        r.tag === 'YOU'
          ? '<span class="tag tag-eq">YOU</span>'
          : r.tag === 'WORLD'
            ? '<span class="tag tag-world">REAL</span>'
            : r.tag === 'FRIEND'
              ? '<span class="tag tag-friend">FRIEND</span>'
              : '<span class="tag tag-id">RIVAL</span>';
      const avatarHtml = isWorld
        ? r.avatarUrl
          ? `<img class="lb-avatar" src="${escHtml(r.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`
          : `<div class="lb-avatar lb-avatar-fallback">${escHtml((r.name[0] || 'K').toUpperCase())}</div>`
        : '';
      return `
        <div class="lb-row ${isWorld ? 'lb-world-row' : ''} ${isYou ? 'lb-you' : ''}">
          <div class="lb-rank ${medal}">#${rank}</div>
          ${avatarHtml}
          <div class="lb-name-col">
            <div class="lb-name-line">
              <strong>${escHtml(r.name)}</strong>
              ${r.isSupporter ? '<span class="tag tag-vip">★ VIP</span>' : ''}
              ${tagBadge}
            </div>
            <div class="lb-outfit">${escHtml(r.outfitName)}</div>
          </div>
          <div class="lb-stat">${r.bestWpm}<span>WPM</span></div>
          <div class="lb-stat">${r.stagesCleared}/10<span>STG</span></div>
          <div class="lb-stat">${r.pvpWins}<span>PVP</span></div>
          <div class="lb-score">${r.powerScore}<span>PTS</span></div>
        </div>
      `;
    };

    let accountBannerHtml = '';
    if (!configured) {
      accountBannerHtml = `
        <div class="cloud-banner setup">
          <div class="cb-left">
            <div class="cb-title">WORLD LEADERBOARD & GOOGLE LOGIN SIAP DIAKTIFKAN</div>
            <div class="cb-sub">Tambahkan <code>VITE_SUPABASE_URL</code> & <code>VITE_SUPABASE_ANON_KEY</code> di Vercel (panduan lengkap di <strong>SETUP_SUPABASE_GOOGLE.md</strong>).</div>
          </div>
          <button class="btn btn-sm" id="btn-lb-goto-local">Lihat Local</button>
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
              <div class="cb-title">${escHtml(p.playerName)} <span class="tag tag-cloud">☁ CLOUD SAVE ON</span></div>
              <div class="cb-sub">${escHtml(this.cloudUser.email || 'Google Account Connected')} • Skor & VIP tersimpan otomatis</div>
            </div>
          </div>
          <div class="cb-actions">
            <button class="btn btn-sm" id="btn-lb-refresh">↻ Sync</button>
            <button class="btn btn-sm" id="btn-lb-logout">Sign Out</button>
          </div>
        </div>
      `;
    } else {
      accountBannerHtml = `
        <div class="cloud-banner guest">
          <div class="cb-left">
            <div class="cb-title">MASUK WORLD TOP 100 & AKTIFKAN CLOUD SAVE</div>
            <div class="cb-sub">Login Google untuk masuk ranking pemain asli seluruh dunia + simpan progres & ★ VIP lintas HP/PC!</div>
          </div>
          <button class="btn btn-google" id="btn-lb-google-login">
            ${GOOGLE_G_ICON}
            <span>Login with Google</span>
          </button>
        </div>
      `;
    }

    let listContentHtml = '';
    if (isWorld) {
      if (!configured) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>Server Global Leaderboard Belum Dihubungkan</strong>
            <span>Hubungkan Supabase + Google Auth agar pemain asli seluruh dunia tampil live di sini.</span>
          </div>
        `;
      } else if (this.worldLoading) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>Memuat World Top 100...</strong>
            <span>Mengambil ranking terbaru pemain seluruh dunia...</span>
          </div>
        `;
      } else if (this.worldError) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>Gagal Memuat World Leaderboard</strong>
            <span>${escHtml(this.worldError)}</span>
            <button class="btn btn-sm btn-primary" id="btn-lb-retry" style="margin-top:8px;">Coba Lagi</button>
          </div>
        `;
      } else if (this.worldRows.length === 0) {
        listContentHtml = `
          <div class="lb-empty">
            <strong>Belum Ada Pemain di World Leaderboard!</strong>
            <span>Login dengan Google dan mainkan 1 match untuk jadi peringkat #1 Dunia pertama!</span>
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
            <div class="modal-title settings-title">GLOBAL LEADERBOARD</div>
            <div class="settings-sub">World Top 100 pemain asli seluruh dunia + ranking teman Online PvP!</div>
          </div>
          <button class="btn btn-sm" id="btn-lb-close">Close</button>
        </div>

        <div class="lb-mode-tabs">
          <button class="lb-tab-btn ${isWorld ? 'active' : ''}" data-lb-tab="world">🌍 WORLD TOP 100 (REAL)</button>
          <button class="lb-tab-btn ${!isWorld ? 'active' : ''}" data-lb-tab="local">🤝 FRIENDS & LOCAL</button>
        </div>

        ${accountBannerHtml}

        <div class="lb-toolbar">
          <div class="seg-group">
            <button class="seg-btn ${this.leaderboardSort === 'power' ? 'active' : ''}" data-lb-sort="power">Overall</button>
            <button class="seg-btn ${this.leaderboardSort === 'wpm' ? 'active' : ''}" data-lb-sort="wpm">Best WPM</button>
            <button class="seg-btn ${this.leaderboardSort === 'pvp' ? 'active' : ''}" data-lb-sort="pvp">PvP Wins</button>
            <button class="seg-btn ${this.leaderboardSort === 'endless' ? 'active' : ''}" data-lb-sort="endless">Endless</button>
          </div>
          <div class="lb-name-edit">
            <input type="text" id="lb-player-name" class="text-input sm" maxlength="18" value="${escHtml(p.playerName)}" placeholder="Your Name" />
            <button class="btn btn-sm btn-primary" id="btn-lb-save-name">Set Name</button>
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
      this.showToast('NAME UPDATED', `Now fighting as ${val}`);
    };
    this.leaderboardOverlay.querySelector('#btn-lb-save-name')?.addEventListener('click', saveName);
  }

  private renderSettingsModal(): void {
    const p = this.latestProfile;
    if (!p) return;
    const muted = this.latestMuted;

    this.settingsOverlay.innerHTML = `
      <div class="modal-card settings-card">
        <div class="settings-header">
          <div>
            <div class="modal-title settings-title">SETTINGS</div>
            <div class="settings-sub">Changes apply immediately and save automatically.</div>
          </div>
          <button class="btn btn-sm" id="btn-settings-x" aria-label="Close settings">Close</button>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Gameplay & Arena</div>
          <div class="settings-grid">
            <div class="setting-row">
              <span class="setting-label">Word Bank</span>
              <div class="seg-group">
                <button class="seg-btn ${p.lang === 'id' ? 'active' : ''}" data-set-lang="id">Indonesia</button>
                <button class="seg-btn ${p.lang === 'en' ? 'active' : ''}" data-set-lang="en">English</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">Arena Time</span>
              <div class="seg-group">
                <button class="seg-btn ${p.preferredTime === 'day' ? 'active' : ''}" data-set-time="day">Day</button>
                <button class="seg-btn ${p.preferredTime === 'dusk' ? 'active' : ''}" data-set-time="dusk">Dusk</button>
                <button class="seg-btn ${p.preferredTime === 'night' ? 'active' : ''}" data-set-time="night">Night</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">Weather</span>
              <div class="seg-group">
                <button class="seg-btn ${p.weather === 'clear' ? 'active' : ''}" data-set-weather="clear">Clear</button>
                <button class="seg-btn ${p.weather === 'rain' ? 'active' : ''}" data-set-weather="rain">Rain</button>
                <button class="seg-btn ${p.weather === 'storm' ? 'active' : ''}" data-set-weather="storm">Storm</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">Camera Angle</span>
              <div class="seg-group">
                <button class="seg-btn ${p.cameraStyle === 'brawler' ? 'active' : ''}" data-set-cam="brawler">Brawler 3/4</button>
                <button class="seg-btn ${p.cameraStyle === 'side' ? 'active' : ''}" data-set-cam="side">Classic Side</button>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Audio & Volume Mixer</div>
          <div class="settings-grid">
            <div class="vol-row">
              <button class="vol-mute-btn ${muted || p.masterVolume === 0 ? 'muted' : ''}" id="btn-set-mute-icon" title="Mute / Unmute" aria-label="Toggle Mute">
                ${muted || p.masterVolume === 0 ? VOL_MUTE_ICON : VOL_ON_ICON}
              </button>
              <div class="vol-col">
                <div class="vol-head">
                  <span class="setting-label">Master Volume</span>
                  <span class="vol-pct" id="val-vol-master">${muted ? 'MUTED' : `${Math.round(p.masterVolume * 100)}%`}</span>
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
                  <span class="setting-label">SFX & Combat</span>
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
                  <span class="setting-label">Environment / Ambience</span>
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
              <span class="setting-label">Audio Mix</span>
              <div class="seg-group">
                <button class="seg-btn ${p.audioMode === 'adaptive' ? 'active' : ''}" data-set-audio="adaptive">Adaptive Beat</button>
                <button class="seg-btn ${p.audioMode === 'pure' ? 'active' : ''}" data-set-audio="pure">Pure Street</button>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Graphics & Visual FX</div>
          <div class="settings-grid">
            <div class="setting-row">
              <span class="setting-label">Graphics Quality</span>
              <div class="seg-group">
                <button class="seg-btn ${p.graphicsQuality === 'fast' ? 'active' : ''}" data-set-quality="fast">Fast</button>
                <button class="seg-btn ${p.graphicsQuality === 'balanced' ? 'active' : ''}" data-set-quality="balanced">Balanced</button>
                <button class="seg-btn ${p.graphicsQuality === 'high' ? 'active' : ''}" data-set-quality="high">High</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">Show Blood FX</span>
              <div class="seg-group">
                <button class="seg-btn ${p.showBlood ? 'active' : ''}" data-set-blood="show">On</button>
                <button class="seg-btn ${!p.showBlood ? 'active' : ''}" data-set-blood="hide">Off</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">FPS Counter</span>
              <div class="seg-group">
                <button class="seg-btn ${p.showFps ? 'active' : ''}" data-set-fps="show">Show</button>
                <button class="seg-btn ${!p.showFps ? 'active' : ''}" data-set-fps="hide">Hide</button>
              </div>
            </div>
            <div class="setting-row-stack">
              <span class="setting-label">Hit Impact FX ${p.isSupporter ? '<span class="tag tag-vip">VIP</span>' : ''}</span>
              <div class="fx-theme-grid">
                ${HIT_FX_THEME_OPTIONS.map((fx) => {
                  const locked = fx.supporterOnly && !p.isSupporter;
                  return `<button class="fx-theme-btn ${p.hitFxTheme === fx.id ? 'active' : ''} ${locked ? 'locked-chip' : ''}" data-set-fx="${fx.id}" data-fx-locked="${locked ? '1' : '0'}"><span class="fx-dot" style="background:${fx.swatch};"></span>${locked ? '🔒 ' : ''}${fx.label}</button>`;
                }).join('')}
              </div>
            </div>
            <div class="setting-row-stack">
              <span class="setting-label">UI Font Style</span>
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
          <span class="settings-hint">Press Esc anytime to pause or close</span>
          <button class="btn btn-primary" id="btn-settings-done">Done</button>
        </div>
      </div>
    `;

    this.settingsOverlay.querySelector('#btn-settings-x')?.addEventListener('click', () => this.closeSettings());
    this.settingsOverlay.querySelector('#btn-settings-done')?.addEventListener('click', () => this.closeSettings());

    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeLang(btn.dataset.setLang as WordLang));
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
    this.settingsOverlay.querySelectorAll<HTMLButtonElement>('[data-set-fx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.fxLocked === '1') {
          this.showToast('SUPPORTER EXCLUSIVE', 'Buka via Street Legend Supporter Pack!');
          if (this.latestProfile) this.openSupport(this.latestProfile);
          return;
        }
        this.actions.onChangeHitFxTheme(btn.dataset.setFx as HitFxTheme);
      });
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
    this.view = 'menu';
    this.hudRefs = null;
    this.latestProfile = profile;
    this.latestMuted = muted;

    const equipped = getCostumeById(profile.equippedCostume, profile.customCostumes);
    const highestUnlocked = this.getHighestUnlockedStage(profile);
    if (!this.isStageUnlocked(this.selectedStage, profile)) {
      this.selectedStage = highestUnlocked;
    }
    const activeStage = STREET_LADDER[this.selectedStage] ?? STREET_LADDER[0];

    let leftPanelHtml = '';

    if (this.menuPage === 'home') {
      const nextStageNum = Math.min(STREET_LADDER.length, highestUnlocked + 1);
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="left-menu-head">
            <span class="left-menu-kicker">SELECT MODE</span>
            <span class="meta-chip">${escHtml(equipped.name)}</span>
          </div>

          <div class="mode-stack">
            <button class="mode-nav-btn primary" data-open-page="stages">
              <div class="mnb-main">
                <span class="mnb-title">STREET LADDER</span>
                <span class="mnb-sub">10-Stage Story • Stage ${nextStageNum} Ready</span>
              </div>
              <span class="mnb-badge">${profile.defeatedStages.length}/10</span>
            </button>

            <button class="mode-nav-btn" data-open-page="pvp">
              <div class="mnb-main">
                <span class="mnb-title">ONLINE PVP</span>
                <span class="mnb-sub">${this.pvpStatus.state === 'connected' ? 'Friend Connected • Ready!' : 'Live 1v1 Friend Duel'}</span>
              </div>
              <span class="mnb-arrow">→</span>
            </button>

            <button class="mode-nav-btn" data-open-page="endless">
              <div class="mnb-main">
                <span class="mnb-title">ENDLESS SURVIVAL</span>
                <span class="mnb-sub">Wave Streak • Best Wave ${profile.bestEndlessWave}</span>
              </div>
              <span class="mnb-arrow">→</span>
            </button>

            <button class="mode-nav-btn" data-open-page="practice">
              <div class="mnb-main">
                <span class="mnb-title">FREE PRACTICE</span>
                <span class="mnb-sub">No-KO Spar & Parry Lab</span>
              </div>
              <span class="mnb-arrow">→</span>
            </button>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'stages') {
      const stageRows = STREET_LADDER.map((st) => {
        const unlocked = this.isStageUnlocked(st.stageIndex, profile);
        const cleared = profile.defeatedStages.includes(st.stageIndex);
        const sel = this.selectedStage === st.stageIndex ? 'selected' : '';
        const isNext = unlocked && !cleared;
        const badgeText = !unlocked
          ? '🔒 LOCKED'
          : cleared
            ? 'CLEARED'
            : isNext
              ? 'NEXT'
              : st.timeOfDay.toUpperCase();
        const badgeClass = !unlocked ? 'locked' : cleared ? 'cleared' : isNext ? 'next' : '';

        return `
          <button class="stage-row-btn ${sel} ${unlocked ? '' : 'locked'}" data-stage="${st.stageIndex}" data-stage-locked="${unlocked ? '0' : '1'}">
            <div class="sr-num">${st.stageIndex + 1}</div>
            <div class="sr-info">
              <div class="sr-name">${escHtml(st.name)}</div>
              <div class="sr-sub">${unlocked ? escHtml(st.title.replace(/^Stage \d+ — /, '')) : `Kalahkan Stage ${st.stageIndex} untuk membuka`}</div>
            </div>
            <span class="st-badge ${badgeClass}">${badgeText}</span>
          </button>
        `;
      }).join('');

      leftPanelHtml = `
        <div class="dock-panel left-menu-card stages-panel pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">STREET LADDER</div>
              <div class="subpage-sub">${profile.defeatedStages.length}/10 Stages Cleared • Sequential Unlock</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">← Back</button>
          </div>

          <div class="stage-vertical-list">${stageRows}</div>

          <div class="stage-selected-box">
            <div class="ss-title">${escHtml(activeStage.title)}</div>
            <div class="ss-gimmick">${escHtml(activeStage.gimmickLabel)}</div>
            <div class="setting-row">
              <span class="setting-label">Weather</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
                <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">Rain</button>
                <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">Storm</button>
              </div>
            </div>
            <button class="btn btn-primary btn-cta full-w" id="btn-play-stage">FIGHT STAGE ${this.selectedStage + 1}</button>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'pvp') {
      const ps = this.pvpStatus;
      const isConn = ps.state === 'connected' || ps.state === 'in_match';
      const isWaiting = ps.state === 'waiting' || ps.state === 'creating';

      const roomBlock =
        isConn && ps.opponent
          ? `
            <div class="pvp-connected-box vertical">
              <div class="pvp-conn-badge">CONNECTED • ${(ps.transport ?? 'webrtc').toUpperCase()}</div>
              <div class="pvp-vs-title">${escHtml(profile.playerName)} <span class="vs-sep">VS</span> ${escHtml(ps.opponent.name)}</div>
              <div class="pvp-opp-meta">Outfit: <strong>${escHtml(ps.opponent.costume.name)}</strong> • Best WPM: ${ps.opponent.leaderboard.bestWpm}</div>
              <div class="pvp-actions-row">
                ${
                  ps.role === 'host'
                    ? '<button class="btn btn-primary btn-cta full-w" id="btn-pvp-start">START PVP DUEL</button>'
                    : '<span class="meta-chip">Waiting for host to start...</span>'
                }
                <button class="btn btn-sm" id="btn-pvp-leave">Leave</button>
              </div>
            </div>
          `
          : `
            <div class="pvp-stack">
              <div class="pvp-col">
                <div class="pvp-col-title">Host a Room</div>
                ${
                  isWaiting
                    ? `
                      <div class="pvp-code-box">
                        <span class="pvp-code">${ps.roomCode}</span>
                        <button class="btn btn-sm btn-primary" id="btn-pvp-copy-link">Copy Link</button>
                        <button class="btn btn-sm" id="btn-pvp-leave">Cancel</button>
                      </div>
                    `
                    : `<button class="btn btn-primary full-w" id="btn-pvp-create">Create Friend Room</button>`
                }
              </div>
              <div class="pvp-col">
                <div class="pvp-col-title">Join Friend’s Room</div>
                <div class="pvp-join-row">
                  <input type="text" id="inp-pvp-code" class="text-input" maxlength="8" placeholder="ROOM CODE" value="${escHtml(this.joinCodeInput)}" />
                  <button class="btn btn-primary" id="btn-pvp-join">Join</button>
                </div>
              </div>
            </div>
          `;

      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">ONLINE PVP</div>
              <div class="subpage-sub">Record: ${profile.pvpWins}W - ${profile.pvpLosses}L</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">← Back</button>
          </div>
          ${roomBlock}
          <div class="left-sub-footer">
            <div class="meta-text">${escHtml(ps.statusText)}</div>
            <div class="setting-row">
              <span class="setting-label">Arena Time</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">Day</button>
                <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">Dusk</button>
                <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">Night</button>
              </div>
            </div>
            <div class="setting-row">
              <span class="setting-label">Weather</span>
              <div class="seg-group">
                <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
                <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">Rain</button>
                <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">Storm</button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (this.menuPage === 'endless') {
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">ENDLESS SURVIVAL</div>
              <div class="subpage-sub">Best Wave: ${profile.bestEndlessWave}</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">← Back</button>
          </div>
          <p class="mode-brief-desc">
            Face escalating waves of all 10 street bosses back-to-back. Recover +28 HP after every knockout and climb the Leaderboard!
          </p>
          <div class="mode-pills">
            <span class="meta-chip">One Life</span>
            <span class="meta-chip">Word Bank: ${profile.lang.toUpperCase()}</span>
            <span class="meta-chip">${escHtml(equipped.name)}</span>
          </div>
          <div class="setting-row">
            <span class="setting-label">Arena Time</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">Day</button>
              <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">Dusk</button>
              <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">Night</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">Weather</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
              <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">Rain</button>
              <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">Storm</button>
            </div>
          </div>
          <button class="btn btn-primary btn-cta full-w" id="btn-play-endless">START ENDLESS</button>
        </div>
      `;
    } else {
      leftPanelHtml = `
        <div class="dock-panel left-menu-card pointer-on">
          <div class="subpage-head">
            <div>
              <div class="subpage-title">FREE PRACTICE</div>
              <div class="subpage-sub">No-KO Spar & Parry Lab</div>
            </div>
            <button class="btn btn-sm" id="btn-menu-back">← Back</button>
          </div>
          <p class="mode-brief-desc">
            Infinite HP sparring arena. Warm up your typing speed, practice split-second Parry windows, and test every stance & custom outfit freely.
          </p>
          <div class="mode-pills">
            <span class="meta-chip">No Damage Penalty</span>
            <span class="meta-chip">Word Bank: ${profile.lang.toUpperCase()}</span>
          </div>
          <div class="setting-row">
            <span class="setting-label">Arena Time</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">Day</button>
              <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">Dusk</button>
              <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">Night</button>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">Weather</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
              <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">Rain</button>
              <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">Storm</button>
            </div>
          </div>
          <button class="btn btn-primary btn-cta full-w" id="btn-play-practice">ENTER PRACTICE</button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="menu-shell left-layout">
        <div class="menu-topbar">
          <div class="brand-block">
            <h1 class="brand-title">KEYSTRIKE</h1>
            <div class="brand-pill">${profile.isSupporter ? '★ VIP • ' : ''}${escHtml(profile.playerName.toUpperCase())} • STREET TYPING BRAWLER</div>
          </div>

          <div class="topbar-right pointer-on">
            <div class="top-record-strip">
              <div class="rec-cell"><div class="rec-val">${profile.bestWpm}</div><div class="rec-lbl">Best WPM</div></div>
              <div class="rec-cell"><div class="rec-val">${profile.defeatedStages.length}/10</div><div class="rec-lbl">Stages</div></div>
              <div class="rec-cell"><div class="rec-val">${profile.totalWins}</div><div class="rec-lbl">Wins</div></div>
            </div>
            <div class="topbar-nav">
              ${
                this.cloudUser
                  ? `<button class="btn btn-icon btn-account signed-in" id="btn-google-account" title="Cloud Save Active • Klik untuk World Ranks">
                      ${
                        this.cloudUser.avatarUrl
                          ? `<img class="nav-avatar" src="${escHtml(this.cloudUser.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`
                          : `<span class="nav-avatar-dot">☁</span>`
                      }
                      <span>${escHtml(profile.playerName.split(' ')[0].slice(0, 10))}</span>
                    </button>`
                  : `<button class="btn btn-icon btn-google-top" id="btn-google-signin" title="Login Google untuk World Leaderboard & Cloud Save">
                      ${GOOGLE_G_ICON}
                      <span>Login</span>
                    </button>`
              }
              <button class="btn btn-icon btn-support ${profile.isSupporter ? 'vip-active' : ''}" id="btn-open-support">
                ${SUPPORT_ICON}
                <span>${profile.isSupporter ? 'VIP' : 'Support'}</span>
              </button>
              <button class="btn btn-icon" id="btn-open-leaderboard">
                ${TROPHY_ICON}
                <span>Ranks</span>
              </button>
              <button class="btn btn-icon" id="btn-open-locker">
                ${LOCKER_ICON}
                <span>Studio</span>
                <span class="btn-count">${profile.unlockedCostumes.length}/${COSTUMES.length}</span>
              </button>
              <button class="btn btn-icon" id="btn-open-settings" aria-label="Settings">
                ${GEAR_ICON}
                <span>Settings</span>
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
    this.view = 'locker';
    this.hudRefs = null;
    this.latestProfile = profile;

    let tabContentHtml = '';
    let footerHtml = '';

    if (this.lockerTab === 'outfits') {
      const allOutfits = [
        ...profile.customCostumes.map((c) => getCostumeById(c.id, profile.customCostumes)),
        ...COSTUMES,
      ];
      const preview = getCostumeById(this.previewCostumeId, profile.customCostumes);
      const isUnlocked = Boolean(preview.isCustom) || profile.unlockedCostumes.includes(preview.id);
      const isEquipped = profile.equippedCostume === preview.id;

      const listHtml = allOutfits
        .map((c) => {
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
                  <span class="c-title">${escHtml(c.name)}</span>
                  <div style="display:flex;gap:4px;">
                    ${c.originTag === 'CUSTOM' ? '<span class="tag tag-friend">DIY</span>' : c.originTag === 'PRESTIGE' ? '<span class="tag tag-prestige">★ 24K</span>' : c.originTag === 'VIP' ? '<span class="tag tag-vip">★ VIP</span>' : c.originTag === 'ID' ? '<span class="tag tag-id">ID</span>' : ''}
                    ${eq ? '<span class="tag tag-eq">Equipped</span>' : unlocked ? '' : '<span class="tag tag-lock">Locked</span>'}
                  </div>
                </div>
                <div class="c-desc">${escHtml(c.description)}</div>
                ${
                  !unlocked
                    ? `<div class="c-hint">${
                        c.id === 'sovereign-gold-24k'
                          ? `Progress: ${escHtml(getGoldPrestigeProgress(profile))}`
                          : `Unlock: ${escHtml(c.unlockHint)}`
                      }</div>`
                    : ''
                }
              </div>
            </button>
          `;
        })
        .join('');

      tabContentHtml = `<div class="locker-list">${listHtml}</div>`;
      const isVipLocked = !isUnlocked && Boolean(preview.supporterOnly);
      footerHtml = `
        <div class="locker-footer">
          <div style="font-size:12px;color:var(--ash);font-weight:600;">
            ${
              isUnlocked
                ? escHtml(preview.subtitle)
                : preview.id === 'sovereign-gold-24k'
                  ? `Grandmaster Goal: ${escHtml(getGoldPrestigeProgress(profile))}`
                  : `Goal: ${escHtml(preview.unlockHint)}`
            }
          </div>
          ${
            isVipLocked
              ? `<button class="btn btn-primary" id="btn-locker-vip">★ Unlock VIP Pack</button>`
              : `<button
                  class="btn ${isUnlocked && !isEquipped ? 'btn-primary' : ''}"
                  id="btn-equip-costume"
                  ${!isUnlocked || isEquipped ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}
                >
                  ${isEquipped ? 'Equipped' : isUnlocked ? 'Equip' : 'Locked'}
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
            <label class="studio-label">Fighter Name</label>
            <input type="text" id="inp-char-name" class="text-input" maxlength="18" value="${escHtml(profile.playerName)}" />
          </div>

          <div class="studio-group">
            <div class="studio-label-row">
              <label class="studio-label">Skin Tone</label>
              <input type="color" id="inp-skin-custom" class="color-picker-mini" value="${profile.skinTone}" />
            </div>
            <div class="swatch-row">${skinSwatches}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Hair Style</label>
            <div class="chip-grid">${hairBtns}</div>
          </div>

          <div class="studio-group">
            <div class="studio-label-row">
              <label class="studio-label">Hair Color</label>
              <input type="color" id="inp-hair-custom" class="color-picker-mini" value="${profile.hairColor}" />
            </div>
            <div class="swatch-row">${hairSwatches}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Fighting Idle Stance (Live 3D Preview)</label>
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
          <div style="font-size:11.5px;color:var(--ash);font-weight:600;">Changes save live & appear in Online PvP!</div>
          <button class="btn btn-primary btn-sm" id="btn-char-done">Done</button>
        </div>
      `;
    } else {
      // CUSTOM OUTFIT STUDIO (DIY!) — parts unlock as player earns costumes through stages & fights
      const unlockedParts = getUnlockedDiyParts(profile.unlockedCostumes);
      this.studioDraft = sanitizeCustomCostume(this.studioDraft, profile.unlockedCostumes);
      const d = this.studioDraft;

      const patternChips = PATTERN_OPTIONS.map((pt) => {
        const isUnlocked = unlockedParts.patterns.has(pt.id);
        const hint = isUnlocked ? pt.label : getDiyPartUnlockHint('pattern', pt.id);
        return `<button class="chip-btn ${d.pattern === pt.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-pattern="${pt.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${pt.label}</button>`;
      }).join('');

      const pantsChips = PANTS_STYLE_OPTIONS.map((ps) => {
        const isUnlocked = unlockedParts.pantsStyles.has(ps.id);
        const hint = isUnlocked ? ps.label : getDiyPartUnlockHint('pantsStyle', ps.id);
        return `<button class="chip-btn ${(d.pantsStyle ?? 'cargo') === ps.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-pants="${ps.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${ps.label}</button>`;
      }).join('');

      const shoeChips = SHOE_STYLE_OPTIONS.map((sh) => {
        const isUnlocked = unlockedParts.shoeStyles.has(sh.id);
        const hint = isUnlocked ? sh.label : getDiyPartUnlockHint('shoeStyle', sh.id);
        return `<button class="chip-btn ${(d.shoeStyle ?? 'sneakers') === sh.id ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-shoe="${sh.id}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${sh.label}</button>`;
      }).join('');

      const gearChips = GEAR_TOGGLE_ITEMS.map((g) => {
        const isUnlocked = unlockedParts.gear.has(g.key);
        const hint = isUnlocked ? g.label : getDiyPartUnlockHint('gear', g.key);
        return `<button class="chip-btn ${d.gearKeys.includes(g.key) ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-gear="${g.key}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${g.label}</button>`;
      }).join('');

      const sleevelessUnlocked = unlockedParts.sleeveless;
      const sleevelessHint = sleevelessUnlocked
        ? 'Sleeveless Cut'
        : getDiyPartUnlockHint('sleeveless', 'sleeveless');

      const accChips = HEAD_ACCESSORY_ITEMS.map((a) => {
        const isUnlocked = unlockedParts.headAccessories.has(a.key);
        const hint = isUnlocked ? a.label : getDiyPartUnlockHint('headAccessory', a.key);
        return `<button class="chip-btn ${d.headAccessories.includes(a.key) ? 'active' : ''} ${isUnlocked ? '' : 'locked-chip'}" data-st-acc="${a.key}" data-locked="${isUnlocked ? '0' : '1'}" title="${escHtml(hint)}">${isUnlocked ? '' : '🔒 '}${a.label}</button>`;
      }).join('');

      const helmetUnlocked = unlockedParts.gear.has('Helmet_Ojol');
      const anyHeadAccUnlocked = unlockedParts.headAccessories.size > 0;

      tabContentHtml = `
        <div class="studio-scroll">
          <div class="diy-progress-banner">
            <strong>DIY PARTS UNLOCKED</strong>
            <span>${unlockedParts.patterns.size}/${PATTERN_OPTIONS.length} Tops • ${unlockedParts.pantsStyles.size}/${PANTS_STYLE_OPTIONS.length} Pants • ${unlockedParts.shoeStyles.size}/${SHOE_STYLE_OPTIONS.length} Shoes • ${unlockedParts.gear.size}/${GEAR_TOGGLE_ITEMS.length} Gear</span>
            <small>Kalahkan lawan di Stage untuk membuka baju, celana boxer, sepatu & aksesori baru!</small>
          </div>

          <div class="studio-group">
            <label class="studio-label">Custom Outfit Name</label>
            <input type="text" id="st-name" class="text-input" maxlength="22" value="${escHtml(d.name)}" />
          </div>

          <div class="studio-group">
            <label class="studio-label">Top / Jacket Pattern</label>
            <div class="chip-grid">${patternChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Pants / Shorts Style</label>
            <div class="chip-grid">${pantsChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Footwear / Shoes Style</label>
            <div class="chip-grid">${shoeChips}</div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Colors (Live 3D Preview)</label>
            <div class="color-grid">
              <label class="color-cell"><span>Top</span><input type="color" data-st-col="torsoColor" value="${d.torsoColor}" /></label>
              <label class="color-cell"><span>Accent</span><input type="color" data-st-col="accentColor" value="${d.accentColor}" /></label>
              <label class="color-cell"><span>Inner</span><input type="color" data-st-col="undershirtColor" value="${d.undershirtColor}" /></label>
              <label class="color-cell"><span>Pants</span><input type="color" data-st-col="pantsColor" value="${d.pantsColor}" /></label>
              <label class="color-cell"><span>Shoes</span><input type="color" data-st-col="shoeColor" value="${d.shoeColor}" /></label>
              <label class="color-cell"><span>Sole</span><input type="color" data-st-col="soleColor" value="${d.soleColor ?? '#eee9df'}" /></label>
              <label class="color-cell"><span>Wraps</span><input type="color" data-st-col="wrapColor" value="${d.wrapColor}" /></label>
              ${helmetUnlocked ? `<label class="color-cell"><span>Helmet</span><input type="color" data-st-col="helmetColor" value="${d.helmetColor}" /></label>` : ''}
              ${anyHeadAccUnlocked ? `<label class="color-cell"><span>Headgear</span><input type="color" data-st-col="headAccessoryColor" value="${d.headAccessoryColor}" /></label>` : ''}
            </div>
          </div>

          <div class="studio-group">
            <label class="studio-label">3D Gear & Layers</label>
            <div class="chip-grid">
              ${gearChips}
              <button class="chip-btn ${d.sleeveless ? 'active' : ''} ${sleevelessUnlocked ? '' : 'locked-chip'}" id="btn-st-sleeveless" data-locked="${sleevelessUnlocked ? '0' : '1'}" title="${escHtml(sleevelessHint)}">${sleevelessUnlocked ? '' : '🔒 '}Sleeveless</button>
            </div>
          </div>

          <div class="studio-group">
            <label class="studio-label">Head Accessories</label>
            <div class="chip-grid">${accChips}</div>
          </div>
        </div>
      `;
      footerHtml = `
        <div class="locker-footer">
          <button class="btn btn-sm" id="btn-st-new">+ New Slot</button>
          <button class="btn btn-primary" id="btn-st-save">Save & Equip</button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="locker-shell">
        <div class="locker-stage-controls pointer-on">
          <div style="font-size:12px;color:var(--ash);font-weight:600;">Drag mouse to rotate 360° • Scroll to zoom</div>
          <div class="locker-control-row">
            <span class="locker-ctrl-lbl">Time</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.preferredTime === 'day' ? 'active' : ''}" data-time="day">Day</button>
              <button class="seg-btn ${profile.preferredTime === 'dusk' ? 'active' : ''}" data-time="dusk">Dusk</button>
              <button class="seg-btn ${profile.preferredTime === 'night' ? 'active' : ''}" data-time="night">Night</button>
            </div>
          </div>
          <div class="locker-control-row">
            <span class="locker-ctrl-lbl">Weather</span>
            <div class="seg-group">
              <button class="seg-btn ${profile.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
              <button class="seg-btn ${profile.weather === 'rain' ? 'active' : ''}" data-weather="rain">Rain</button>
              <button class="seg-btn ${profile.weather === 'storm' ? 'active' : ''}" data-weather="storm">Storm</button>
            </div>
          </div>
        </div>

        <div class="locker-drawer pointer-on">
          <div class="panel-head" style="margin-bottom:0;">
            <div>
              <h2 style="font-family:var(--font-display);font-size:30px;letter-spacing:0.04em;line-height:1;">STREET STUDIO</h2>
              <div style="font-size:11.5px;color:var(--ash);margin-top:2px;">${profile.unlockedCostumes.length}/${COSTUMES.length} outfits • DIY Customizer</div>
            </div>
            <button class="btn btn-sm" id="btn-close-locker">Back</button>
          </div>

          <div class="locker-tabs">
            <button class="locker-tab ${this.lockerTab === 'outfits' ? 'active' : ''}" data-ltab="outfits">Outfits (${COSTUMES.length + profile.customCostumes.length})</button>
            <button class="locker-tab ${this.lockerTab === 'character' ? 'active' : ''}" data-ltab="character">Character</button>
            <button class="locker-tab ${this.lockerTab === 'studio' ? 'active' : ''}" data-ltab="studio">Custom DIY</button>
          </div>

          ${tabContentHtml}
          ${footerHtml}
        </div>
      </div>
    `;

    // Shared locker listeners
    this.root.querySelectorAll<HTMLButtonElement>('[data-ltab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.lockerTab = btn.dataset.ltab as LockerTab;
        if (this.lockerTab === 'studio') {
          this.actions.onPreviewCustomDraft(this.studioDraft);
        } else {
          this.actions.onPreviewCostume(this.previewCostumeId);
        }
        this.renderLocker(profile);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeTimeOfDay(btn.dataset.time as TimeOfDay));
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => this.actions.onChangeWeather(btn.dataset.weather as WeatherMode));
    });
    this.root.querySelector('#btn-close-locker')?.addEventListener('click', () => this.actions.onCloseLocker());

    // Outfits tab listeners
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
          this.showToast('STYLE LOCKED', getDiyPartUnlockHint('pattern', pt));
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
          this.showToast('PANTS LOCKED', getDiyPartUnlockHint('pantsStyle', ps));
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
          this.showToast('FOOTWEAR LOCKED', getDiyPartUnlockHint('shoeStyle', sh));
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
          this.showToast('GEAR LOCKED', getDiyPartUnlockHint('gear', key));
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
        this.showToast('STYLE LOCKED', getDiyPartUnlockHint('sleeveless', 'sleeveless'));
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
          this.showToast('ACCESSORY LOCKED', getDiyPartUnlockHint('headAccessory', key));
          return;
        }
        const idx = this.studioDraft.headAccessories.indexOf(key);
        if (idx >= 0) this.studioDraft.headAccessories.splice(idx, 1);
        else this.studioDraft.headAccessories.push(key);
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
    const equipped = getCostumeById(profile.equippedCostume, profile.customCostumes);

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="fighter-hud">
          <div class="fighter-meta">
            <span class="fighter-name">${escHtml(profile.playerName)}</span>
            <span class="fighter-sub">${escHtml(equipped.name)}</span>
          </div>
          <div class="hp-frame">
            <div class="hp-trail" id="hud-p-trail"></div>
            <div class="hp-fill" id="hud-p-hp"></div>
          </div>
          <div class="round-row" id="hud-p-pips"></div>
        </div>

        <div class="hud-center-box pointer-on">
          <div class="hud-round-title" id="hud-round">ROUND 1</div>
          <div class="hud-gimmick-text" id="hud-gimmick">${escHtml(snapshot.stage.gimmickLabel)}</div>
          <div class="hud-quick-actions">
            <button class="seg-btn" id="hud-mute">${muted ? 'Muted' : 'Audio'}</button>
            <button class="seg-btn" id="hud-pause">Esc Pause</button>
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
          <div class="round-row" id="hud-e-pips"></div>
        </div>
      </div>

      <div class="combo-float" id="hud-combo-float">
        <div class="combo-num" id="hud-combo-num">0</div>
        <div class="combo-label">WORD COMBO</div>
      </div>

      <div class="typing-deck">
        <div class="callout-banner" id="hud-callout"></div>
        <div class="prompt-shell" id="hud-prompt-shell">
          <div class="parry-ring-wrap">
            <svg class="parry-ring-svg" viewBox="0 0 54 54">
              <circle class="parry-ring-bg" cx="27" cy="27" r="22"></circle>
              <circle class="parry-ring-fg" id="hud-parry-ring" cx="27" cy="27" r="22"></circle>
            </svg>
            <div class="parry-ring-icon">!</div>
          </div>
          <div class="prompt-body">
            <div class="prompt-meta-row">
              <span class="prompt-kind" id="hud-prompt-kind">LIGHT STRIKE</span>
              <span class="prompt-next" id="hud-prompt-next">Next: —</span>
            </div>
            <div class="prompt-word" id="hud-prompt-word"></div>
          </div>
        </div>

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
          <div class="modal-title">PAUSED</div>
          <div class="pause-sub">${escHtml(snapshot.stage.title)} • ${escHtml(snapshot.stage.gimmickLabel)}</div>
          <div class="pause-actions">
            <button class="btn btn-primary" id="btn-resume">Resume Fight</button>
            <button class="btn btn-icon" id="btn-pause-settings">${GEAR_ICON}<span>Settings</span></button>
            <div class="pause-secondary-row">
              ${snapshot.mode !== 'pvp' ? '<button class="btn" id="btn-pause-rematch">Restart</button>' : ''}
              <button class="btn" id="btn-pause-menu">Main Menu</button>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-backdrop pointer-on" id="hud-result-overlay" style="display:none;"></div>
    `;

    this.hudRefs = {
      pHp: this.root.querySelector('#hud-p-hp')!,
      pTrail: this.root.querySelector('#hud-p-trail')!,
      eHp: this.root.querySelector('#hud-e-hp')!,
      eTrail: this.root.querySelector('#hud-e-trail')!,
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
      pauseOverlay: this.root.querySelector('#hud-pause-overlay')!,
      resultOverlay: this.root.querySelector('#hud-result-overlay')!,
      muteBtn: this.root.querySelector('#hud-mute')!,
    };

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
      pPips: -1,
      ePips: -1,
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
      paused: false,
      muted: false,
    };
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
      if (snap.playerRoundsWon !== c.pPips) {
        c.pPips = snap.playerRoundsWon;
        r.pPips.innerHTML = [0, 1]
          .map((i) => `<span class="round-diamond ${snap.playerRoundsWon > i ? 'won' : ''}"></span>`)
          .join('');
      }
      if (snap.enemyRoundsWon !== c.ePips) {
        c.ePips = snap.enemyRoundsWon;
        r.ePips.innerHTML = [0, 1]
          .map((i) => `<span class="round-diamond ${snap.enemyRoundsWon > i ? 'won' : ''}"></span>`)
          .join('');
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

    const gimmickLine =
      snap.mode === 'pvp'
        ? `Rival: ${this.pvpStatus.opponentWpm} WPM • Combo ${this.pvpStatus.opponentCombo}`
        : snap.stage.gimmickLabel;
    if (gimmickLine !== c.gimmick) {
      c.gimmick = gimmickLine;
      r.gimmick.textContent = gimmickLine;
    }

    if (muted !== c.muted) {
      c.muted = muted;
      r.muteBtn.textContent = muted ? 'Muted' : 'Audio';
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
    const kindKey = `${p.kind}|${p.doubleParryRemaining}|${p.flicker}`;
    if (kindKey !== c.promptKind) {
      c.promptKind = kindKey;
      r.promptShell.classList.toggle('parry', p.kind === 'parry');
      r.promptShell.classList.toggle('finisher', p.kind === 'finisher');
      r.promptWord.classList.toggle('flicker', p.flicker);
      r.promptKind.textContent =
        p.kind === 'parry'
          ? p.doubleParryRemaining > 0
            ? 'DOUBLE STRIKE INCOMING — TYPE TO PARRY'
            : 'INCOMING STRIKE — TYPE TO PARRY'
          : p.kind === 'finisher'
            ? 'OVERDRIVE FINISHER — SHATTER GUARD'
            : p.kind === 'heavy'
              ? 'HEAVY COMBO'
              : 'LIGHT STRIKE';
    }

    if (p.kind === 'parry' && p.timeTotal > 0) {
      const ratio = Math.max(0, Math.min(1, p.timeRemaining / p.timeTotal));
      r.parryRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    }

    const nextText = p.kind === 'parry' ? 'BRACE!' : `Next: ${snap.nextWordPreview}`;
    if (nextText !== c.nextWord) {
      c.nextWord = nextText;
      r.promptNext.textContent = nextText;
    }

    const promptKey = `${p.text}|${p.typedIndex}`;
    if (promptKey !== c.promptKey) {
      c.promptKey = promptKey;
      const done = p.text.slice(0, p.typedIndex);
      const cur = p.text[p.typedIndex] ?? '';
      const rem = p.text.slice(p.typedIndex + 1);
      const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/ /g, '&nbsp;');
      r.promptWord.innerHTML = `<span class="ch-done">${safe(done)}</span><span class="ch-cur">${safe(cur)}</span><span class="ch-rem">${safe(rem)}</span>`;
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
      r.overdrive.style.transform = `scaleX(${Math.min(1, snap.overdrive / 100)})`;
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
    const overlay = this.hudRefs.resultOverlay;
    const canNext =
      snap.mode === 'ladder' && snap.playerWonMatch && snap.stage.stageIndex < STREET_LADDER.length - 1;

    const unlockHtml =
      this.lastUnlockedInMatch.length > 0
        ? `<div class="unlock-callout">
             <strong style="color:var(--crimson);display:block;font-family:var(--font-mono);font-size:11px;margin-bottom:3px;">NEW OUTFIT UNLOCKED</strong>
             ${this.lastUnlockedInMatch.map((id) => escHtml(getCostumeById(id).name)).join(' • ')}
           </div>`
        : '';

    overlay.innerHTML = `
      <div class="modal-card">
        <div style="font-size:12px;color:var(--ash);font-weight:700;">${escHtml(snap.stage.title)}</div>
        <div class="modal-title ${snap.playerWonMatch ? 'win' : 'loss'}">
          ${snap.playerWonMatch ? 'KNOCKOUT VICTORY' : 'KNOCKED OUT'}
        </div>

        <div class="stat-grid">
          <div class="stat-box"><div class="stat-val">${snap.wpm}</div><div class="stat-lbl">Avg WPM</div></div>
          <div class="stat-box"><div class="stat-val">${snap.accuracy}%</div><div class="stat-lbl">Accuracy</div></div>
          <div class="stat-box"><div class="stat-val">${snap.maxCombo}</div><div class="stat-lbl">Max Combo</div></div>
          <div class="stat-box"><div class="stat-val">${snap.perfectParries}</div><div class="stat-lbl">Perfect Parries</div></div>
        </div>

        ${unlockHtml}

        <div class="action-bar">
          ${canNext ? '<button class="btn btn-primary" id="btn-res-next">Next Opponent</button>' : ''}
          <button class="btn ${canNext ? '' : 'btn-primary'}" id="btn-res-rematch">${snap.mode === 'pvp' ? 'PvP Rematch' : 'Rematch'}</button>
          <button class="btn" id="btn-res-photo">KO Street Cam</button>
          <button class="btn" id="btn-res-locker">Studio</button>
          <button class="btn" id="btn-res-menu">Menu</button>
        </div>
      </div>
    `;
    overlay.style.display = 'flex';

    overlay.querySelector('#btn-res-next')?.addEventListener('click', () => this.actions.onNextStage());
    overlay.querySelector('#btn-res-rematch')?.addEventListener('click', () => this.actions.onRematch());
    overlay.querySelector('#btn-res-photo')?.addEventListener('click', () => this.actions.onEnterPhotoMode());
    overlay.querySelector('#btn-res-locker')?.addEventListener('click', () => this.actions.onOpenLocker());
    overlay.querySelector('#btn-res-menu')?.addEventListener('click', () => this.actions.onReturnMenu());
  }

  public renderPhotoModeHud(snap: CombatSnapshot, profile: PlayerProfile): void {
    this.view = 'photo';
    this.hudRefs = null;
    const outfit = getCostumeById(profile.equippedCostume, profile.customCostumes);

    this.root.innerHTML = `
      <div class="photo-hud">
        <div class="photo-bar">
          <div>REC ● STREET CAM — ${snap.stage.timeOfDay.toUpperCase()} • ${profile.weather.toUpperCase()}</div>
          <div class="pointer-on">
            <button class="btn btn-sm" id="btn-exit-photo">Exit Photo Mode (Esc)</button>
          </div>
        </div>
        <div class="photo-bar">
          <div>KEYSTRIKE • ${escHtml(outfit.name.toUpperCase())}</div>
          <div>${snap.wpm} WPM • ${snap.accuracy}% ACC • ${snap.perfectParries} PARRIES • Drag Orbit / Scroll Zoom</div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-exit-photo')?.addEventListener('click', () => this.actions.onExitPhotoMode());
  }
}
