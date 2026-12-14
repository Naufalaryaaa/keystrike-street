import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ArenaId, TimeOfDay, WeatherMode } from '../data/stages';
import {
  createAsphaltTexture,
  createSidewalkTexture,
} from './textures';
import { createToonMaterial } from './toon';
import { StreetCrowd } from './StreetCrowd';
import { StreetLife } from './StreetLife';
import { StreetRukoEnv, type RukoShutterHandle } from './StreetRukoEnv';
import { PasarMalamEnv } from './PasarMalamEnv';

function bakeBox(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  return g;
}

export type KoCinematicTier = 'standard' | 'vip' | 'hero';

export class StreetStage {
  public readonly group = new THREE.Group();

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
  };

  private readonly roadMat: THREE.MeshToonMaterial;
  private readonly warmGlowMat: THREE.MeshBasicMaterial;
  private puddleMat!: THREE.MeshBasicMaterial;
  private readonly nightOnlyMeshes: THREE.Object3D[] = [];
  private readonly wetOnlyMeshes: THREE.Object3D[] = [];
  private readonly shopSignMats: THREE.MeshBasicMaterial[] = [];

  private readonly shutters: RukoShutterHandle[] = [];

  private readonly rippleRings: { mesh: THREE.Mesh; age: number; maxAge: number; active: boolean }[] = [];
  private rippleCursor = 0;

  private readonly crowd: StreetCrowd;
  private readonly life: StreetLife;
  private readonly rukoEnv: StreetRukoEnv;
  private readonly gangGroup = new THREE.Group();
  private readonly pasarMalam: PasarMalamEnv;

  private currentArena: ArenaId = 'gang-ruko';
  private currentTimeOfDay: TimeOfDay = 'day';
  private currentWeather: WeatherMode = 'clear';
  private elapsed = 0;

  // Base atmosphere values (so storm lightning flashes blend cleanly and restore accurately)
  private baseKeyIntensity = 2.6;
  private baseHemiIntensity = 1.05;
  private readonly baseTopColor = new THREE.Color(0x5688bf);
  private readonly baseHorizonColor = new THREE.Color(0xe8dfd0);
  private readonly lightningColor = new THREE.Color(0xe6f2ff);
  private lightningTimer = 5.5;
  private lightningFlash = 0;
  public onLightningFlash?: () => void;

  // Dramatic 3D KO Cutscene Lighting + Volumetric Skybeam Rig
  private readonly koGroup = new THREE.Group();
  private readonly koPointLight: THREE.PointLight;
  private readonly koBeamCone: THREE.Mesh;
  private readonly koBeamMat: THREE.MeshBasicMaterial;
  private readonly koCorePillar: THREE.Mesh;
  private readonly koCoreMat: THREE.MeshBasicMaterial;
  private readonly koGroundRing: THREE.Mesh;
  private readonly koGroundRingMat: THREE.MeshBasicMaterial;
  private readonly koGroundOuter: THREE.Mesh;
  private readonly koGroundOuterMat: THREE.MeshBasicMaterial;
  private koSpotActive = false;
  private koSpotElapsed = 0;
  private koSpotDuration = 2.6;
  private koSpotTier: KoCinematicTier = 'standard';
  private koSpotWinnerX = 0;
  private koSpotLoserX = 0;
  private readonly koTintColor = new THREE.Color(0x0b0e18);
  private readonly koTempColor = new THREE.Color();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.renderer = renderer;

    // 1. Ultra-cheap 2-color cel gradient sky dome (1 draw call)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x5688bf) },
      uHorizonColor: { value: new THREE.Color(0xe8dfd0) },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 16, 10),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: `
          varying float vY;
          void main() {
            vY = normalize(position).y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          varying float vY;
          void main() {
            float t = smoothstep(-0.05, 0.55, vY);
            gl_FragColor = vec4(mix(uHorizonColor, uTopColor, t), 1.0);
          }
        `,
      })
    );
    this.group.add(skyDome);

    // 2. Crisp hard-shadow Directional sun/moon key light (long Street Generals shadows!)
    this.keyLight = new THREE.DirectionalLight(0xffe8c2, 2.6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(512, 512);
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -2.5;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 28;
    this.keyLight.shadow.bias = -0.0012;
    this.keyLight.shadow.normalBias = 0.03;
    this.keyLight.target.position.set(0, 0.8, 0);
    this.group.add(this.keyLight, this.keyLight.target);

    // 3. Clean hemisphere ambient fill
    this.hemiLight = new THREE.HemisphereLight(0xdbe8f8, 0x5a4e40, 1.05);
    this.group.add(this.hemiLight);

    this.warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xe6dcc8 });
    this.roadMat = createToonMaterial({
      map: createAsphaltTexture(),
      color: 0xffffff,
    });

    this.group.add(this.gangGroup);
    this.buildRoadAndCurbs();
    this.buildLampCones();
    this.rukoEnv = new StreetRukoEnv(this.warmGlowMat);
    this.gangGroup.add(this.rukoEnv.group);
    this.shutters.push(...this.rukoEnv.shutters);
    this.shopSignMats.push(...this.rukoEnv.signMats);
    this.buildRippleRings();
    this.crowd = new StreetCrowd();
    this.group.add(this.crowd.group);
    this.life = new StreetLife();
    this.gangGroup.add(this.life.group);
    this.pasarMalam = new PasarMalamEnv();
    this.pasarMalam.group.visible = false;
    this.group.add(this.pasarMalam.group);

    // 4. Dramatic 3D KO Cutscene Spotlight + Sky-Beam + Ground Halo (hidden outside KO!)
    this.koPointLight = new THREE.PointLight(0xffd447, 0, 12, 1.5);
    this.koPointLight.position.set(0, 3.2, 0.8);
    this.koGroup.add(this.koPointLight);

    this.koBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffd447,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.koBeamCone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 9.5, 20, 1, true), this.koBeamMat);
    this.koBeamCone.position.set(0, 4.75, 0);
    this.koGroup.add(this.koBeamCone);

    this.koCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.koCorePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.72, 10.5, 16, 1, true), this.koCoreMat);
    this.koCorePillar.position.set(0, 5.2, 0);
    this.koGroup.add(this.koCorePillar);

    this.koGroundRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd447,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.koGroundRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.96, 28), this.koGroundRingMat);
    this.koGroundRing.rotation.x = -Math.PI / 2;
    this.koGroundRing.position.set(0, 0.035, 0);
    this.koGroup.add(this.koGroundRing);

    this.koGroundOuterMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.koGroundOuter = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.32, 6), this.koGroundOuterMat);
    this.koGroundOuter.rotation.x = -Math.PI / 2;
    this.koGroundOuter.position.set(0, 0.04, 0);
    this.koGroup.add(this.koGroundOuter);

    this.koGroup.visible = false;
    this.group.add(this.koGroup);

    this.scene.add(this.group);
    this.setTimeOfDay('day');
  }

  public setShadowSettings(enabled: boolean, size: number): void {
    this.keyLight.castShadow = enabled;
    if (!enabled) return;
    if (this.keyLight.shadow.mapSize.x !== size) {
      this.keyLight.shadow.mapSize.set(size, size);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }
  }

  private buildLampCones(): void {
    // Night streetlamp volumetric cones aligned to PLN streetlamp cobra hoods
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffc66e,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    for (const lampX of [-6.35, 6.35]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.9, 12, 1, true), coneMat);
      cone.position.set(lampX, 3.55, -1.16);
      this.nightOnlyMeshes.push(cone);
      this.gangGroup.add(cone);
    }
  }

  private buildRoadAndCurbs(): void {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(66, 26), this.roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 2.0);
    road.receiveShadow = true;
    this.gangGroup.add(road);

    // Street lane dashes & crosswalk stripes on both ends (1 merged draw call)
    const markingGeos: THREE.BufferGeometry[] = [];
    for (let x = -22; x <= 22; x += 4.6) {
      markingGeos.push(bakeBox(2.2, 0.008, 0.16, x, 0.005, 1.95));
    }
    for (let z = -1.8; z <= 5.4; z += 0.9) {
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, -17.5, 0.006, z));
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, -8.2, 0.006, z));
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, 13.5, 0.006, z));
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, 17.5, 0.006, z));
    }
    const markingsMesh = new THREE.Mesh(
      mergeGeometries(markingGeos, false)!,
      createToonMaterial({ color: 0xe8e1d2 })
    );
    markingsMesh.receiveShadow = true;
    this.gangGroup.add(markingsMesh);

    // Inked concrete sidewalks enclosing ALL 4 sides seamlessly into the T-junction blocks
    const sidewalkMat = createToonMaterial({ map: createSidewalkTexture(), color: 0xffffff });
    const swGeo = mergeGeometries(
      [
        bakeBox(64, 0.2, 5.2, 0, 0.1, -4.95),
        bakeBox(64, 0.2, 5.8, 0, 0.1, 9.45),
        bakeBox(6.4, 0.2, 26, -24.8, 0.1, 2.0),
        bakeBox(6.4, 0.2, 26, 24.8, 0.1, 2.0),
      ],
      false
    )!;
    const sidewalks = new THREE.Mesh(swGeo, sidewalkMat);
    sidewalks.receiveShadow = true;
    this.gangGroup.add(sidewalks);

    // Indonesian black-and-white curb blocks along BOTH sides of the street (2 draw calls!)
    const whiteCurbGeos: THREE.BufferGeometry[] = [];
    const blackCurbGeos: THREE.BufferGeometry[] = [];
    for (let i = -24; i <= 24; i++) {
      const gBack = bakeBox(0.95, 0.21, 0.26, i * 1.0, 0.105, -2.35);
      const gFront = bakeBox(0.95, 0.21, 0.26, i * 1.0, 0.105, 6.55);
      if (Math.abs(i) % 2 === 0) whiteCurbGeos.push(gBack, gFront);
      else blackCurbGeos.push(gBack, gFront);
    }
    const whiteCurbs = new THREE.Mesh(
      mergeGeometries(whiteCurbGeos, false)!,
      createToonMaterial({ color: 0xe2ddd2 })
    );
    whiteCurbs.receiveShadow = true;
    const blackCurbs = new THREE.Mesh(
      mergeGeometries(blackCurbGeos, false)!,
      createToonMaterial({ color: 0x202228 })
    );
    blackCurbs.receiveShadow = true;
    this.gangGroup.add(whiteCurbs, blackCurbs);

    // Rain puddle decals (shown in ANY time of day when weather is Rain or Storm!)
    this.puddleMat = new THREE.MeshBasicMaterial({
      color: 0x26354a,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    for (const [px, pz, sx, sz] of [
      [-1.7, 0.4, 2.2, 1.15],
      [1.4, -0.35, 2.5, 1.2],
      [-4.6, 1.3, 1.9, 0.9],
      [4.2, 0.95, 2.1, 1.0],
      [-0.3, 1.9, 2.0, 0.95],
      [2.8, 1.75, 1.8, 0.88],
    ]) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.65, 14), this.puddleMat);
      p.rotation.x = -Math.PI / 2;
      p.scale.set(sx, sz, 1);
      p.position.set(px, 0.008, pz);
      this.wetOnlyMeshes.push(p);
      this.group.add(p);
    }

    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xffb85c,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const lx of [-6.35, 6.35, 0]) {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(lx === 0 ? 3.2 : 3.6, 16), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx, 0.01, lx === 0 ? -0.4 : -1.5);
      this.nightOnlyMeshes.push(pool);
      this.gangGroup.add(pool);
    }
  }

    // Build lamp cones separately (signs live directly on bespoke StreetRukoEnv buildings!)

  private buildRippleRings(): void {
    const ringGeo = new THREE.RingGeometry(0.18, 0.25, 16);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xdce8f8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.014, 0);
      mesh.visible = false;
      this.group.add(mesh);
      this.rippleRings.push({ mesh, age: 0, maxAge: 0.6, active: false });
    }
  }

  public exciteCrowd(amount = 1.0): void {
    this.crowd.excite(amount);
  }

  public setCrowdDensity(mode: 'full' | 'medium'): void {
    this.crowd.setDensityMode(mode);
  }

  public setArena(arena: ArenaId): void {
    this.currentArena = arena;
    const isPasar = arena === 'pasar-malam';
    this.gangGroup.visible = !isPasar;
    this.pasarMalam.group.visible = isPasar;
    this.pasarMalam.setTimeOfDay(this.currentTimeOfDay);
  }

  public getArena(): ArenaId {
    return this.currentArena;
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.currentTimeOfDay = mode;
    this.rukoEnv.setTimeOfDay(mode);
    this.life.setTimeOfDay(mode);
    this.pasarMalam.setTimeOfDay(mode);
    this.applyAtmosphere();
  }

  public setWeather(weather: WeatherMode): void {
    this.currentWeather = weather;
    if (weather === 'storm') {
      this.lightningTimer = 2.6 + Math.random() * 3.5;
    } else {
      this.lightningFlash = 0;
    }
    this.applyAtmosphere();
  }

  public getWeather(): WeatherMode {
    return this.currentWeather;
  }

  private applyAtmosphere(): void {
    const mode = this.currentTimeOfDay;
    const w = this.currentWeather;
    const isWet = w !== 'clear';
    const isStorm = w === 'storm';

    let fogColorHex = 0xddd6c9;
    let fogDensity = 0.011;
    let bgHex = 0xd5cfc4;

    if (mode === 'day') {
      this.baseTopColor.setHex(isStorm ? 0x3b485a : isWet ? 0x5c6d80 : 0x5688bf);
      this.baseHorizonColor.setHex(isStorm ? 0x7a8594 : isWet ? 0xb4bec8 : 0xe8dfd0);
      this.keyLight.color.setHex(isStorm ? 0xb9cce2 : isWet ? 0xd8e0ea : 0xffe8c2);
      this.baseKeyIntensity = isStorm ? 1.65 : isWet ? 2.05 : 2.6;
      this.keyLight.position.set(-10.2, 7.6, 5.2);

      this.hemiLight.color.setHex(isStorm ? 0x8ea2ba : isWet ? 0xb9c7d8 : 0xdbe8f8);
      this.hemiLight.groundColor.setHex(isWet ? 0x3c4048 : 0x5a4e40);
      this.baseHemiIntensity = isStorm ? 0.92 : isWet ? 1.0 : 1.05;

      this.roadMat.color.setHex(isStorm ? 0x9ca5b0 : isWet ? 0xb8c0c8 : 0xede1cf);
      fogColorHex = isStorm ? 0x737e8d : isWet ? 0xaab4bf : 0xddd6c9;
      fogDensity = isStorm ? 0.018 : isWet ? 0.014 : 0.011;
      bgHex = isStorm ? 0x677280 : isWet ? 0x9ea8b4 : 0xd5cfc4;
      this.renderer.toneMappingExposure = isStorm ? 0.98 : 1.02;

      this.warmGlowMat.color.setHex(isWet ? 0xead498 : 0x3a4350);
      for (const m of this.shopSignMats) m.color.setHex(isWet ? 0xf2f0ea : 0xe8e5de);
      this.puddleMat.color.setHex(isStorm ? 0x4b5c72 : 0x6f859e);
      this.puddleMat.opacity = isStorm ? 0.56 : 0.44;
    } else if (mode === 'dusk') {
      this.baseTopColor.setHex(isStorm ? 0x1e2133 : isWet ? 0x2c2940 : 0x3a324d);
      this.baseHorizonColor.setHex(isStorm ? 0x5f4e5c : isWet ? 0xa46c5c : 0xe88b54);
      this.keyLight.color.setHex(isStorm ? 0xc09cb8 : isWet ? 0xdf9c76 : 0xffa452);
      this.baseKeyIntensity = isStorm ? 1.55 : isWet ? 2.0 : 2.55;
      this.keyLight.position.set(-11.0, 5.8, 6.2);

      this.hemiLight.color.setHex(isStorm ? 0x7a7496 : isWet ? 0xb88b84 : 0xe8a47c);
      this.hemiLight.groundColor.setHex(0x30292a);
      this.baseHemiIntensity = isStorm ? 0.88 : isWet ? 0.92 : 0.95;

      this.roadMat.color.setHex(isStorm ? 0x867e8a : isWet ? 0xb49f98 : 0xe8d5c4);
      fogColorHex = isStorm ? 0x453b4a : isWet ? 0x62494b : 0x7c5448;
      fogDensity = isStorm ? 0.022 : isWet ? 0.018 : 0.015;
      bgHex = isStorm ? 0x3b3240 : isWet ? 0x574142 : 0x6e4b40;
      this.renderer.toneMappingExposure = 1.05;

      this.warmGlowMat.color.setHex(0xffcf78);
      for (const m of this.shopSignMats) m.color.setHex(0xffffff);
      this.puddleMat.color.setHex(isStorm ? 0x3b384e : 0x5e4954);
      this.puddleMat.opacity = isStorm ? 0.56 : 0.46;
    } else {
      this.baseTopColor.setHex(isStorm ? 0x070b14 : 0x0c1322);
      this.baseHorizonColor.setHex(isStorm ? 0x151e30 : 0x1f2b42);
      this.keyLight.color.setHex(isStorm ? 0x94b8ea : 0xa8c8f5);
      this.baseKeyIntensity = isStorm ? 1.45 : isWet ? 1.65 : 1.8;
      this.keyLight.position.set(5.0, 10.5, 5.5);

      this.hemiLight.color.setHex(isStorm ? 0x415b84 : 0x5272a0);
      this.hemiLight.groundColor.setHex(0x28211a);
      this.baseHemiIntensity = isStorm ? 0.86 : 0.95;

      this.roadMat.color.setHex(isWet ? 0x7e8896 : 0x9aa2ad);
      fogColorHex = isStorm ? 0x0c121e : 0x111928;
      fogDensity = isStorm ? 0.026 : isWet ? 0.022 : 0.018;
      bgHex = isStorm ? 0x090e18 : 0x0e1522;
      this.renderer.toneMappingExposure = 1.08;

      this.warmGlowMat.color.setHex(0xffe094);
      for (const m of this.shopSignMats) m.color.setHex(0xffffff);
      this.puddleMat.color.setHex(0x26354a);
      this.puddleMat.opacity = isStorm ? 0.56 : 0.48;
    }

    this.skyUniforms.uTopColor.value.copy(this.baseTopColor);
    this.skyUniforms.uHorizonColor.value.copy(this.baseHorizonColor);
    this.keyLight.intensity = this.baseKeyIntensity;
    this.hemiLight.intensity = this.baseHemiIntensity;
    this.scene.fog = new THREE.FogExp2(fogColorHex, fogDensity);
    this.scene.background = new THREE.Color(bgHex);

    for (const obj of this.nightOnlyMeshes) obj.visible = mode === 'night';
    for (const obj of this.wetOnlyMeshes) obj.visible = isWet;
  }

  public addPuddleRipple(x: number, z: number, strength = 1.0): void {
    const slot = this.rippleRings[this.rippleCursor];
    this.rippleCursor = (this.rippleCursor + 1) % this.rippleRings.length;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.42 + strength * 0.25;
    slot.mesh.position.set(x, 0.015, z);
    slot.mesh.scale.setScalar(0.5);
    slot.mesh.visible = true;
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(
      this.currentWeather !== 'clear' || this.currentTimeOfDay === 'night' ? 0xcce2ff : 0xf2eadc
    );
  }

  public triggerShutterRattle(worldX: number, strength = 1.0): void {
    this.exciteCrowd(strength);
    for (const s of this.shutters) {
      const dist = Math.abs(s.x - worldX);
      if (dist < 6.5) {
        s.rattleEnergy = Math.max(s.rattleEnergy, strength * (1 - dist / 7.5));
      }
    }
  }

  public getTimeOfDay(): TimeOfDay {
    return this.currentTimeOfDay;
  }

  public triggerKoSpotlight(
    winnerX: number,
    loserX: number,
    tier: KoCinematicTier,
    primaryHex: number,
    secondaryHex: number,
    duration = 2.8
  ): void {
    this.koSpotActive = true;
    this.koSpotElapsed = 0;
    this.koSpotDuration = Math.max(1.8, duration);
    this.koSpotTier = tier;
    this.koSpotWinnerX = winnerX;
    this.koSpotLoserX = loserX;
    this.koPointLight.color.setHex(primaryHex);
    this.koBeamMat.color.setHex(primaryHex);
    this.koCoreMat.color.setHex(secondaryHex);
    this.koGroundRingMat.color.setHex(primaryHex);
    this.koGroundOuterMat.color.setHex(secondaryHex);
    this.koTintColor.setHex(primaryHex).multiplyScalar(tier === 'hero' ? 0.24 : tier === 'vip' ? 0.2 : 0.12);
    this.koGroup.position.set(loserX, 0, 0);
    this.koGroup.visible = true;
  }

  public clearKoSpotlight(): void {
    this.koSpotActive = false;
    this.koSpotElapsed = 0;
    this.koPointLight.intensity = 0;
    this.koBeamMat.opacity = 0;
    this.koCoreMat.opacity = 0;
    this.koGroundRingMat.opacity = 0;
    this.koGroundOuterMat.opacity = 0;
    this.koGroup.visible = false;
    this.keyLight.intensity = this.baseKeyIntensity;
    this.hemiLight.intensity = this.baseHemiIntensity;
    this.skyUniforms.uTopColor.value.copy(this.baseTopColor);
    this.skyUniforms.uHorizonColor.value.copy(this.baseHorizonColor);
  }

  public update(dt: number, focusX = 0, realDt = dt): void {
    this.elapsed += dt;
    this.crowd.update(dt, focusX);
    if (this.currentArena === 'pasar-malam') {
      this.pasarMalam.update(dt);
    } else {
      this.rukoEnv.update(dt);
      this.life.update(dt);
    }

    // Periodic dramatic lightning flash in Storm weather (works in Day, Dusk & Night!)
    if (this.currentWeather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5.0 + Math.random() * 6.5;
        this.lightningFlash = 1.0;
        this.onLightningFlash?.();
      }
    }
    if (this.koSpotActive) {
      this.koSpotElapsed += realDt;
      const t = this.koSpotElapsed;
      const dur = this.koSpotDuration;
      // Dramatic world dimming that snaps in on impact and smoothly lifts at end of cutscene
      const fadeIn = Math.min(1, t / 0.14);
      const fadeOut = t > dur - 0.55 ? Math.max(0, (dur - t) / 0.55) : 1;
      const envWeight = fadeIn * fadeOut;
      const dimFloor = this.koSpotTier === 'hero' ? 0.2 : this.koSpotTier === 'vip' ? 0.28 : 0.44;
      const dimMul = THREE.MathUtils.lerp(1, dimFloor, envWeight);

      this.keyLight.intensity = this.baseKeyIntensity * dimMul;
      this.hemiLight.intensity = this.baseHemiIntensity * dimMul;
      this.koTempColor.copy(this.baseTopColor).lerp(this.koTintColor, envWeight * (this.koSpotTier === 'standard' ? 0.48 : 0.72));
      this.skyUniforms.uTopColor.value.copy(this.koTempColor);
      this.koTempColor.copy(this.baseHorizonColor).lerp(this.koTintColor, envWeight * (this.koSpotTier === 'standard' ? 0.42 : 0.65));
      this.skyUniforms.uHorizonColor.value.copy(this.koTempColor);

      // Glide dramatic 3D spotlight from loser impact over to victorious fighter!
      const panStart = this.koSpotTier === 'hero' ? 0.42 : 0.5;
      const panProgress = THREE.MathUtils.clamp((t - panStart) / 0.85, 0, 1);
      const panEase = panProgress < 0.5
        ? 4 * panProgress * panProgress * panProgress
        : 1 - Math.pow(-2 * panProgress + 2, 3) / 2;
      const curX = THREE.MathUtils.lerp(this.koSpotLoserX, this.koSpotWinnerX, panEase);
      this.koGroup.position.set(curX, 0, 0);

      const impactSpike = Math.max(0, 1 - t / 0.38);
      const pulse = 0.88 + Math.sin(t * (this.koSpotTier === 'hero' ? 14 : 9)) * 0.12;
      const tierBoost = this.koSpotTier === 'hero' ? 1.45 : this.koSpotTier === 'vip' ? 1.25 : 0.72;

      this.koPointLight.intensity = (3.6 * tierBoost * pulse + impactSpike * 5.2) * envWeight;
      this.koPointLight.position.set(0, 2.5 + Math.sin(t * 3.5) * 0.25, 0.9);

      // Volumetric sky-beam cone & slim plasma/gold core pillar
      this.koBeamMat.opacity = (0.14 * tierBoost * pulse + impactSpike * 0.16) * envWeight;
      const beamScale = (this.koSpotTier === 'hero' ? 1.12 : this.koSpotTier === 'vip' ? 1.0 : 0.78) + impactSpike * 0.35;
      this.koBeamCone.scale.set(beamScale, 1, beamScale);

      const showCore = this.koSpotTier !== 'standard';
      this.koCorePillar.visible = showCore;
      if (showCore) {
        this.koCoreMat.opacity = (this.koSpotTier === 'hero' ? 0.34 : 0.24) * pulse * envWeight + impactSpike * 0.35;
        const cScale = (this.koSpotTier === 'hero' ? 1.05 : 0.88) + Math.sin(t * 11) * 0.12;
        this.koCorePillar.scale.set(cScale, 1, cScale);
      }

      // Rotating glowing ground halo / rune hexagon under the winner
      this.koGroundRingMat.opacity = (this.koSpotTier === 'standard' ? 0.32 : 0.62) * pulse * envWeight;
      const ringScale = 0.85 + panEase * 0.48 + impactSpike * 0.55;
      this.koGroundRing.scale.setScalar(ringScale);
      this.koGroundRing.rotation.z = t * (this.koSpotTier === 'hero' ? 2.4 : 1.3);

      this.koGroundOuter.visible = showCore;
      if (showCore) {
        this.koGroundOuterMat.opacity = 0.55 * pulse * envWeight;
        this.koGroundOuter.scale.setScalar(0.9 + panEase * 0.55);
        this.koGroundOuter.rotation.z = -t * (this.koSpotTier === 'hero' ? 3.2 : 1.7);
      }

      if (t >= dur) {
        this.clearKoSpotlight();
      }
    } else if (this.lightningFlash > 0.001) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
      // Double-strobe lightning flicker feel
      const flicker =
        this.lightningFlash > 0.55
          ? this.lightningFlash
          : this.lightningFlash > 0.35
            ? this.lightningFlash * 0.25
            : this.lightningFlash * 1.4;
      const f = Math.min(1, flicker);
      this.keyLight.intensity = this.baseKeyIntensity + f * 2.2;
      this.hemiLight.intensity = this.baseHemiIntensity + f * 0.75;
      this.skyUniforms.uTopColor.value.copy(this.baseTopColor).lerp(this.lightningColor, f * 0.65);
      this.skyUniforms.uHorizonColor.value.copy(this.baseHorizonColor).lerp(this.lightningColor, f * 0.55);
    } else if (this.keyLight.intensity !== this.baseKeyIntensity) {
      this.keyLight.intensity = this.baseKeyIntensity;
      this.hemiLight.intensity = this.baseHemiIntensity;
      this.skyUniforms.uTopColor.value.copy(this.baseTopColor);
      this.skyUniforms.uHorizonColor.value.copy(this.baseHorizonColor);
    }

    for (const r of this.rippleRings) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.maxAge;
      r.mesh.scale.setScalar(0.5 + t * 3.8);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55;
    }

    for (const s of this.shutters) {
      if (s.rattleEnergy > 0.005) {
        s.obj.position.z = s.baseZ + Math.sin(this.elapsed * 78) * 0.055 * s.rattleEnergy;
        s.rattleEnergy = Math.max(0, s.rattleEnergy - dt * 2.5);
      } else if (s.obj.position.z !== s.baseZ) {
        s.obj.position.z = s.baseZ;
      }
    }
  }
}
