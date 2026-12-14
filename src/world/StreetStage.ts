import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ArenaId, TimeOfDay, WeatherMode } from '../data/stages';
import {
  createAsphaltTexture,
  createShopSignTexture,
  createSidewalkTexture,
} from './textures';
import { attachInkOutline, createToonMaterial } from './toon';
import { StreetCrowd } from './StreetCrowd';
import { StreetLife } from './StreetLife';
import { PasarMalamEnv } from './PasarMalamEnv';

interface ShutterHandle {
  obj: THREE.Object3D;
  baseZ: number;
  x: number;
  rattleEnergy: number;
}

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

  private readonly shutters: ShutterHandle[] = [];

  private readonly rippleRings: { mesh: THREE.Mesh; age: number; maxAge: number; active: boolean }[] = [];
  private rippleCursor = 0;

  private readonly crowd: StreetCrowd;
  private readonly life: StreetLife;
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
    this.buildShopSignsAndLampCones();
    this.buildRippleRings();
    this.crowd = new StreetCrowd();
    this.group.add(this.crowd.group);
    this.life = new StreetLife();
    this.gangGroup.add(this.life.group);
    this.pasarMalam = new PasarMalamEnv();
    this.pasarMalam.group.visible = false;
    this.group.add(this.pasarMalam.group);
    void this.loadBlenderEnvironment();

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

  /**
   * Loads our sculpted Blender 5.3.1 Indonesian street environment (street_env.glb, 468 KB):
   * 5 multi-story ruko with kaki lima arcade, AC condensers, laundry line, 2 motor matic scooters,
   * gerobak kaki lima + kursi bakso, sedan, PLN utility poles + coiled cables & rattling shutters.
   */
  private async loadBlenderEnvironment(): Promise<void> {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync('/models/street_env.glb');
      const envRoot = gltf.scene;

      const outlineSkip = new Set([
        'Env_Skyline',
        'Env_GlassDark',
        'Env_WarmGlow',
        'Env_White',
        'Env_Rubber',
        'Env_RustMetal',
        'Env_LaundryA',
        'Env_LaundryB',
      ]);

      // Collect meshes FIRST so attachInkOutline never mutates children during traverse()!
      const meshes: THREE.Mesh[] = [];
      envRoot.traverse((node) => {
        if (node.name.startsWith('Shutter_')) {
          this.shutters.push({
            obj: node,
            baseZ: node.position.z,
            x: node.position.x,
            rattleEnergy: 0,
          });
        }
        if (node instanceof THREE.Mesh) {
          meshes.push(node);
        }
      });

      for (const node of meshes) {
        const origMat = Array.isArray(node.material) ? node.material[0] : node.material;
        const mName = origMat?.name ?? '';

        if (mName === 'Env_WarmGlow') {
          node.material = this.warmGlowMat;
        } else if (mName === 'Env_GlassDark') {
          node.material = new THREE.MeshBasicMaterial({ color: 0x1c2432 });
        } else {
          const baseColor =
            origMat && 'color' in origMat && origMat.color instanceof THREE.Color
              ? origMat.color.clone()
              : new THREE.Color(0x9a968e);
          node.material = createToonMaterial({ color: baseColor });
        }

        node.receiveShadow = true;
        node.castShadow = false;

        if (!outlineSkip.has(mName)) {
          const thickness = mName.startsWith('Env_Wall') || mName === 'Env_Concrete' ? 0.02 : 0.014;
          attachInkOutline(node, thickness, 0x0d0e12);
        }
      }

      this.gangGroup.add(envRoot);
    } catch (err) {
      console.error('Failed to load Blender street_env.glb:', err);
    }
  }

  private buildRoadAndCurbs(): void {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(58, 20), this.roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 2.0);
    road.receiveShadow = true;
    this.gangGroup.add(road);

    // Street lane dashes & crosswalk stripes on both ends (1 merged draw call)
    const markingGeos: THREE.BufferGeometry[] = [];
    for (let x = -20; x <= 20; x += 4.6) {
      markingGeos.push(bakeBox(2.2, 0.008, 0.16, x, 0.005, 1.95));
    }
    for (let z = -1.8; z <= 5.4; z += 0.9) {
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, -8.2, 0.006, z));
      markingGeos.push(bakeBox(2.2, 0.008, 0.36, 13.5, 0.006, z));
    }
    const markingsMesh = new THREE.Mesh(
      mergeGeometries(markingGeos, false)!,
      createToonMaterial({ color: 0xe8e1d2 })
    );
    markingsMesh.receiveShadow = true;
    this.gangGroup.add(markingsMesh);

    // Inked concrete sidewalks on BOTH sides of the 360-degree street
    const sidewalkMat = createToonMaterial({ map: createSidewalkTexture(), color: 0xffffff });
    const swGeo = mergeGeometries(
      [
        bakeBox(56, 0.2, 4.4, 0, 0.1, -4.55),
        bakeBox(56, 0.2, 5.2, 0, 0.1, 9.15),
        bakeBox(4.5, 0.2, 20, -21.8, 0.1, 2.0),
        bakeBox(4.5, 0.2, 20, 21.8, 0.1, 2.0),
      ],
      false
    )!;
    const sidewalks = new THREE.Mesh(swGeo, sidewalkMat);
    sidewalks.receiveShadow = true;
    this.gangGroup.add(sidewalks);

    // Indonesian black-and-white curb blocks along BOTH sides of the street (2 draw calls!)
    const whiteCurbGeos: THREE.BufferGeometry[] = [];
    const blackCurbGeos: THREE.BufferGeometry[] = [];
    for (let i = -20; i <= 20; i++) {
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

  private buildShopSignsAndLampCones(): void {
    const signConfigs = [
      { t: 'WARUNG KOPI 24H', s: 'KOPI TUBRUK • MIE REBUS', bg: '#193024', txt: '#f5ebd3', acc: '#e8a838' },
      { t: 'BENGKEL MOTOR', s: 'SERVIS • TAMBAL BAN', bg: '#381e1c', txt: '#f5efe6', acc: '#e24a3b' },
      { t: 'TOKO KELONTONG', s: 'SEMBAKO & MINUMAN', bg: '#1c2b40', txt: '#f6f3ec', acc: '#efb23d' },
      { t: 'FOTOCOPY & ATK', s: 'PRINT • JILID • LAMINATING', bg: '#2c2924', txt: '#efe9da', acc: '#63b4cc' },
      { t: 'BAKMI MALAM', s: 'BUKA 17.00 - 02.00', bg: '#381e18', txt: '#faecd6', acc: '#e88238' },
    ];
    const signGeo = new THREE.BoxGeometry(3.85, 0.88, 0.14);
    for (let i = 0; i < 5; i++) {
      const bx = -10.8 + i * 5.4;
      const sc = signConfigs[i];
      const mat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture(sc.t, sc.s, sc.bg, sc.txt, sc.acc),
      });
      this.shopSignMats.push(mat);
      const mesh = new THREE.Mesh(signGeo, mat);
      mesh.position.set(bx, 3.88, -3.98);
      this.gangGroup.add(mesh);
    }

    // Opposite-side Indonesian shop signboards (visible when orbiting 360° in KO Replay / Photo Mode!)
    const oppSigns = [
      { t: 'WARTEG BAHARI', s: 'NASI RAMES • ES TEH', bg: '#1e3528', txt: '#f5ebd3', acc: '#e8a838' },
      { t: 'WARNET 24 JAM', s: 'GAME ONLINE • PRINT', bg: '#1c2640', txt: '#f4f2ec', acc: '#5bc0eb' },
      { t: 'PANGKAS RAMBUT', s: 'GAYA PRIA • RAPI', bg: '#381e1c', txt: '#f6f0e4', acc: '#e24a3b' },
      { t: 'COUNTER PULSA', s: 'PAKET DATA • SERVIS HP', bg: '#2c2538', txt: '#f4f0e8', acc: '#f0b83a' },
      { t: 'WARKOP SEBERANG', s: 'INDOMIE • KOPI SUSU', bg: '#2b241c', txt: '#f7ead6', acc: '#e88238' },
    ];
    for (let i = 0; i < oppSigns.length; i++) {
      const bx = -8.1 + i * 5.4;
      const sc = oppSigns[i];
      const mat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture(sc.t, sc.s, sc.bg, sc.txt, sc.acc),
      });
      this.shopSignMats.push(mat);
      const mesh = new THREE.Mesh(signGeo, mat);
      mesh.position.set(bx, 3.88, 8.38);
      mesh.rotation.y = Math.PI;
      this.gangGroup.add(mesh);
    }

    // Night streetlamp volumetric cones aligned to Blender PLN streetlamp hoods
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
      cone.position.set(lampX, 3.55, -2.52);
      this.nightOnlyMeshes.push(cone);
      this.gangGroup.add(cone);
    }
  }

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

  public update(dt: number, focusX = 0): void {
    this.elapsed += dt;
    this.crowd.update(dt, focusX);
    if (this.currentArena === 'pasar-malam') {
      this.pasarMalam.update(dt);
    } else {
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
    if (this.lightningFlash > 0.001) {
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
