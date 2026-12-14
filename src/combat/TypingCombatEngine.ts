import { WORD_BANKS, WordLang } from '../data/words';
import {
  createEndlessStage,
  createPracticeStage,
  GameMode,
  OpponentStage,
  STREET_LADDER,
  TimeOfDay,
} from '../data/stages';

export type PromptKind = 'light' | 'heavy' | 'parry' | 'finisher';

export interface ActivePrompt {
  text: string;
  typedIndex: number;
  kind: PromptKind;
  timeRemaining: number; // > 0 for parry
  timeTotal: number;
  flicker: boolean;
  doubleParryRemaining: number;
  isOverdriveGuard?: boolean;
}

export interface CombatSnapshot {
  active: boolean;
  paused: boolean;
  mode: GameMode;
  stage: OpponentStage;
  roundNumber: number;
  roundsToWin: number;
  playerRoundsWon: number;
  enemyRoundsWon: number;
  countdownValue: number; // 3, 2, 1 while counting down; 0 when active
  playerHp: number;
  playerMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  overdrive: number; // 0..100
  enemyOverdrive: number; // 0..100 (live rival Overdrive in PvP, strike charge in SP)
  comboWords: number;
  maxCombo: number;
  wpm: number;
  accuracy: number;
  perfectParries: number;
  prompt: ActivePrompt;
  nextWordPreview: string;
  calloutText: string;
  calloutTone: 'neutral' | 'gold' | 'crimson' | 'parry';
  calloutTimer: number;
  ended: boolean;
  playerWonMatch: boolean;
  lostARound: boolean;
  endlessWave: number;
}

export type CombatEvent =
  | { type: 'keystroke'; combo: number; isParry: boolean; isFinisher: boolean }
  | { type: 'typo' }
  | { type: 'player_strike'; kind: 'light' | 'heavy' | 'finisher'; damage: number; combo: number }
  | { type: 'enemy_telegraph'; urgency: number }
  | { type: 'parry_success'; damage: number; isDoubleChain: boolean }
  | { type: 'overdrive_guarded'; chipDamage: number; localKo: boolean }
  | { type: 'player_hit'; damage: number }
  | { type: 'round_ko'; playerWonRound: boolean; matchOver: boolean; playerWonMatch: boolean }
  | { type: 'countdown_tick'; value: 3 | 2 | 1 | 0 }
  | { type: 'stage_ready'; stage: OpponentStage };

export class TypingCombatEngine {
  private lang: WordLang = 'id';
  private mode: GameMode = 'ladder';
  private preferredTime: TimeOfDay = 'night';
  private stage: OpponentStage = STREET_LADDER[0];
  private endlessWave = 0;

  private active = false;
  private paused = false;
  private ended = false;
  private playerWonMatch = false;
  private roundResetTimer = 0;

  private roundNumber = 1;
  private roundsToWin = 2;
  private playerRoundsWon = 0;
  private enemyRoundsWon = 0;
  private lostARound = false;
  private countdownTimer = 0;
  private lastCountdownInt = 0;

  private readonly playerMaxHp = 100;
  private currentPlayerMaxHp = 100;
  private playerHp = 100;
  private enemyHp = 110;
  private pendingPvpIncomingDmg = 16;
  private overdrive = 0;
  private pvpEnemyOverdrive = 0;

  private comboWords = 0;
  private maxCombo = 0;
  private perfectParries = 0;

  private totalCharsTyped = 0;
  private correctChars = 0;
  private activeTypingSeconds = 0;
  private typingGraceTimer = 0;

  private enemyAttackCooldown = 6.0;
  private enemyStaggerTimer = 0;

  private prompt: ActivePrompt = {
    text: 'pukul',
    typedIndex: 0,
    kind: 'light',
    timeRemaining: 0,
    timeTotal: 0,
    flicker: false,
    doubleParryRemaining: 0,
  };
  private nextWordPreview = 'hantam';
  private lastPickedWord = '';

  private calloutText = '';
  private calloutTone: 'neutral' | 'gold' | 'crimson' | 'parry' = 'neutral';
  private calloutTimer = 0;

