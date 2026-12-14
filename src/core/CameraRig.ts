import * as THREE from 'three';
import { CameraStyle } from './persistence';

export type CameraMode = 'menu' | 'fight' | 'ko_replay' | 'photo_mode' | 'locker';
export type CameraActionBeat =
  | 'light'
  | 'heavy'
  | 'parry_warn'
  | 'parry_ok'
  | 'finisher'
  | 'ko_impact'
  | 'player_hit';

/**
 * Dynamic Street Generals / Anime Brawler Camera:
 * Fluid orbiting 3/4 diagonal perspective, action-driven angle swings, Dutch tilt & FOV punch!
 */
export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;

  private mode: CameraMode = 'menu';
  private style: CameraStyle = 'brawler';
  private elapsed = 0;

  private trauma = 0;
  private focusBoost = 0;
  private koOrbitAngle = 0;
  private koElapsed = 0;
  private koLoserX = 0.9;
  private koWinnerX = -0.9;
  private koDir = 1;
  private koIsMatchOver = false;
  private koTier: 'standard' | 'vip' | 'hero' = 'standard';

  // Dynamic action-camera state (non-stiff combat sweeps!)
  private dynamicYaw = -0.28;
  private targetDynamicYaw = -0.28;
  private dynamicPitch = 0.34;
  private targetDynamicPitch = 0.34;
  private dynamicRoll = 0;
  private targetDynamicRoll = 0;
  private dynamicDist = 4.95;
  private targetDynamicDist = 4.95;
  private currentFov = 40;
  private targetFov = 40;
  private beatCooldown = 0;
  private angleParity = 1;

  // Interactive orbit state for 3D Street Locker & KO Photo Mode
  private orbitYaw = 0.42;
  private orbitPitch = 0.14;
  private orbitDistance = 3.0;
  private orbitTarget = new THREE.Vector3(-0.88, 1.02, 0.15);

  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pinchDist = 0;

  private readonly currentPos = new THREE.Vector3(-1.4, 2.75, 5.25);
  private readonly currentLook = new THREE.Vector3(0, 0.92, -0.35);
  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredLook = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 140);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'locker' && this.mode !== 'photo_mode') return;
      if (this.pinchDist > 0) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.pinchDist > 0) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.orbitYaw -= dx * 0.0085;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.006, -0.2, 0.68);
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    // Smooth 2-finger pinch-to-zoom on mobile touchscreens for 3D Studio & Photo Mode!
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.mode !== 'locker' && this.mode !== 'photo_mode') return;
        if (e.touches.length === 2) {
          this.isDragging = false;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          this.pinchDist = Math.hypot(dx, dy);
        }
      },
      { passive: true }
    );
    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.mode !== 'locker' && this.mode !== 'photo_mode') return;
        if (e.touches.length === 2 && this.pinchDist > 0) {
          e.preventDefault();
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const nextDist = Math.hypot(dx, dy);
          const delta = this.pinchDist - nextDist;
          this.pinchDist = nextDist;
          this.orbitDistance = THREE.MathUtils.clamp(this.orbitDistance + delta * 0.01, 1.85, 6.2);
        }
      },
      { passive: false }
    );
    canvas.addEventListener(
      'touchend',
      (e) => {
        if (e.touches.length < 2) this.pinchDist = 0;
      },
      { passive: true }
    );

    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'locker' && this.mode !== 'photo_mode') return;
        e.preventDefault();
        this.orbitDistance = THREE.MathUtils.clamp(this.orbitDistance + e.deltaY * 0.0025, 1.85, 6.2);
      },
      { passive: false }
    );
  }

  public setStyle(style: CameraStyle): void {
    this.style = style;
  }

  public setMode(mode: CameraMode, focusX = 0): void {
    this.mode = mode;
    if (mode === 'fight') {
      this.targetDynamicYaw = -0.28;
      this.targetDynamicPitch = 0.32;
      this.targetDynamicDist = 5.25;
      this.targetDynamicRoll = 0;
      this.targetFov = 40;
    } else if (mode === 'locker') {
      this.orbitTarget.set(-0.78, 1.02, 0.15);
      this.orbitYaw = 0.38;
      this.orbitPitch = 0.1;
      this.orbitDistance = 2.9;
      this.targetFov = 38;
    } else if (mode === 'ko_replay') {
      this.koOrbitAngle = 0.55;
      this.koElapsed = 0;
      this.koLoserX = focusX;
      this.koWinnerX = focusX;
      this.koDir = focusX >= 0 ? 1 : -1;
      this.koIsMatchOver = true;
      this.koTier = 'standard';
      this.orbitTarget.set(focusX, 0.72, 0.1);
      this.targetFov = 31;
      this.targetDynamicRoll = 0.06;
    } else if (mode === 'photo_mode') {
      this.orbitTarget.set(focusX, 0.92, 0.1);
      this.orbitYaw = this.koOrbitAngle;
      this.orbitPitch = 0.16;
      this.orbitDistance = 3.5;
      this.targetFov = 38;
    } else {
      this.targetFov = 40;
    }
  }

  public getMode(): CameraMode {
    return this.mode;
  }

  /**
   * Tiered 3D Fighting-Game KO Cutscene Choreography:
   * - standard: Crisp street-brawler crash-zoom -> 115° pan -> low-angle victory pose
   * - vip:      Regal 155° Imperial Crane Orbit soaring above the golden shockwave -> worm's-eye crown close-up
   * - hero:     Blockbuster 185° Bullet-Time Asphalt Whip-Sweep -> Avengers low-angle hero dolly push-in!
   */
  public startKoCutscene(
    winnerX: number,
    loserX: number,
    playerWon: boolean,
    isMatchOver: boolean,
    tier: 'standard' | 'vip' | 'hero' = 'standard'
  ): void {
    this.mode = 'ko_replay';
    this.koElapsed = 0;
    this.koWinnerX = winnerX;
    this.koLoserX = loserX;
    this.koDir = playerWon ? 1 : -1;
    this.koIsMatchOver = isMatchOver;
    this.koTier = tier;
    this.koOrbitAngle = this.koDir * (tier === 'hero' ? 0.82 : tier === 'vip' ? 0.74 : 0.66);
    this.orbitTarget.set(loserX, 0.84, 0.06);
    this.targetFov = tier === 'hero' ? 20.5 : tier === 'vip' ? 22.5 : 24.0;
    this.targetDynamicRoll = this.koDir * (tier === 'hero' ? 0.185 : tier === 'vip' ? 0.155 : 0.135);
  }

  public addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  public triggerFocusPush(amount = 0.85): void {
    this.focusBoost = Math.min(1.2, Math.max(this.focusBoost, amount));
  }

  /**
   * Triggers dramatic non-stiff anime/Street Generals camera cuts & sweeps on combat beats!
   */
  public triggerActionBeat(beat: CameraActionBeat): void {
    this.beatCooldown = 1.15;
    this.angleParity *= -1;

    switch (beat) {
      case 'light':
        this.targetDynamicYaw = THREE.MathUtils.clamp(this.targetDynamicYaw + this.angleParity * 0.14, -0.58, 0.58);
        this.targetDynamicPitch = 0.3 + Math.random() * 0.08;
        this.targetDynamicDist = 4.65;
        this.targetDynamicRoll = this.angleParity * 0.025;
        this.targetFov = 38.5;
        break;
      case 'heavy':
        // Dramatic low diagonal power-punch swing + Dutch tilt!
        this.targetDynamicYaw = this.angleParity * 0.54;
        this.targetDynamicPitch = 0.2;
        this.targetDynamicDist = 4.1;
        this.targetDynamicRoll = this.angleParity * 0.06;
        this.targetFov = 34.5;
        break;
      case 'parry_warn':
        // Tense over-the-shoulder angle looking toward incoming enemy strike!
        this.targetDynamicYaw = -0.48;
        this.targetDynamicPitch = 0.25;
        this.targetDynamicDist = 4.25;
        this.targetDynamicRoll = -0.04;
        this.targetFov = 36;
        break;
      case 'parry_ok':
        // Snappy counter whip-orbit sweep!
        this.targetDynamicYaw = 0.62;
        this.targetDynamicPitch = 0.18;
        this.targetDynamicDist = 3.85;
        this.targetDynamicRoll = 0.075;
        this.targetFov = 32;
        this.beatCooldown = 1.45;
        break;
      case 'finisher':
        // Cinematic low-angle anime finisher closeup!
        this.targetDynamicYaw = this.angleParity * 0.68;
        this.targetDynamicPitch = 0.14;
        this.targetDynamicDist = 3.65;
        this.targetDynamicRoll = this.angleParity * 0.085;
        this.targetFov = 31;
        this.beatCooldown = 1.7;
        break;
      case 'ko_impact':
        // Dramatic low-angle crash zoom + strong Dutch tilt for Round / Match KO!
        this.targetDynamicYaw = this.angleParity * 0.78;
        this.targetDynamicPitch = 0.1;
        this.targetDynamicDist = 3.15;
        this.targetDynamicRoll = this.angleParity * 0.115;
        this.targetFov = 29;
        this.beatCooldown = 2.4;
        break;
      case 'player_hit':
        this.targetDynamicYaw = -0.35;
        this.targetDynamicPitch = 0.38;
        this.targetDynamicDist = 4.4;
        this.targetDynamicRoll = -0.07;
        this.targetFov = 44;
        break;
    }
  }

  public resize(w: number, h: number): void {
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number, midpointX: number): void {
    this.elapsed += dt;
    this.trauma = Math.max(0, this.trauma - dt * 2.5);
    this.focusBoost = Math.max(0, this.focusBoost - dt * 1.85);

    // Automatic portrait-phone aspect compensation (0 on desktop landscape, up to 1 on narrow vertical phones!)
    const portraitFactor = THREE.MathUtils.clamp((0.92 - this.camera.aspect) / 0.46, 0, 1);
    const kbOpen = portraitFactor > 0.25 && document.documentElement.classList.contains('kb-open');

    // Smoothly return from dramatic action angles back into living 3/4 orbit
    if (this.beatCooldown > 0) {
      this.beatCooldown -= dt;
    } else if (this.mode === 'fight') {
      this.targetDynamicYaw = Math.sin(this.elapsed * 0.42) * (0.46 - portraitFactor * 0.22);
      this.targetDynamicPitch = 0.3 + Math.cos(this.elapsed * 0.35) * 0.05;
      this.targetDynamicDist = 5.25;
      this.targetDynamicRoll = 0;
      this.targetFov = 40 + portraitFactor * 5;
    }

    const dynLerp = 1 - Math.exp(-5.8 * dt);
    this.dynamicYaw = THREE.MathUtils.lerp(this.dynamicYaw, this.targetDynamicYaw, dynLerp);
    this.dynamicPitch = THREE.MathUtils.lerp(this.dynamicPitch, this.targetDynamicPitch, dynLerp);
    this.dynamicDist = THREE.MathUtils.lerp(this.dynamicDist, this.targetDynamicDist, dynLerp);
    this.dynamicRoll = THREE.MathUtils.lerp(
      this.dynamicRoll,
      this.targetDynamicRoll,
      1 - Math.exp(-(this.mode === 'ko_replay' ? 9.5 : 7.0) * dt)
    );
    const effTargetFov =
      this.mode === 'menu'
        ? 40 + portraitFactor * 4
        : this.mode === 'locker'
          ? 38 + portraitFactor * 4
          : this.targetFov;
    this.currentFov = THREE.MathUtils.lerp(
      this.currentFov,
      effTargetFov,
      1 - Math.exp(-(this.mode === 'ko_replay' ? 9.0 : 7.5) * dt)
    );
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.mode === 'menu') {
      // Sweeping Street Generals cinematic menu arc showing fighters, long shadows & gang crowd
      const arcYaw = Math.sin(this.elapsed * 0.28) * (0.58 - portraitFactor * 0.28);
      if (this.style === 'brawler') {
        const dist = 5.75 + portraitFactor * 2.05;
        this.desiredPos.set(
          Math.sin(arcYaw) * dist,
          2.65 + portraitFactor * 0.2 + Math.sin(this.elapsed * 0.42) * 0.14,
          Math.cos(arcYaw) * dist
        );
        // On portrait phones, tilt look-at down so BOTH fighters stand clearly in the open window above the bottom menu card!
        this.desiredLook.set(0, 0.92 - portraitFactor * 0.56, -0.45);
      } else {
        this.desiredPos.set(Math.sin(this.elapsed * 0.32) * 0.75, 1.52 + portraitFactor * 0.35, 5.15 + portraitFactor * 2.35);
        this.desiredLook.set(0, 1.12 - portraitFactor * 0.52, -0.2);
      }
    } else if (this.mode === 'fight') {
      const handheldX = Math.sin(this.elapsed * 1.9) * 0.03 + Math.cos(this.elapsed * 3.1) * 0.014;
      const handheldY = Math.cos(this.elapsed * 1.5) * 0.022;
      const kbLookShift = kbOpen ? 0.76 : 0.22;

      if (this.style === 'brawler') {
        // Dynamic orbiting 3/4 diagonal street brawler camera (auto-pulls back on portrait phones so BOTH fighters stay fully visible!)
        const dist = Math.max(3.3, this.dynamicDist - this.focusBoost * 0.55) + portraitFactor * 2.35;
        const horiz = Math.cos(this.dynamicPitch) * dist;
        this.desiredPos.set(
          midpointX * 0.55 + Math.sin(this.dynamicYaw) * horiz + handheldX,
          0.95 + Math.sin(this.dynamicPitch) * dist + handheldY,
          Math.cos(this.dynamicYaw) * horiz
        );
        this.desiredLook.set(midpointX * 0.42, 0.96 - portraitFactor * kbLookShift, -0.15);
      } else {
        const pushZ = this.focusBoost * 0.85;
        this.desiredPos.set(
          midpointX * 0.45 + handheldX + this.dynamicYaw * 0.9,
          1.45 + handheldY + portraitFactor * 0.25,
          4.65 - pushZ + portraitFactor * 2.55
        );
        this.desiredLook.set(midpointX * 0.35, 1.12 - portraitFactor * kbLookShift, 0.0);
      }
    } else if (this.mode === 'ko_replay') {
      // C2-continuous parametric cinema curves — ZERO jumps, ZERO velocity kinks across all phases!
      this.koElapsed += dt;
      const t = this.koElapsed;
      const s5 = (x: number) => {
        const c = THREE.MathUtils.clamp(x, 0, 1);
        return c * c * c * (c * (c * 6 - 15) + 10);
      };

      // Smoothly blend between impact close-up (0..0.48s), sweeping orbit (0.48..1.65s), and heroic victory showcase (1.65s+)
      const impactSettle = s5(t / 0.52);
      const panU = s5((t - 0.36) / 1.24);
      const arcBell = Math.sin(panU * Math.PI);
      const showcaseU = s5((t - 1.52) / 1.15);
      const driftTime = Math.max(0, t - 1.35);
      const smoothDrift = (driftTime * driftTime) / (driftTime + 0.55); // C1-smooth start from 0 velocity!

      if (this.koTier === 'hero') {
        // SUPERHERO CINEMA: Tight Dutch-tilt snap -> 185° hyper-low asphalt whip-orbit -> Avengers low-angle dolly push-in!
        const baseYaw = THREE.MathUtils.lerp(this.koDir * 0.82, -this.koDir * 0.52, panU);
        const whipArc = -this.koDir * 1.18 * arcBell;
        const yaw = baseYaw + whipArc - this.koDir * smoothDrift * 0.28;
        this.koOrbitAngle = yaw;

        const r =
          THREE.MathUtils.lerp(2.05, 2.52, impactSettle) +
          arcBell * 0.88 -
          showcaseU * 0.42;
        const camY =
          THREE.MathUtils.lerp(0.84, 0.9, impactSettle) -
          arcBell * 0.14 -
          showcaseU * 0.1 +
          Math.sin(t * 1.1) * 0.04 * showcaseU;
        const lookX = THREE.MathUtils.lerp(this.koLoserX, this.koWinnerX, panU);
        const lookY = THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(0.94, 0.56, impactSettle),
          1.24,
          panU
        );

        this.targetFov =
          THREE.MathUtils.lerp(21.5, 26.5, impactSettle) +
          arcBell * 8.0 +
          THREE.MathUtils.lerp(0, 1.5, showcaseU);
        this.targetDynamicRoll =
          THREE.MathUtils.lerp(this.koDir * 0.165, -this.koDir * 0.035, panU) * (1 - showcaseU * 0.65);

        this.orbitTarget.set(lookX, lookY, 0.06);
        const effR = r * (1 + portraitFactor * 0.52);
        this.desiredPos.set(
          lookX + Math.sin(yaw) * effR,
          Math.max(0.58, camY),
          this.orbitTarget.z + Math.cos(yaw) * effR
        );
        this.desiredLook.copy(this.orbitTarget);
      } else if (this.koTier === 'vip') {
        // VIP MYTHIC CINEMA: Dramatic close-up -> 155° Imperial High-Crane Arch -> Regal worm's-eye crown close-up!
        const baseYaw = THREE.MathUtils.lerp(this.koDir * 0.74, -this.koDir * 0.5, panU);
        const craneYaw = -this.koDir * 0.78 * arcBell;
        const yaw = baseYaw + craneYaw - this.koDir * smoothDrift * 0.26;
        this.koOrbitAngle = yaw;

        const r =
          THREE.MathUtils.lerp(2.18, 2.6, impactSettle) +
          arcBell * 0.92 -
          showcaseU * 0.28;
        const camY =
          THREE.MathUtils.lerp(0.88, 1.05, impactSettle) +
          arcBell * 1.18 -
          showcaseU * 0.18 +
          Math.sin(t * 0.95) * 0.05 * showcaseU;
        const lookX = THREE.MathUtils.lerp(this.koLoserX, this.koWinnerX, panU);
        const lookY = THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(0.92, 0.56, impactSettle),
          1.22,
          panU
        );

        this.targetFov =
          THREE.MathUtils.lerp(23.0, 27.5, impactSettle) +
          arcBell * 6.5 +
          THREE.MathUtils.lerp(0, 2.0, showcaseU);
        this.targetDynamicRoll =
          THREE.MathUtils.lerp(this.koDir * 0.145, 0, panU);

        this.orbitTarget.set(lookX, lookY, 0.08);
        const effR = r * (1 + portraitFactor * 0.52);
        this.desiredPos.set(
          lookX + Math.sin(yaw) * effR,
          Math.max(0.68, camY),
          this.orbitTarget.z + Math.cos(yaw) * effR
        );
        this.desiredLook.copy(this.orbitTarget);
      } else {
        // STANDARD STREET CINEMA: Smooth crash-zoom -> 115° sweeping street arc -> heroic low-angle victory hold!
        const yaw =
          THREE.MathUtils.lerp(this.koDir * 0.68, -this.koDir * 0.52, panU) -
          this.koDir * smoothDrift * (this.koIsMatchOver ? 0.24 : 0.16);
        this.koOrbitAngle = yaw;

        const r =
          THREE.MathUtils.lerp(2.28, 2.68, impactSettle) +
          arcBell * 0.72;
        const camY =
          THREE.MathUtils.lerp(0.9, 1.06, impactSettle) +
          arcBell * 0.52 +
          Math.sin(t * 0.9) * 0.05 * showcaseU;
        const lookX = THREE.MathUtils.lerp(this.koLoserX, this.koWinnerX, panU);
        const lookY = THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(0.92, 0.56, impactSettle),
          1.16,
          panU
        );

        this.targetFov =
          THREE.MathUtils.lerp(24.5, 29.0, impactSettle) +
          arcBell * 3.8 +
          THREE.MathUtils.lerp(0, 3.2, showcaseU);
        this.targetDynamicRoll =
          THREE.MathUtils.lerp(this.koDir * 0.13, 0, panU);

        this.orbitTarget.set(lookX, lookY, 0.08);
        const effR = r * (1 + portraitFactor * 0.52);
        this.desiredPos.set(
          lookX + Math.sin(yaw) * effR,
          Math.max(0.75, camY),
          this.orbitTarget.z + Math.cos(yaw) * effR
        );
        this.desiredLook.copy(this.orbitTarget);
      }
    } else {
      // Interactive 3D Locker & Photo Mode (on portrait phones, auto-frames the FULL character in the open top half above the bottom sheet!)
      const isLocker = this.mode === 'locker';
      const effDist = this.orbitDistance + (isLocker ? portraitFactor * 1.95 : portraitFactor * 1.35);
      const lookY = this.orbitTarget.y - (isLocker ? portraitFactor * 0.68 : 0);
      const horiz = Math.cos(this.orbitPitch) * effDist;
      this.desiredPos.set(
        this.orbitTarget.x + Math.sin(this.orbitYaw) * horiz,
        Math.max(0.55, lookY + (isLocker ? portraitFactor * 0.52 : 0) + Math.sin(this.orbitPitch) * effDist),
        this.orbitTarget.z + Math.cos(this.orbitYaw) * horiz
      );
      this.desiredLook.set(this.orbitTarget.x, lookY, this.orbitTarget.z);
    }

    const smooth =
      this.mode === 'locker' || this.mode === 'photo_mode'
        ? 12.5
        : this.mode === 'ko_replay'
          ? 7.8
          : 8.5;
    const dampAlpha = 1 - Math.exp(-smooth * dt);
    this.currentPos.lerp(this.desiredPos, dampAlpha);
    this.currentLook.lerp(this.desiredLook, dampAlpha);

    const shake = this.trauma * this.trauma;
    let sx: number;
    let sy: number;
    let sr: number;
    if (this.mode === 'ko_replay') {
      // Silky cinema harmonic impact rumble instead of high-frequency random jitter!
      const e = this.elapsed;
      sx = (Math.sin(e * 33) * 0.65 + Math.sin(e * 51) * 0.35) * 0.14 * shake;
      sy = (Math.cos(e * 29) * 0.65 + Math.sin(e * 47) * 0.35) * 0.11 * shake;
      sr = Math.sin(e * 37) * 0.026 * shake;
    } else {
      sx = (Math.random() - 0.5) * 0.26 * shake;
      sy = (Math.random() - 0.5) * 0.2 * shake;
      sr = (Math.random() - 0.5) * 0.05 * shake;
    }

    this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
    this.camera.lookAt(this.currentLook);
    this.camera.rotation.z += this.dynamicRoll + sr;
  }
}
