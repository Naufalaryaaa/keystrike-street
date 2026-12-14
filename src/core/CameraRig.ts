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

  private readonly currentPos = new THREE.Vector3(-1.4, 2.75, 5.25);
  private readonly currentLook = new THREE.Vector3(0, 0.92, -0.35);
  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredLook = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 140);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);

    canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'locker' && this.mode !== 'photo_mode') return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.orbitYaw -= dx * 0.008;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.006, -0.2, 0.68);
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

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
   * 3-phase fighting-game KO Cutscene:
   * 1) Tight Dutch-tilt crash-zoom on the knocked-out loser on impact
   * 2) Sweeping ~105° street orbit panning from fallen rival over to the victor
   * 3) Heroic low-angle close-up framing the winner's victory pose
   */
  public startKoCutscene(
    winnerX: number,
    loserX: number,
    playerWon: boolean,
    isMatchOver: boolean
  ): void {
    this.mode = 'ko_replay';
    this.koElapsed = 0;
    this.koWinnerX = winnerX;
    this.koLoserX = loserX;
    this.koDir = playerWon ? 1 : -1;
    this.koIsMatchOver = isMatchOver;
    this.koOrbitAngle = this.koDir * 0.62;
    this.orbitTarget.set(loserX, 0.78, 0.08);
    this.targetFov = 26;
    this.targetDynamicRoll = this.koDir * 0.135;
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

    // Smoothly return from dramatic action angles back into living 3/4 orbit
    if (this.beatCooldown > 0) {
      this.beatCooldown -= dt;
    } else if (this.mode === 'fight') {
      this.targetDynamicYaw = Math.sin(this.elapsed * 0.42) * 0.46;
      this.targetDynamicPitch = 0.3 + Math.cos(this.elapsed * 0.35) * 0.05;
      this.targetDynamicDist = 5.25;
      this.targetDynamicRoll = 0;
      this.targetFov = 40;
    }

    const dynLerp = Math.min(1, dt * 5.2);
    this.dynamicYaw = THREE.MathUtils.lerp(this.dynamicYaw, this.targetDynamicYaw, dynLerp);
    this.dynamicPitch = THREE.MathUtils.lerp(this.dynamicPitch, this.targetDynamicPitch, dynLerp);
    this.dynamicDist = THREE.MathUtils.lerp(this.dynamicDist, this.targetDynamicDist, dynLerp);
    this.dynamicRoll = THREE.MathUtils.lerp(this.dynamicRoll, this.targetDynamicRoll, Math.min(1, dt * 6.5));
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, Math.min(1, dt * 7.0));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.mode === 'menu') {
      // Sweeping Street Generals cinematic menu arc showing fighters, long shadows & gang crowd
      const arcYaw = Math.sin(this.elapsed * 0.28) * 0.58;
      if (this.style === 'brawler') {
        const dist = 5.75;
        this.desiredPos.set(
          Math.sin(arcYaw) * dist,
          2.65 + Math.sin(this.elapsed * 0.42) * 0.14,
          Math.cos(arcYaw) * dist
        );
        this.desiredLook.set(0, 0.92, -0.45);
      } else {
        this.desiredPos.set(Math.sin(this.elapsed * 0.32) * 0.75, 1.52, 5.15);
        this.desiredLook.set(0, 1.12, -0.2);
      }
    } else if (this.mode === 'fight') {
      const handheldX = Math.sin(this.elapsed * 1.9) * 0.03 + Math.cos(this.elapsed * 3.1) * 0.014;
      const handheldY = Math.cos(this.elapsed * 1.5) * 0.022;

      if (this.style === 'brawler') {
        // Dynamic orbiting 3/4 diagonal street brawler camera!
        const dist = Math.max(3.3, this.dynamicDist - this.focusBoost * 0.55);
        const horiz = Math.cos(this.dynamicPitch) * dist;
        this.desiredPos.set(
          midpointX * 0.55 + Math.sin(this.dynamicYaw) * horiz + handheldX,
          0.95 + Math.sin(this.dynamicPitch) * dist + handheldY,
          Math.cos(this.dynamicYaw) * horiz
        );
        this.desiredLook.set(midpointX * 0.42, 0.96, -0.15);
      } else {
        const pushZ = this.focusBoost * 0.85;
        this.desiredPos.set(
          midpointX * 0.45 + handheldX + this.dynamicYaw * 0.9,
          1.45 + handheldY,
          4.65 - pushZ
        );
        this.desiredLook.set(midpointX * 0.35, 1.12, 0.0);
      }
    } else if (this.mode === 'ko_replay') {
      this.koElapsed += dt;
      const t = this.koElapsed;

      if (t < 0.52) {
        // Phase 1: Dramatic low-angle crash zoom + Dutch tilt right onto the KO'd fighter!
        const p = Math.min(1, t / 0.52);
        const ease = 1 - Math.pow(1 - p, 3);
        const yaw = this.koDir * THREE.MathUtils.lerp(0.68, 0.42, ease);
        const r = THREE.MathUtils.lerp(2.35, 2.75, ease);
        this.koOrbitAngle = yaw;
        this.targetFov = THREE.MathUtils.lerp(25.5, 28.5, ease);
        this.targetDynamicRoll = this.koDir * THREE.MathUtils.lerp(0.145, 0.095, ease);
        this.orbitTarget.set(this.koLoserX, THREE.MathUtils.lerp(0.92, 0.54, ease), 0.05);
        this.desiredPos.set(
          this.orbitTarget.x + Math.sin(yaw) * r,
          THREE.MathUtils.lerp(0.88, 1.08, ease),
          this.orbitTarget.z + Math.cos(yaw) * r
        );
        this.desiredLook.copy(this.orbitTarget);
      } else if (t < 1.52) {
        // Phase 2: Sweeping ~105° anime camera pan from fallen loser across to the standing winner!
        const p = Math.min(1, (t - 0.52) / 1.0);
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const startYaw = this.koDir * 0.42;
        const endYaw = -this.koDir * 0.52;
        const yaw = THREE.MathUtils.lerp(startYaw, endYaw, ease);
        this.koOrbitAngle = yaw;
        const r = THREE.MathUtils.lerp(3.15, 2.72, ease) + Math.sin(p * Math.PI) * 0.58;
        const camY = THREE.MathUtils.lerp(1.15, 1.12, ease) + Math.sin(p * Math.PI) * 0.48;
        const lookX = THREE.MathUtils.lerp(this.koLoserX, this.koWinnerX, ease);
        const lookY = THREE.MathUtils.lerp(0.54, 1.18, ease);
        this.targetFov = THREE.MathUtils.lerp(28.5, 32.5, ease);
        this.targetDynamicRoll = THREE.MathUtils.lerp(this.koDir * 0.095, -this.koDir * 0.03, ease);
        this.orbitTarget.set(lookX, lookY, 0.08);
        this.desiredPos.set(
          lookX + Math.sin(yaw) * r,
          camY,
          this.orbitTarget.z + Math.cos(yaw) * r
        );
        this.desiredLook.copy(this.orbitTarget);
      } else {
        // Phase 3: Heroic low-angle victory pose showcase orbiting gently around the winner!
        const post = t - 1.52;
        const driftSpeed = this.koIsMatchOver ? 0.32 : 0.24;
        this.koOrbitAngle += dt * (-this.koDir * driftSpeed);
        const r = this.koIsMatchOver ? 2.82 + Math.sin(post * 0.8) * 0.14 : 2.68;
        const camY = 1.12 + Math.sin(post * 0.9) * 0.12;
        this.targetFov = 33;
        this.targetDynamicRoll = THREE.MathUtils.lerp(this.targetDynamicRoll, 0, Math.min(1, dt * 4));
        this.orbitTarget.set(this.koWinnerX, 1.16, 0.08);
        this.desiredPos.set(
          this.orbitTarget.x + Math.sin(this.koOrbitAngle) * r,
          camY,
          this.orbitTarget.z + Math.cos(this.koOrbitAngle) * r
        );
        this.desiredLook.copy(this.orbitTarget);
      }
    } else {
      const horiz = Math.cos(this.orbitPitch) * this.orbitDistance;
      this.desiredPos.set(
        this.orbitTarget.x + Math.sin(this.orbitYaw) * horiz,
        Math.max(0.45, this.orbitTarget.y + Math.sin(this.orbitPitch) * this.orbitDistance),
        this.orbitTarget.z + Math.cos(this.orbitYaw) * horiz
      );
      this.desiredLook.copy(this.orbitTarget);
    }

    const smooth = this.mode === 'locker' || this.mode === 'photo_mode' ? 12 : 8.2;
    this.currentPos.lerp(this.desiredPos, Math.min(1, dt * smooth));
    this.currentLook.lerp(this.desiredLook, Math.min(1, dt * smooth));

    const shake = this.trauma * this.trauma;
    const sx = (Math.random() - 0.5) * 0.28 * shake;
    const sy = (Math.random() - 0.5) * 0.22 * shake;
    const sr = (Math.random() - 0.5) * 0.055 * shake;

    this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
    this.camera.lookAt(this.currentLook);
    this.camera.rotation.z += this.dynamicRoll + sr;
  }
}