  private readonly listeners = new Set<(e: CombatEvent) => void>();

  public onEvent(cb: (e: CombatEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(ev: CombatEvent): void {
    for (const cb of this.listeners) cb(ev);
  }

  public setLanguage(lang: WordLang): void {
    this.lang = lang;
    if (this.active && !this.ended && this.prompt.typedIndex === 0) {
      this.prompt = this.createAttackPrompt(false);
      this.nextWordPreview = this.pickWord('light');
    }
  }

  public setPreferredTime(time: TimeOfDay): void {
    this.preferredTime = time;
  }

  public startMatch(mode: GameMode, stageIndex = 0, customTime?: TimeOfDay): void {
    this.mode = mode;
    if (customTime) this.preferredTime = customTime;
    this.endlessWave = 0;

    if (mode === 'ladder') {
      const base = STREET_LADDER[Math.max(0, Math.min(STREET_LADDER.length - 1, stageIndex))];
      this.stage = customTime ? { ...base, timeOfDay: customTime } : { ...base };
    } else if (mode === 'endless') {
      this.stage = createEndlessStage(0, this.preferredTime);
    } else {
      this.stage = createPracticeStage(this.preferredTime);
    }
    this.currentPlayerMaxHp = this.playerMaxHp;

    this.roundNumber = 1;
    this.roundsToWin = 2;
    this.playerRoundsWon = 0;
    this.enemyRoundsWon = 0;
    this.lostARound = false;
    this.ended = false;
    this.playerWonMatch = false;
    this.paused = false;
    this.active = true;
    this.roundResetTimer = 0;
    this.countdownTimer = 0;
    this.lastCountdownInt = 0;

    this.comboWords = 0;
    this.maxCombo = 0;
    this.perfectParries = 0;
    this.totalCharsTyped = 0;
    this.correctChars = 0;
    this.activeTypingSeconds = 0;
    this.typingGraceTimer = 0;
    this.overdrive = 0;

    this.resetRoundState();
    this.emit({ type: 'stage_ready', stage: this.stage });
  }

  public startPvpMatch(opponentStage: OpponentStage, lang: WordLang, roundsToWin = 2): void {
    this.mode = 'pvp';
    this.lang = lang;
    this.preferredTime = opponentStage.timeOfDay;
    this.stage = { ...opponentStage };
    this.currentPlayerMaxHp = opponentStage.maxHp; // Symmetric PvP HP (120 vs 120)!

    this.roundNumber = 1;
    this.roundsToWin = Math.max(1, Math.min(4, Math.round(roundsToWin)));
    this.playerRoundsWon = 0;
    this.enemyRoundsWon = 0;
    this.lostARound = false;
    this.ended = false;
    this.playerWonMatch = false;
    this.paused = false;
    this.active = true;
    this.roundResetTimer = 0;

    this.comboWords = 0;
    this.maxCombo = 0;
    this.perfectParries = 0;
    this.totalCharsTyped = 0;
    this.correctChars = 0;
    this.activeTypingSeconds = 0;
    this.typingGraceTimer = 0;
    this.overdrive = 0;
    this.pvpEnemyOverdrive = 0;

    this.resetRoundState(true);
    this.emit({ type: 'stage_ready', stage: this.stage });
    this.emit({ type: 'countdown_tick', value: 3 });
  }

  public receivePvpIncomingAttack(
    kind: 'light' | 'heavy' | 'finisher',
    damage: number
  ): { triggeredParry: boolean; localKo: boolean } {
    if (!this.active || this.mode !== 'pvp' || this.ended || this.roundResetTimer > 0 || this.countdownTimer > 0) {
      return { triggeredParry: false, localKo: false };
    }
    // Heavy strikes give a full Parry window (0 dmg + counter).
    // OVERDRIVE FINISHER gives a tense Guard window that cuts damage by 50% (cannot be parried to 0 or countered!).
    if ((kind === 'heavy' || kind === 'finisher') && this.prompt.kind !== 'parry') {
      this.pendingPvpIncomingDmg = damage;
      const isOd = kind === 'finisher';
      const winSec = isOd ? 2.05 : 2.45;
      this.prompt = {
        text: this.pickWord('parry'),
        typedIndex: 0,
        kind: 'parry',
        timeRemaining: winSec,
        timeTotal: winSec,
        flicker: false,
        doubleParryRemaining: 0,
        isOverdriveGuard: isOd,
      };
      this.setCallout(isOd ? 'OVERDRIVE — GUARD (-50%)!' : 'HEAVY INCOMING — PARRY!', 'crimson', 0.95);
      this.emit({ type: 'enemy_telegraph', urgency: 1.0 });
      return { triggeredParry: true, localKo: false };
    }

    // Light attack (or already busy parrying/guarding): direct damage!
    this.playerHp = Math.max(0, this.playerHp - damage);
    this.comboWords = 0;
    this.setCallout(kind === 'finisher' ? `OVERDRIVE HIT! -${damage}` : `HIT -${damage}`, 'crimson', kind === 'finisher' ? 1.15 : 0.7);
    const localKo = this.checkLocalPlayerKo();
    return { triggeredParry: false, localKo };
  }

  public syncPvpEnemyOverdrive(od: number): void {
    if (this.mode !== 'pvp') return;
    this.pvpEnemyOverdrive = Math.max(0, Math.min(100, Math.round(od)));
  }

  public receivePvpParryCounter(damage: number): boolean {
    if (!this.active || this.mode !== 'pvp' || this.ended || this.roundResetTimer > 0) return false;
    this.playerHp = Math.max(0, this.playerHp - damage);
    this.comboWords = 0;
    this.setCallout(`PARRIED! -${damage}`, 'crimson', 0.95);
    return this.checkLocalPlayerKo();
  }

  public syncPvpEnemyHp(hp: number): void {
    if (this.mode !== 'pvp') return;
    this.enemyHp = Math.max(0, Math.min(this.stage.maxHp, hp));
  }

  public receivePvpEnemyRoundLost(): void {
    if (!this.active || this.mode !== 'pvp' || this.ended || this.roundResetTimer > 0) return;
    this.enemyHp = 0;
    this.checkEnemyKO();
  }

  private checkLocalPlayerKo(): boolean {
    if (this.playerHp > 0) return false;
    this.lostARound = true;
    this.enemyRoundsWon += 1;
    const matchOver = this.enemyRoundsWon >= this.roundsToWin;
    this.ended = matchOver;
    this.playerWonMatch = false;
    if (!matchOver) {
      this.roundNumber += 1;
      this.roundResetTimer = 2.8;
    }
    this.setCallout(matchOver ? 'DEFEATED' : 'ROUND LOST', 'crimson', 2.2);
    this.emit({ type: 'round_ko', playerWonRound: false, matchOver, playerWonMatch: false });
    return true;
  }

  public stop(): void {
    this.active = false;
    this.paused = false;
  }

  public setPaused(p: boolean): void {
    if (!this.active || this.ended) return;
    this.paused = p;
  }

  private resetRoundState(withCountdown = false): void {
    this.playerHp = this.currentPlayerMaxHp;
    this.enemyHp = this.stage.maxHp;
    this.enemyAttackCooldown = this.stage.attackIntervalSec * 0.85;
    this.enemyStaggerTimer = 0;
    this.prompt = this.createAttackPrompt(false);
    this.nextWordPreview = this.pickWord('light');
    if (withCountdown) {
      this.countdownTimer = 3.0;
      this.lastCountdownInt = 3;
      this.calloutTimer = 0;
      this.calloutText = '';
    } else {
      this.countdownTimer = 0;
      this.lastCountdownInt = 0;
      this.setCallout(
        this.mode === 'practice'
          ? 'FREE SPAR'
          : this.mode === 'pvp'
            ? `PVP ROUND ${this.roundNumber} — FIGHT!`
            : `ROUND ${this.roundNumber} — FIGHT!`,
        'gold',
        1.4
      );
    }
  }

  private setCallout(text: string, tone: 'neutral' | 'gold' | 'crimson' | 'parry', duration = 1.15): void {
    this.calloutText = text;
    this.calloutTone = tone;
    this.calloutTimer = duration;
  }

  private pickWord(category: 'light' | 'medium' | 'heavy' | 'parry' | 'finisher'): string {
    const list = WORD_BANKS[this.lang][category];
    let picked = list[Math.floor(Math.random() * list.length)];
    for (let i = 0; i < 4 && picked === this.lastPickedWord; i++) {
      picked = list[Math.floor(Math.random() * list.length)];
    }
    this.lastPickedWord = picked;
    return picked;
  }

  private createAttackPrompt(allowFinisher: boolean): ActivePrompt {
    if (allowFinisher && this.overdrive >= 100) {
      return {
        text: this.pickWord('finisher'),
        typedIndex: 0,
        kind: 'finisher',
        timeRemaining: 0,
        timeTotal: 0,
        flicker: false,
        doubleParryRemaining: 0,
      };
    }

    const r = Math.random();
    const isHeavy = r < this.stage.heavyWordRatio;
    const isMedium = !isHeavy && r < this.stage.heavyWordRatio + 0.36;
    const text = isHeavy
      ? this.pickWord('heavy')
      : isMedium
        ? this.pickWord('medium')
        : this.pickWord('light');

    return {
      text,
      typedIndex: 0,
      kind: isHeavy ? 'heavy' : 'light',
      timeRemaining: 0,
      timeTotal: 0,
      flicker: this.stage.flickerWords && Math.random() < 0.55,
      doubleParryRemaining: 0,
    };
  }

  private triggerEnemyParryPrompt(doubleChainRemaining?: number): void {
    const chain =
      doubleChainRemaining !== undefined
        ? doubleChainRemaining
        : Math.random() < this.stage.doubleParryChance
          ? 1
          : 0;

    const windowSec = this.stage.parryWindowSec * (doubleChainRemaining !== undefined ? 0.85 : 1.0);
    this.prompt = {
      text: this.pickWord('parry'),
      typedIndex: 0,
      kind: 'parry',
      timeRemaining: windowSec,
      timeTotal: windowSec,
      flicker: false,
      doubleParryRemaining: chain,
    };
    this.setCallout(doubleChainRemaining !== undefined ? 'DOUBLE PARRY!' : 'INCOMING — PARRY!', 'crimson', 0.9);
    this.emit({ type: 'enemy_telegraph', urgency: 1.0 });
  }

  public handleKeyDown(key: string): boolean {
    if (!this.active || this.paused || this.ended || this.roundResetTimer > 0 || this.countdownTimer > 0) return false;
    if (key.length !== 1) return false;

    const char = key.toLowerCase();
    if (!/^[a-z ]$/.test(char)) return false;

    const expected = this.prompt.text[this.prompt.typedIndex];
    this.totalCharsTyped += 1;
    this.typingGraceTimer = 2.0;

    if (char === expected) {
      this.correctChars += 1;
      this.prompt.typedIndex += 1;
      this.emit({
        type: 'keystroke',
        combo: this.comboWords,
        isParry: this.prompt.kind === 'parry',
        isFinisher: this.prompt.kind === 'finisher',
      });

      // Completed entire word/phrase!
      if (this.prompt.typedIndex >= this.prompt.text.length) {
        this.resolveCompletedPrompt();
      }
      return true;
    } else {
      // Typo -> physical whiff stumble!
      this.comboWords = 0;
      this.overdrive = Math.max(0, this.overdrive - 6);
      // Slight penalty to enemy attack timer so typos carry real street danger
      if (this.prompt.kind === 'parry') {
        this.prompt.timeRemaining = Math.max(0.08, this.prompt.timeRemaining - 0.35);
      } else {
        this.enemyAttackCooldown = Math.max(0.65, this.enemyAttackCooldown - 0.65);
      }
      this.setCallout('WHIFF!', 'crimson', 0.55);
      this.emit({ type: 'typo' });
      return true;
    }
  }

  private resolveCompletedPrompt(): void {
    const completed = this.prompt;
    this.comboWords += 1;
    if (this.comboWords > this.maxCombo) this.maxCombo = this.comboWords;

    const speedBonus = Math.min(1.45, 1 + this.getWpm() / 160);
    const comboBonus = 1 + Math.min(0.65, this.comboWords * 0.045);

    if (completed.kind === 'parry') {
      if (completed.isOverdriveGuard && this.mode === 'pvp') {
        // Guarded PvP Overdrive: reduces incoming Overdrive damage by 50% (chip damage still lands, NO counter!)
        const chipDmg = Math.max(1, Math.round(this.pendingPvpIncomingDmg * 0.5));
        this.playerHp = Math.max(0, this.playerHp - chipDmg);
        this.overdrive = Math.min(100, this.overdrive + 10);
        this.setCallout(`GUARDED! -50% (-${chipDmg})`, 'gold', 1.15);
        const willKo = this.playerHp <= 0;
        this.emit({ type: 'overdrive_guarded', chipDamage: chipDmg, localKo: willKo });
        const localKo = this.checkLocalPlayerKo();
        if (!localKo) {
          this.advanceToNextAttackPrompt();
        }
        return;
      }

      this.perfectParries += 1;
      const counterDmg = Math.round(16 * speedBonus);
      if (this.mode !== 'pvp') {
        this.enemyHp = Math.max(0, this.enemyHp - counterDmg);
      }
      this.overdrive = Math.min(100, this.overdrive + 22);
      this.enemyStaggerTimer = 2.2;
      this.enemyAttackCooldown = this.stage.attackIntervalSec;

      const isDoubleChain = this.mode !== 'pvp' && completed.doubleParryRemaining > 0 && this.enemyHp > 0;
      this.setCallout(isDoubleChain ? 'PARRY! AGAIN!' : 'PERFECT PARRY!', 'parry', 1.0);
      this.emit({ type: 'parry_success', damage: counterDmg, isDoubleChain });

      if (this.mode !== 'pvp' && this.checkEnemyKO()) return;

      if (isDoubleChain) {
        this.triggerEnemyParryPrompt(completed.doubleParryRemaining - 1);
      } else {
        this.advanceToNextAttackPrompt();
      }
      return;
    }

    if (completed.kind === 'finisher') {
      const dmg = Math.round((this.mode === 'pvp' ? 28 : 48) * speedBonus);
      if (this.mode !== 'pvp') {
        this.enemyHp = Math.max(0, this.enemyHp - dmg);
      }
      this.overdrive = 0;
      this.enemyStaggerTimer = 2.8;
      this.enemyAttackCooldown = this.stage.attackIntervalSec;
      this.setCallout(`OVERDRIVE BREAKER! • ${dmg}`, 'gold', 1.35);
      this.emit({ type: 'player_strike', kind: 'finisher', damage: dmg, combo: this.comboWords });
      if (this.mode !== 'pvp' && this.checkEnemyKO()) return;
      this.advanceToNextAttackPrompt();
      return;
    }

    const baseDmg = completed.kind === 'heavy' ? (this.mode === 'pvp' ? 16 : 19) : this.mode === 'pvp' ? 8 : 9;
    const dmg = Math.round(baseDmg * speedBonus * comboBonus);
    if (this.mode !== 'pvp') {
      this.enemyHp = Math.max(0, this.enemyHp - dmg);
    }
    this.overdrive = Math.min(100, this.overdrive + (completed.kind === 'heavy' ? 18 : 10));

    if (completed.kind === 'heavy') {
      this.enemyAttackCooldown += 1.0;
      this.setCallout(`GUARD CRUSH • ${dmg}`, 'gold', 0.75);
    }

    this.emit({ type: 'player_strike', kind: completed.kind, damage: dmg, combo: this.comboWords });

    if (this.mode !== 'pvp' && this.checkEnemyKO()) return;
    this.advanceToNextAttackPrompt();
  }

  private advanceToNextAttackPrompt(): void {
    // Stage 3/4 Feint gimmick occasionally swaps next prompt with a snappy surprise word
    if (this.overdrive >= 100) {
      this.prompt = this.createAttackPrompt(true);
      this.setCallout('OVERDRIVE READY!', 'gold', 1.0);
    } else if (this.stage.feintChance > 0 && Math.random() < this.stage.feintChance) {
      this.prompt = this.createAttackPrompt(false);
      this.setCallout('FEINT SWAP!', 'neutral', 0.65);
    } else {
      const preview = this.nextWordPreview;
      const isHeavy = preview.includes(' ');
      this.prompt = {
        text: preview,
        typedIndex: 0,
        kind: isHeavy ? 'heavy' : 'light',
        timeRemaining: 0,
        timeTotal: 0,
        flicker: this.stage.flickerWords && Math.random() < 0.55,
        doubleParryRemaining: 0,
      };
    }

    const nextIsHeavy = Math.random() < this.stage.heavyWordRatio;
    this.nextWordPreview = this.pickWord(nextIsHeavy ? 'heavy' : Math.random() < 0.45 ? 'medium' : 'light');
  }

  private checkEnemyKO(): boolean {
    if (this.mode === 'practice') {
      if (this.enemyHp <= 200) this.enemyHp = this.stage.maxHp;
      return false;
    }
    if (this.enemyHp > 0) return false;

    if (this.mode === 'endless') {
      this.endlessWave += 1;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 28);
      this.stage = createEndlessStage(this.endlessWave, this.preferredTime);
      this.setCallout(`WAVE ${this.endlessWave} CLEARED!`, 'gold', 2.0);
      this.roundResetTimer = 2.35;
      this.emit({ type: 'round_ko', playerWonRound: true, matchOver: false, playerWonMatch: false });
      return true;
    }

    this.playerRoundsWon += 1;
    const matchOver = this.playerRoundsWon >= this.roundsToWin;
    this.ended = matchOver;
    this.playerWonMatch = matchOver;
    if (!matchOver) {
      this.roundNumber += 1;
      this.roundResetTimer = 2.8;
    }
    this.setCallout(matchOver ? 'KNOCKOUT — YOU WIN!' : 'ROUND KO!', 'gold', 2.2);
    this.emit({ type: 'round_ko', playerWonRound: true, matchOver, playerWonMatch: matchOver });
    return true;
  }

  private resolveEnemyHit(): void {
    const dmg = this.mode === 'pvp' ? this.pendingPvpIncomingDmg : this.stage.enemyDamage;
    this.comboWords = 0;
    if (this.mode !== 'practice') {
      this.playerHp = Math.max(0, this.playerHp - dmg);
    }
    this.enemyAttackCooldown = this.stage.attackIntervalSec;
    this.setCallout(dmg > 0 ? `DIRECT HIT -${dmg}` : 'MISSED PARRY', 'crimson', 0.95);
    this.emit({ type: 'player_hit', damage: dmg });

    if (this.mode !== 'practice' && this.playerHp <= 0) {
      this.lostARound = true;
      if (this.mode === 'endless') {
        this.ended = true;
        this.playerWonMatch = false;
        this.setCallout('KNOCKED OUT', 'crimson', 2.2);
        this.emit({ type: 'round_ko', playerWonRound: false, matchOver: true, playerWonMatch: false });
        return;
      }

      this.enemyRoundsWon += 1;
      const matchOver = this.enemyRoundsWon >= this.roundsToWin;
      this.ended = matchOver;
      this.playerWonMatch = false;
      if (!matchOver) {
        this.roundNumber += 1;
        this.roundResetTimer = 2.8;
      }
      this.setCallout(matchOver ? 'DEFEATED' : 'ROUND LOST', 'crimson', 2.2);
      this.emit({ type: 'round_ko', playerWonRound: false, matchOver, playerWonMatch: false });
      return;
    }

    this.advanceToNextAttackPrompt();
  }

  public getWpm(): number {
    if (this.activeTypingSeconds < 1.2) {
      return Math.round((this.correctChars / 5) * (60 / Math.max(1.2, this.activeTypingSeconds)));
    }
    return Math.round(this.correctChars / 5 / (this.activeTypingSeconds / 60));
  }

  public getAccuracy(): number {
    if (this.totalCharsTyped === 0) return 100;
    return Math.round((this.correctChars / this.totalCharsTyped) * 100);
  }

  public update(dt: number): void {
    if (!this.active || this.paused) return;

    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
    }

    if (this.ended) return;

    if (this.roundResetTimer > 0) {
      this.roundResetTimer -= dt;
      if (this.roundResetTimer <= 0) {
        const useCountdown = this.mode === 'pvp';
        this.resetRoundState(useCountdown);
        this.emit({ type: 'stage_ready', stage: this.stage });
        if (useCountdown) {
          this.emit({ type: 'countdown_tick', value: 3 });
        }
      }
      return;
    }

    if (this.countdownTimer > 0) {
      this.countdownTimer = Math.max(0, this.countdownTimer - dt);
      const curInt = this.countdownTimer > 0 ? Math.min(3, Math.ceil(this.countdownTimer)) : 0;
      if (curInt !== this.lastCountdownInt) {
        this.lastCountdownInt = curInt;
        this.emit({ type: 'countdown_tick', value: curInt as 3 | 2 | 1 | 0 });
        if (curInt === 0) {
          this.setCallout(`PVP ROUND ${this.roundNumber} — FIGHT!`, 'gold', 1.35);
        }
      }
      return;
    }

    if (this.typingGraceTimer > 0) {
      this.typingGraceTimer = Math.max(0, this.typingGraceTimer - dt);
      this.activeTypingSeconds += dt;
    }

    if (this.prompt.kind === 'parry') {
      this.prompt.timeRemaining -= dt;
      if (this.prompt.timeRemaining <= 0) {
        this.resolveEnemyHit();
      }
    } else if (this.mode !== 'pvp') {
      if (this.enemyStaggerTimer > 0) {
        this.enemyStaggerTimer = Math.max(0, this.enemyStaggerTimer - dt);
      } else {
        this.enemyAttackCooldown -= dt;
        if (this.enemyAttackCooldown <= 0) {
          this.triggerEnemyParryPrompt();
        }
      }
    }
  }

  public getSnapshot(): CombatSnapshot {
    return {
      active: this.active,
      paused: this.paused,
      mode: this.mode,
      stage: this.stage,
      roundNumber: this.roundNumber,
      roundsToWin: this.roundsToWin,
      playerRoundsWon: this.playerRoundsWon,
      enemyRoundsWon: this.enemyRoundsWon,
      countdownValue: this.countdownTimer > 0 ? Math.min(3, Math.ceil(this.countdownTimer)) : 0,
      playerHp: this.playerHp,
      playerMaxHp: this.currentPlayerMaxHp,
      enemyHp: this.enemyHp,
      enemyMaxHp: this.stage.maxHp,
      overdrive: this.overdrive,
      enemyOverdrive:
        this.mode === 'pvp'
          ? this.pvpEnemyOverdrive
          : this.prompt.kind === 'parry'
            ? 100
            : Math.round(
                Math.max(
                  0,
                  Math.min(100, (1 - this.enemyAttackCooldown / Math.max(0.5, this.stage.attackIntervalSec)) * 100)
                )
              ),
      comboWords: this.comboWords,
      maxCombo: this.maxCombo,
      wpm: this.getWpm(),
      accuracy: this.getAccuracy(),
      perfectParries: this.perfectParries,
      prompt: { ...this.prompt },
      nextWordPreview: this.nextWordPreview,
      calloutText: this.calloutText,
      calloutTone: this.calloutTone,
      calloutTimer: this.calloutTimer,
      ended: this.ended,
      playerWonMatch: this.playerWonMatch,
      lostARound: this.lostARound,
      endlessWave: this.endlessWave,
    };
  }
}
