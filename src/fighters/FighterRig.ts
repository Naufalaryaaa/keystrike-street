import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { CostumeDefinition, GearKey, getCostumeById } from '../data/costumes';
import {
  buildBandanaGroup,
  buildBeanieGroup,
  buildCustomHairMesh,
  buildCyberVisorGroup,
  buildHeadphonesGroup,
  buildShadesGroup,
  buildStreetCapGroup,
  HairStyleId,
} from './HairStyles';
import {
  buildVipChestGear,
  buildVipHeadGear,
  createSkinnedBodyAuraMaterial,
  VipAuraRig,
} from './VipGear3D';
import {
  buildStreetPropChestGear,
  buildStreetPropHeadGear,
  buildStreetPropHipsGear,
  buildStreetPropLeftHandWeapon,
  buildStreetPropRightHandWeapon,
  streetPropHasWeapon,
  streetPropHidesHair,
} from './StreetProps3D';
import { createContactShadowTexture, getCostumeGarmentTextures, getSongketSashTexture } from '../world/textures';
import { createToonMaterial, getSkinnedInkOutlineMaterial } from '../world/toon';

export type FighterAnimState =
  | 'idle'
  | 'jab'
  | 'cross'
  | 'hook'
  | 'elbow'
  | 'lowkick'
  | 'roundhouse'
  | 'uppercut'
  | 'body_hook'
  | 'front_kick'
  | 'backfist'
  | 'knee_strike'
  | 'overhand'
  | 'spin_kick'
  | 'spinning_back_kick'
  | 'spinning_elbow'
  | 'spinning_backfist'
  | 'superman_punch'
  | 'axe_kick'
  | 'flying_knee'
  | 'hurricane_kick'
  | 'dragon_upper'
  | 'weapon_bonk'
  | 'weapon_slash'
  | 'weapon_whip'
  | 'parry'
  | 'parry_low'
  | 'telegraph'
  | 'telegraph_low'
  | 'whiff'
  | 'hit'
  | 'hit_gut'
  | 'hit_side'
  | 'stagger'
  | 'stagger_spin'
  | 'ko'
  | 'ko_launch'
  | 'ko_spin'
  | 'ko_crumple'
  | 'ko_skid'
  | 'victory'
  | 'victory_roar'
  | 'victory_brush'
  | 'victory_vip'
  | 'victory_hero';

export type FighterStance =
  | 'boxer'
  | 'silat'
  | 'brawler'
  | 'muaythai'
  | 'karate'
  | 'kickboxer'
  | 'wingchun';

export const STANCE_OPTIONS: { id: FighterStance; label: string }[] = [
  { id: 'boxer', label: 'Pro Boxer' },
  { id: 'silat', label: 'Pencak Silat' },
  { id: 'brawler', label: 'Street Brawler' },
  { id: 'muaythai', label: 'Muay Thai' },
  { id: 'karate', label: 'Karate Master' },
  { id: 'kickboxer', label: 'Kickboxer' },
  { id: 'wingchun', label: 'Wing Chun' },
];

export function isKoAnimState(state: FighterAnimState): boolean {
  return (
    state === 'ko' ||
    state === 'ko_launch' ||
    state === 'ko_spin' ||
    state === 'ko_crumple' ||
    state === 'ko_skid'
  );
}

export function isVictoryAnimState(state: FighterAnimState): boolean {
  return (
    state === 'victory' ||
    state === 'victory_roar' ||
    state === 'victory_brush' ||
    state === 'victory_vip' ||
    state === 'victory_hero'
  );
}

export interface FighterAppearance {
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  stance: FighterStance;
}

export interface FighterOptions {
  side: 'left' | 'right';
  costume: CostumeDefinition;
  skinTone?: string;
  hairStyle?: HairStyleId;
  hairColor?: string;
  heightScale?: number;
  buildScale?: number;
  stance?: FighterStance;
}

interface StrikeContactSpec {
  duration: number;
  impactT: number; // normalized anim progress when fist/foot physically lands on opponent
  contactDist: number; // exact center-to-center distance for real physical contact
  endBone: string;
  endOffset: [number, number, number];
}

const STRIKE_SPECS: Partial<Record<FighterAnimState, StrikeContactSpec>> = {
  jab: { duration: 0.34, impactT: 0.3, contactDist: 0.84, endBone: 'Hand_L', endOffset: [0, 0.08, 0.02] },
  cross: { duration: 0.42, impactT: 0.32, contactDist: 0.86, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  hook: { duration: 0.46, impactT: 0.34, contactDist: 0.76, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  uppercut: { duration: 0.44, impactT: 0.34, contactDist: 0.74, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  body_hook: { duration: 0.42, impactT: 0.33, contactDist: 0.74, endBone: 'Hand_L', endOffset: [0, 0.08, 0.02] },
  elbow: { duration: 0.4, impactT: 0.31, contactDist: 0.66, endBone: 'Forearm_L', endOffset: [0, 0.04, 0.04] },
  backfist: { duration: 0.4, impactT: 0.32, contactDist: 0.82, endBone: 'Hand_L', endOffset: [0, 0.08, 0.02] },
  overhand: { duration: 0.52, impactT: 0.36, contactDist: 0.8, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  knee_strike: { duration: 0.5, impactT: 0.36, contactDist: 0.66, endBone: 'Shin_R', endOffset: [0, 0.04, 0.06] },
  lowkick: { duration: 0.46, impactT: 0.34, contactDist: 0.98, endBone: 'Foot_R', endOffset: [0, 0.06, 0.04] },
  front_kick: { duration: 0.46, impactT: 0.33, contactDist: 1.02, endBone: 'Foot_L', endOffset: [0, 0.06, 0.04] },
  roundhouse: { duration: 0.54, impactT: 0.36, contactDist: 1.02, endBone: 'Foot_R', endOffset: [0, 0.06, 0.04] },
  spin_kick: { duration: 0.6, impactT: 0.38, contactDist: 1.04, endBone: 'Foot_R', endOffset: [0, 0.06, 0.04] },
  spinning_back_kick: { duration: 0.56, impactT: 0.4, contactDist: 1.04, endBone: 'Foot_R', endOffset: [0, 0.05, -0.04] },
  spinning_elbow: { duration: 0.48, impactT: 0.35, contactDist: 0.72, endBone: 'Forearm_R', endOffset: [0, -0.02, 0.05] },
  spinning_backfist: { duration: 0.46, impactT: 0.35, contactDist: 0.84, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  superman_punch: { duration: 0.54, impactT: 0.38, contactDist: 0.92, endBone: 'Hand_R', endOffset: [0, 0.08, 0.02] },
  axe_kick: { duration: 0.58, impactT: 0.44, contactDist: 0.98, endBone: 'Foot_R', endOffset: [0, 0.06, 0.04] },
  flying_knee: { duration: 0.56, impactT: 0.38, contactDist: 0.78, endBone: 'Shin_R', endOffset: [0, 0.06, 0.08] },
  hurricane_kick: { duration: 0.62, impactT: 0.42, contactDist: 1.04, endBone: 'Foot_R', endOffset: [0, 0.06, 0.04] },
  dragon_upper: { duration: 0.62, impactT: 0.35, contactDist: 0.74, endBone: 'Hand_R', endOffset: [0, 0.09, 0.02] },
  weapon_bonk: { duration: 0.48, impactT: 0.36, contactDist: 1.02, endBone: 'Hand_R', endOffset: [0, 0.36, -0.18] },
  weapon_slash: { duration: 0.44, impactT: 0.34, contactDist: 1.04, endBone: 'Hand_R', endOffset: [0, 0.38, -0.19] },
  weapon_whip: { duration: 0.58, impactT: 0.4, contactDist: 1.08, endBone: 'Hand_R', endOffset: [0, 0.4, -0.2] },
  parry: { duration: 0.42, impactT: 0.26, contactDist: 0.8, endBone: 'Hand_L', endOffset: [0, 0.07, 0.02] },
  parry_low: { duration: 0.44, impactT: 0.27, contactDist: 0.78, endBone: 'Hand_R', endOffset: [0, 0.07, 0.02] },
};

const GEAR_KEYS: GearKey[] = [
  'LongSleeves',
  'Helmet_Ojol',
  'Hood',
  'NeckGaiter',
  'JacketCollar',
  'SlingBag',
  'Gloves',
  'HandWraps',
  'KnuckleRings',
  'WaistSash',
  'CoatTails',
];

let sharedFighterGlbPromise: Promise<GLTF> | null = null;
let sharedContactShadowTex: THREE.CanvasTexture | null = null;

function findGearKey(obj: THREE.Object3D | null): GearKey | null {
  for (let o = obj; o; o = o.parent) {
    for (const key of GEAR_KEYS) {
      if (o.name.startsWith(`GEAR_${key}`)) return key;
    }
  }
  return null;
}

export function loadSharedFighterGlb(): Promise<GLTF> {
  if (!sharedFighterGlbPromise) {
    const loader = new GLTFLoader();
    sharedFighterGlbPromise = loader.loadAsync('/models/fighter_base.glb');
  }
  return sharedFighterGlbPromise;
}

function getContactShadowTex(): THREE.CanvasTexture {
  if (!sharedContactShadowTex) sharedContactShadowTex = createContactShadowTexture();
  return sharedContactShadowTex;
}

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function smooth01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

const BONE_AXIS = new THREE.Vector3(0, 1, 0);
const FALLBACK_AXIS = new THREE.Vector3(0, 0, 1);
const REST_LEG_QUAT = new THREE.Quaternion(1, 0, 0, 0);
const L_THIGH = 0.39;
const L_SHIN = 0.355;
const ANKLE_GROUND_Y = 0.095;
const ikHip = new THREE.Vector3();
const ikAnkle = new THREE.Vector3();
const ikDiff = new THREE.Vector3();
const ikU = new THREE.Vector3();
const ikPole = new THREE.Vector3();
const ikFwd = new THREE.Vector3();
const ikKnee = new THREE.Vector3();
const qShLOut = new THREE.Quaternion();
const qShROut = new THREE.Quaternion();
const tmpFootFlatQ = new THREE.Quaternion();
const tmpRestCharQ = new THREE.Quaternion();
const tmpRestDir = new THREE.Vector3();
const tmpSwingQ = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const tmpQuat = new THREE.Quaternion();
const tmpInvQ = new THREE.Quaternion();
const tmpLocalQ = new THREE.Quaternion();
const tmpDir = new THREE.Vector3();
const tmpTargetQ = new THREE.Quaternion();
const qHips = new THREE.Quaternion();
const qSpine = new THREE.Quaternion();
const qChest = new THREE.Quaternion();
const qShL = new THREE.Quaternion();
const qShR = new THREE.Quaternion();
const qUaL = new THREE.Quaternion();
const qUaR = new THREE.Quaternion();
const qThL = new THREE.Quaternion();
const qThR = new THREE.Quaternion();

export class FighterRig {
  public readonly root = new THREE.Group();
  public readonly side: 'left' | 'right';

  private readonly bodyPivot = new THREE.Group();
  private readonly contactShadow: THREE.Mesh;

  private bones = new Map<string, THREE.Bone>();
  private restQuats = new Map<string, THREE.Quaternion>();
  private restHipsPos = new THREE.Vector3(0, 0.86, 0);

  private readonly headExtras = new THREE.Group();
  private readonly chestExtras = new THREE.Group();
  private readonly hipsExtras = new THREE.Group();
  private readonly handRExtras = new THREE.Group();
  private readonly handLExtras = new THREE.Group();
  private catTailGroup: THREE.Group | null = null;
  private readonly customHairGroup = new THREE.Group();

  private readonly skinMat: THREE.MeshToonMaterial;
  private readonly hairMat: THREE.MeshToonMaterial;
  private readonly torsoMat: THREE.MeshToonMaterial;
  private readonly sleeveMat: THREE.MeshToonMaterial;
  private readonly undershirtMat: THREE.MeshToonMaterial;
  private readonly pantsMat: THREE.MeshToonMaterial;
  private readonly beltMat: THREE.MeshToonMaterial;
  private readonly shoeMat: THREE.MeshToonMaterial;
  private readonly soleMat: THREE.MeshToonMaterial;
  private readonly eyeMat: THREE.MeshBasicMaterial;

  private sleeveMeshes: THREE.SkinnedMesh[] = [];
  private sleeveOutlines: THREE.SkinnedMesh[] = [];
  private defaultHairParts: THREE.Object3D[] = [];
  private armSkinParts: THREE.Object3D[] = [];
  private beltParts: THREE.Object3D[] = [];
  private gearParts = new Map<GearKey, THREE.Object3D[]>();

  private readonly gm = {
    helmet: createToonMaterial({ color: 0x00aa13 }),
    helmetTrim: createToonMaterial({ color: 0x15181c }),
    helmetAccent: createToonMaterial({ color: 0xf2f5f2 }),
    visor: createToonMaterial({ color: 0x24303c }),
    hood: createToonMaterial({ color: 0x23262e }),
    collar: createToonMaterial({ color: 0x15181c }),
    gearDark: createToonMaterial({ color: 0x181b20 }),
    gearAccent: createToonMaterial({ color: 0xc9d2da }),
    glove: createToonMaterial({ color: 0x17191e }),
    glovePad: createToonMaterial({ color: 0x2d3139 }),
    wrap: createToonMaterial({ color: 0xe8e4da }),
    gold: createToonMaterial({ color: 0xe2b956 }),
    sash: createToonMaterial({ color: 0xffffff, map: getSongketSashTexture() }),
    coat: createToonMaterial({ color: 0x1b1d23 }),
  };

  private glbLoaded = false;
  private bodySkinnedMeshes: THREE.SkinnedMesh[] = [];
  private bodyAuraMeshes: THREE.SkinnedMesh[] = [];
  private vipAura: VipAuraRig | null = null;
  private vipBaseEmissiveIntensity = 0;
  private showAura = true;

  private currentCostume: CostumeDefinition;
  private skinToneHex: string;
  private hairStyle: HairStyleId;
  private hairColor: string;
  private stance: FighterStance;
  private hairHiddenByGear = false;

  private animState: FighterAnimState = 'idle';
  private animTime = 0;
  private animDuration = 0.4;
  private idleClock = Math.random() * 10;
  private koSlamStage = 0;

  // True physical contact strike synchronization!
  private pendingImpactCallback: ((contactWorldPos: THREE.Vector3) => void) | null = null;
  private impactFired = false;
  private activeImpactT = 0.32;
  private strikeStepX = 0; // dynamic exact X offset needed to physically land on opponent

  public onGroundSlam?: (worldX: number, intensity: number) => void;

  private sweatLevel = -1;
  private rainWetness = -1;
  private fatigueLevel = 0;
  private telegraphGlow = 0;

  private baseX = 0;
  private lungeOffset = 0;
  private targetLunge = 0;

  constructor(options: FighterOptions) {
    this.side = options.side;
    this.stance = options.stance ?? 'boxer';
    this.currentCostume = options.costume ?? getCostumeById('kaos-polos');
    this.skinToneHex = options.skinTone ?? '#c89570';
    this.hairStyle = options.hairStyle ?? 'swept';
    this.hairColor = options.hairColor ?? '#16171c';

    this.skinMat = createToonMaterial({ color: this.skinToneHex });
    this.hairMat = createToonMaterial({ color: this.hairColor });
    this.torsoMat = createToonMaterial({ color: 0xffffff });
    this.sleeveMat = createToonMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.undershirtMat = createToonMaterial({ color: 0x202329 });
    this.pantsMat = createToonMaterial({ color: 0xffffff });
    this.beltMat = createToonMaterial({ color: 0x15161a });
    this.shoeMat = createToonMaterial({ color: 0x22242a });
    this.soleMat = createToonMaterial({ color: 0xeee9df });
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x0c0d11 });

    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.42),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTex(),
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.01;
    this.root.add(this.contactShadow);

    this.bodyPivot.rotation.y = this.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const h = options.heightScale ?? 1.0;
    const b = options.buildScale ?? 1.0;
    this.bodyPivot.scale.set(b, h, b);
    this.root.add(this.bodyPivot);

    void this.initBlenderRig();
  }

  private async initBlenderRig(): Promise<void> {
    try {
      const gltf = await loadSharedFighterGlb();
      const clone = SkeletonUtils.clone(gltf.scene);

      this.bones.clear();
      this.restQuats.clear();
      this.sleeveMeshes = [];
      this.sleeveOutlines = [];
      this.defaultHairParts = [];
      this.armSkinParts = [];
      this.beltParts = [];
      this.bodySkinnedMeshes = [];
      this.gearParts.clear();

      const skinnedList: THREE.SkinnedMesh[] = [];

      clone.traverse((node) => {
        if ((node as THREE.Bone).isBone) {
          const bone = node as THREE.Bone;
          this.bones.set(bone.name, bone);
          this.restQuats.set(bone.name, bone.quaternion.clone());
          if (bone.name === 'Hips') {
            this.restHipsPos.copy(bone.position);
          }
        }
        if ((node as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = node as THREE.SkinnedMesh;
          sm.frustumCulled = false;
          skinnedList.push(sm);

          const origMat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
          const mName = origMat?.name ?? '';

          const gearKey = findGearKey(sm);
          if (gearKey) {
            sm.material = this.gearMaterialFor(mName);
            sm.castShadow = false;
            sm.receiveShadow = false;
            sm.visible = false;
            this.addGearPart(gearKey, sm);
            return;
          }

          if (mName.includes('Mat_SkinArm')) {
            sm.material = this.skinMat;
            this.armSkinParts.push(sm);
          } else if (mName.includes('Mat_Skin')) sm.material = this.skinMat;
          else if (mName.includes('Mat_Hair')) {
            sm.material = this.hairMat;
            this.defaultHairParts.push(sm);
          } else if (mName.includes('Mat_Torso')) sm.material = this.torsoMat;
          else if (mName.includes('Mat_Sleeve')) {
            sm.material = this.sleeveMat;
            this.sleeveMeshes.push(sm);
          } else if (mName.includes('Mat_Pants')) {
            sm.material = this.pantsMat;
            // Normalize pants V coordinate directly from bind-pose height (0.088 ankle -> 0.868 waist)
            // so Boxer Trunks, Muay Thai Shorts, Street Shorts & High-Top Boot cuffs have razor-sharp seams!
            const posAttr = sm.geometry.attributes.position;
            const uvAttr = sm.geometry.attributes.uv;
            if (posAttr && uvAttr) {
              const gClone = sm.geometry.clone();
              const newUv = gClone.attributes.uv;
              for (let i = 0; i < posAttr.count; i++) {
                const v = THREE.MathUtils.clamp((posAttr.getY(i) - 0.088) / (0.868 - 0.088), 0, 1);
                newUv.setY(i, v);
              }
              newUv.needsUpdate = true;
              sm.geometry = gClone;
            }
          } else if (mName.includes('Mat_Belt')) {
            sm.material = this.beltMat;
            this.beltParts.push(sm);
          } else if (mName.includes('Mat_Shoe')) sm.material = this.shoeMat;
          else if (mName.includes('Mat_Sole')) sm.material = this.soleMat;
          else if (mName.includes('Mat_Eye')) sm.material = this.eyeMat;
          else sm.material = this.torsoMat;

          sm.castShadow = mName.includes('Mat_Torso') || mName.includes('Mat_Pants');
          sm.receiveShadow = false;
        }
      });

      const bodyOutline = getSkinnedInkOutlineMaterial(0.011, 0x0b0c10);
      const gearOutline = getSkinnedInkOutlineMaterial(0.0055, 0x0b0c10);
      for (const sm of skinnedList) {
        const mat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
        if (mat === this.eyeMat || mat === this.beltMat || mat === this.soleMat) continue;
        const gearKey = findGearKey(sm);
        const outlineSm = new THREE.SkinnedMesh(sm.geometry, gearKey ? gearOutline : bodyOutline);
        outlineSm.bind(sm.skeleton, sm.bindMatrix);
        outlineSm.frustumCulled = false;
        outlineSm.castShadow = false;
        outlineSm.receiveShadow = false;
        outlineSm.visible = sm.visible;
        sm.parent?.add(outlineSm);
        if (gearKey) this.addGearPart(gearKey, outlineSm);
        else if (this.sleeveMeshes.includes(sm)) this.sleeveOutlines.push(outlineSm);
        else if (mat === this.hairMat) this.defaultHairParts.push(outlineSm);
        else if (this.armSkinParts.includes(sm)) this.armSkinParts.push(outlineSm);

        // Track main body & sleeve/coat/glove skinned meshes so VIP / 24K body-hugging aura hugs EVERY limb!
        if (
          (!gearKey && mat !== this.hairMat && mat !== this.shoeMat) ||
          gearKey === 'LongSleeves' ||
          gearKey === 'CoatTails' ||
          gearKey === 'Gloves'
        ) {
          this.bodySkinnedMeshes.push(sm);
        }
      }

      const headBone = this.bones.get('Head');
      if (headBone) {
        headBone.add(this.customHairGroup);
        headBone.add(this.headExtras);
      }
      const chestBone = this.bones.get('Chest');
      if (chestBone) {
        chestBone.add(this.chestExtras);
      }
      const hipsBone = this.bones.get('Hips');
      if (hipsBone) {
        hipsBone.add(this.hipsExtras);
      }
      const handRBone = this.bones.get('Hand_R');
      if (handRBone) {
        handRBone.add(this.handRExtras);
      }
      const handLBone = this.bones.get('Hand_L');
      if (handLBone) {
        handLBone.add(this.handLExtras);
      }

      this.bodyPivot.add(clone);
      this.glbLoaded = true;
      this.rebuildHairVisuals();
      this.applyCostume(this.currentCostume);
    } catch (err) {
      console.error('Failed to load Blender fighter_base.glb:', err);
    }
  }

  private getFullSuitSkinOverride(costume: CostumeDefinition): string | null {
    const ex = costume.extras;
    if (ex.fullGoldBody) return '#f5c842';
    if (ex.vipSet === 'iron_striker') return '#8c121a';
    if (ex.vipSet === 'street_arachnid') return '#c81820';
    if (ex.propSet === 'cat_oyen') return '#f28524';
    return null;
  }

  public setAppearance(app: Partial<FighterAppearance>): void {
    let skinChanged = false;
    if (app.skinTone) {
      this.skinToneHex = app.skinTone;
      const suitSkin = this.getFullSuitSkinOverride(this.currentCostume);
      this.skinMat.color.set(suitSkin ?? app.skinTone);
      skinChanged = true;
    }
    if (app.hairColor) {
      this.hairColor = app.hairColor;
      if (!this.currentCostume.extras.fullGoldBody) this.hairMat.color.set(app.hairColor);
    }
    if (app.hairStyle) {
      this.hairStyle = app.hairStyle;
      this.rebuildHairVisuals();
    }
    if (app.stance) {
      this.stance = app.stance;
    }
    if (skinChanged && this.glbLoaded) {
      this.applyCostume(this.currentCostume);
    }
  }

  private rebuildHairVisuals(): void {
    this.clearGroup(this.customHairGroup);
    const useDefault = this.hairStyle === 'swept';
    for (const h of this.defaultHairParts) {
      h.visible = useDefault && !this.hairHiddenByGear;
    }
    if (!useDefault && this.hairStyle !== 'bald') {
      const mesh = buildCustomHairMesh(this.hairStyle, this.hairMat, 0.0085);
      if (mesh) this.customHairGroup.add(mesh);
    }
    this.customHairGroup.visible = !this.hairHiddenByGear;
  }

  public applyCostume(costume: CostumeDefinition): void {
    this.currentCostume = costume;
    const garment = getCostumeGarmentTextures(costume, this.skinToneHex);

    this.torsoMat.color.setHex(0xffffff);
    this.torsoMat.map = garment.torsoMap;
    this.torsoMat.needsUpdate = true;

    this.sleeveMat.color.setHex(0xffffff);
    this.sleeveMat.map = garment.sleeveMap;
    this.sleeveMat.needsUpdate = true;

    this.pantsMat.color.setHex(0xffffff);
    this.pantsMat.map = garment.pantsMap;
    this.pantsMat.needsUpdate = true;

    this.shoeMat.color.setHex(0xffffff);
    this.shoeMat.map = garment.shoeMap;
    this.shoeMat.needsUpdate = true;

    const shoeStyle = costume.shoeStyle ?? 'sneakers';
    const soleHex =
      shoeStyle === 'barefoot'
        ? this.skinToneHex
        : costume.soleColor ??
          (shoeStyle === 'combat_boots' || shoeStyle === 'sandals' || shoeStyle === 'loafers'
            ? '#17181c'
            : shoeStyle === 'cyber_kicks'
              ? '#242938'
              : '#eee9df');
    this.soleMat.color.set(soleHex);

    // Hide leather street belt when wearing elastic satin Boxer / Muay Thai trunks!
    const hideBelt = costume.pantsStyle === 'boxer' || costume.pantsStyle === 'muaythai';
    for (const b of this.beltParts) b.visible = !hideBelt;

    this.undershirtMat.color.set(costume.undershirtColor ?? '#1e2025');

    const ex = costume.extras;
    const gearKeys: GearKey[] = ex.gearKeys ?? [];
    const on = new Set<GearKey>(gearKeys);

    for (const [key, parts] of this.gearParts) {
      const vis = on.has(key);
      for (const p of parts) p.visible = vis;
    }

    const longSleeves = on.has('LongSleeves');
    for (const sm of this.sleeveMeshes) {
      sm.material = ex.sleeveless ? this.skinMat : this.sleeveMat;
      sm.visible = !longSleeves;
    }
    for (const o of this.sleeveOutlines) o.visible = !longSleeves;
    for (const o of this.armSkinParts) o.visible = !longSleeves;

    const hasBeanie = Boolean(ex.headAccessories?.includes('beanie')) && !on.has('Helmet_Ojol') && !on.has('Hood');
    this.hairHiddenByGear =
      on.has('Helmet_Ojol') ||
      on.has('Hood') ||
      hasBeanie ||
      Boolean(ex.vipSet) ||
      Boolean(ex.propSet && streetPropHidesHair(ex.propSet));
    const useDefault = this.hairStyle === 'swept';
    for (const h of this.defaultHairParts) h.visible = useDefault && !this.hairHiddenByGear;
    this.customHairGroup.visible = !this.hairHiddenByGear;

    const g = this.gm;
    if (ex.fullGoldBody) {
      // Full 24K Solid Gold Statue Override (Skin, Hands, Hair, Belt, Gloves & Coat!)
      this.skinMat.color.set('#f5c842');
      this.hairMat.color.set('#ffe47a');
      this.beltMat.color.set('#d49614');
      g.glove.color.set('#f7cf4c');
      g.glovePad.color.set('#fff2ad');
      g.coat.color.set('#eab428');
      g.collar.color.set('#ffe47a');
    } else {
      const suitSkin = this.getFullSuitSkinOverride(costume);
      this.skinMat.color.set(suitSkin ?? this.skinToneHex);
      this.hairMat.color.set(this.hairColor);
      this.beltMat.color.set(0x15161a);
      g.glove.color.set(ex.gloveColor ?? '#17191e');
      g.glovePad.color.set('#2d3139');
      g.coat.color.set(costume.torsoColor);
      g.collar.color.set(ex.collarColor ?? costume.torsoColor);
    }
    g.helmet.color.set(ex.helmetColor ?? costume.torsoColor);
    g.hood.color.set(costume.torsoColor);
    g.gearDark.color.set(ex.bagColor ?? '#181b20');
    g.wrap.color.set(ex.handWraps ?? '#e8e4da');

    // Emissive self-glow for VIP & Sovereign 24K costumes (reset to 0 for regular costumes)
    const setEmissive = (hex: number, intensity: number, includeSkin = false) => {
      this.vipBaseEmissiveIntensity = intensity;
      const effectiveIntensity = this.showAura ? intensity : 0;
      const mats: THREE.MeshToonMaterial[] = [
        this.torsoMat,
        this.sleeveMat,
        this.pantsMat,
        this.shoeMat,
        g.coat,
        g.collar,
        g.glove,
        g.glovePad,
        g.sash,
      ];
      for (const m of mats) {
        m.emissive.setHex(hex);
        m.emissiveIntensity = effectiveIntensity;
      }
      this.skinMat.emissive.setHex(includeSkin ? hex : 0x000000);
      this.skinMat.emissiveIntensity = includeSkin ? effectiveIntensity * 1.08 : 0;
    };

    if (ex.vipSet === 'gold_sovereign') {
      setEmissive(0xffbe26, 0.48, true);
    } else if (ex.vipSet === 'barongsai') {
      setEmissive(0xc92210, 0.34, false);
    } else if (ex.vipSet === 'gatotkaca') {
      setEmissive(0x0b7fa8, 0.38, false);
    } else if (ex.vipSet === 'oni_shogun') {
      setEmissive(0x9e0f38, 0.36, false);
    } else if (ex.vipSet === 'iron_striker') {
      setEmissive(0xc42214, 0.36, false);
    } else if (ex.vipSet === 'street_arachnid') {
      setEmissive(0x1644b8, 0.34, false);
    } else if (ex.vipSet === 'captain_sentinel') {
      setEmissive(0x1547b5, 0.35, false);
    } else {
      setEmissive(0x000000, 0, false);
    }

    // Exclusive Mythic 3D Head & Chest Gear (Barongsai / Gatotkaca / Cyber Oni Shogun) + Head/Hand/Hip Props
    this.clearGroup(this.headExtras);
    this.clearGroup(this.chestExtras);
    this.clearGroup(this.hipsExtras);
    this.clearGroup(this.handRExtras);
    this.clearGroup(this.handLExtras);
    this.catTailGroup = null;
    for (const am of this.bodyAuraMeshes) {
      am.parent?.remove(am);
    }
    this.bodyAuraMeshes = [];
    if (this.vipAura) {
      this.vipAura.dispose();
      this.vipAura = null;
    }
    if (ex.vipSet) {
      this.headExtras.add(buildVipHeadGear(ex.vipSet));
      this.chestExtras.add(buildVipChestGear(ex.vipSet));

      const auraMat = createSkinnedBodyAuraMaterial(ex.vipSet);
      for (const sm of this.bodySkinnedMeshes) {
        if (!sm.visible) continue;
        const auraSm = new THREE.SkinnedMesh(sm.geometry, auraMat);
        auraSm.bind(sm.skeleton, sm.bindMatrix);
        auraSm.frustumCulled = false;
        auraSm.castShadow = false;
        auraSm.receiveShadow = false;
        auraSm.renderOrder = 2;
        auraSm.visible = this.showAura;
        sm.parent?.add(auraSm);
        this.bodyAuraMeshes.push(auraSm);
      }

      const chestBone = this.bones.get('Chest');
      const headBone = this.bones.get('Head');
      if (chestBone && headBone) {
        this.vipAura = new VipAuraRig(
          ex.vipSet,
          {
            chest: chestBone,
            head: headBone,
            handL: this.bones.get('Hand_L'),
            handR: this.bones.get('Hand_R'),
          },
          auraMat
        );
      }
    } else if (ex.propSet) {
      this.headExtras.add(buildStreetPropHeadGear(ex.propSet));
      this.chestExtras.add(buildStreetPropChestGear(ex.propSet));
      const hipProp = buildStreetPropHipsGear(ex.propSet);
      if (hipProp) {
        this.hipsExtras.add(hipProp);
        if (ex.propSet === 'cat_oyen') this.catTailGroup = hipProp;
      }
      const rWeapon = buildStreetPropRightHandWeapon(ex.propSet);
      if (rWeapon) this.handRExtras.add(rWeapon);
      const lWeapon = buildStreetPropLeftHandWeapon(ex.propSet);
      if (lWeapon) this.handLExtras.add(lWeapon);
    }

    // Head accessories (Shades, Bandana, Cap, Headphones, Beanie, Cyber Visor)
    // Can layer freely unless wearing a full VIP helmet, Ojol Helmet, or hair-hiding Mascot Prop!
    const headBlocked =
      Boolean(ex.vipSet) ||
      on.has('Helmet_Ojol') ||
      Boolean(ex.propSet && streetPropHidesHair(ex.propSet));
    if (ex.headAccessories && !headBlocked) {
      const accCol = ex.headAccessoryColor ?? costume.accentColor;
      for (const acc of ex.headAccessories) {
        if (acc === 'shades') {
          this.headExtras.add(buildShadesGroup());
        } else if (acc === 'cyber_visor') {
          this.headExtras.add(buildCyberVisorGroup('#141722', accCol));
        } else if (acc === 'headphones' && !on.has('Hood')) {
          this.headExtras.add(buildHeadphonesGroup(accCol, costume.accentColor));
        } else if (acc === 'bandana' && !on.has('Hood')) {
          this.headExtras.add(buildBandanaGroup(accCol));
        } else if (acc === 'cap' && !on.has('Hood')) {
          this.headExtras.add(buildStreetCapGroup(accCol, costume.accentColor));
        } else if (acc === 'beanie' && !on.has('Hood')) {
          this.headExtras.add(buildBeanieGroup(accCol, costume.accentColor));
        }
      }
    }

    this.sweatLevel = -1;
    this.setWear(0, this.rainWetness < 0 ? 0 : this.rainWetness, this.fatigueLevel);
  }

  private addGearPart(key: GearKey, obj: THREE.Object3D): void {
    const list = this.gearParts.get(key);
    if (list) list.push(obj);
    else this.gearParts.set(key, [obj]);
  }

  private gearMaterialFor(mName: string): THREE.Material {
    const g = this.gm;
    if (mName.includes('Mat_LongSleeve')) return this.sleeveMat;
    if (mName.includes('Mat_HelmetMain')) return g.helmet;
    if (mName.includes('Mat_HelmetTrim')) return g.helmetTrim;
    if (mName.includes('Mat_HelmetAccent')) return g.helmetAccent;
    if (mName.includes('Mat_HelmetVisor')) return g.visor;
    if (mName.includes('Mat_Hood')) return g.hood;
    if (mName.includes('Mat_Collar')) return g.collar;
    if (mName.includes('Mat_GearAccent')) return g.gearAccent;
    if (mName.includes('Mat_GloveMain')) return g.glove;
    if (mName.includes('Mat_GlovePad')) return g.glovePad;
    if (mName.includes('Mat_HandWrap')) return g.wrap;
    if (mName.includes('Mat_GoldMetal')) return g.gold;
    if (mName.includes('Mat_Sash')) return g.sash;
    if (mName.includes('Mat_CoatTail')) return g.coat;
    return g.gearDark;
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) g.remove(g.children[0]);
  }

  public setShowAura(enabled: boolean): void {
    this.showAura = enabled;
    for (const am of this.bodyAuraMeshes) {
      am.visible = enabled;
    }
    if (this.vipAura) {
      this.vipAura.update(0, enabled ? 1.0 : 0);
    }
    const g = this.gm;
    const eff = enabled ? this.vipBaseEmissiveIntensity : 0;
    const mats: THREE.MeshToonMaterial[] = [
      this.torsoMat,
      this.sleeveMat,
      this.pantsMat,
      this.shoeMat,
      g.coat,
      g.collar,
      g.glove,
      g.glovePad,
      g.sash,
    ];
    for (const m of mats) m.emissiveIntensity = eff;
    this.skinMat.emissiveIntensity = this.currentCostume.extras.fullGoldBody ? eff * 1.08 : 0;
  }

  public setBaseX(x: number): void {
    this.baseX = x;
    this.root.position.x = x + this.lungeOffset;
  }

  public getWorldX(): number {
    return this.root.position.x;
  }

  public setWear(sweat: number, rainWetness: number, fatigue: number): void {
    const s = THREE.MathUtils.clamp(sweat, 0, 1);
    const r = THREE.MathUtils.clamp(rainWetness, 0, 1);
    this.fatigueLevel = THREE.MathUtils.clamp(fatigue, 0, 1);

    if (Math.abs(s - this.sweatLevel) < 0.05 && Math.abs(r - this.rainWetness) < 0.05) return;
    this.sweatLevel = s;
    this.rainWetness = r;

    const damp = Math.min(1, s * 0.45 + r * 0.55);
    const tint = 1 - damp * 0.18;
    this.torsoMat.color.setRGB(tint, tint, tint);
    this.sleeveMat.color.setRGB(tint, tint, tint);
    this.pantsMat.color.setRGB(tint, tint, tint);
  }

  public setTelegraph(intensity: number): void {
    this.telegraphGlow = THREE.MathUtils.clamp(intensity, 0, 1);
    if (this.telegraphGlow > 0.02) {
      this.torsoMat.emissive.setHex(0xb51818);
      this.torsoMat.emissiveIntensity = this.telegraphGlow * 0.72;
    } else {
      this.torsoMat.emissive.setHex(0x000000);
      this.torsoMat.emissiveIntensity = 0;
    }
  }

  /**
   * Triggers a physically contact-synced strike toward `opponentWorldX`.
   * The fighter dynamically steps into true fist/foot contact range and invokes `onImpact(worldContactPoint)`
   * at the EXACT impact frame (`impactT`) when the limb physically connects with the opponent!
   */
  public triggerStrike(
    state: FighterAnimState,
    opponentWorldX: number,
    onImpact?: (contactWorldPos: THREE.Vector3) => void,
    durationOverride?: number
  ): void {
    // If a previous strike had an unfired callback (super-fast typing combo!), fire it immediately so no damage/FX is dropped
    if (this.pendingImpactCallback && !this.impactFired) {
      const prevCb = this.pendingImpactCallback;
      this.pendingImpactCallback = null;
      this.impactFired = true;
      prevCb(this.getStrikeEndEffectorWorld());
    }

    const spec = STRIKE_SPECS[state];
    const dir = this.side === 'left' ? 1 : -1;

    this.animState = state;
    this.animTime = 0;
    this.koSlamStage = 0;
    this.animDuration = durationOverride ?? spec?.duration ?? 0.42;
    this.activeImpactT = spec?.impactT ?? 0.32;
    this.pendingImpactCallback = onImpact ?? null;
    this.impactFired = false;

    // Dynamically calculate exact step-in distance so fist/elbow/knee/foot PHYSICALLY TOUCHES opponent without body overlap!
    const contactDist = spec?.contactDist ?? 0.82;
    const idealWorldX = opponentWorldX - dir * contactDist;
    const rawStep = idealWorldX - this.baseX;
    // Allow realistic explosive closing step from wider neutral standoff (up to 1.45m)
    this.strikeStepX = dir > 0 ? THREE.MathUtils.clamp(rawStep, 0.16, 1.45) : THREE.MathUtils.clamp(rawStep, -1.45, -0.16);
    this.targetLunge = this.strikeStepX;
  }

  public hasHandheldWeapon(): boolean {
    return streetPropHasWeapon(this.currentCostume.extras.propSet);
  }

  public triggerAnim(state: FighterAnimState, duration?: number): void {
    // Flush pending strike callback if interrupted by hit/KO
    if (this.pendingImpactCallback && !this.impactFired && state !== 'idle') {
      this.pendingImpactCallback = null;
      this.impactFired = true;
    }

    this.animState = state;
    this.animTime = 0;
    this.koSlamStage = 0;
    this.pendingImpactCallback = null;
    this.impactFired = true;

    const defaults: Record<FighterAnimState, number> = {
      idle: 1.0,
      jab: 0.34,
      cross: 0.42,
      hook: 0.46,
      elbow: 0.4,
      lowkick: 0.46,
      roundhouse: 0.54,
      uppercut: 0.44,
      body_hook: 0.42,
      front_kick: 0.46,
      backfist: 0.4,
      knee_strike: 0.5,
      overhand: 0.52,
      spin_kick: 0.6,
      spinning_back_kick: 0.56,
      spinning_elbow: 0.48,
      spinning_backfist: 0.46,
      superman_punch: 0.54,
      axe_kick: 0.58,
      flying_knee: 0.56,
      hurricane_kick: 0.62,
      dragon_upper: 0.62,
      weapon_bonk: 0.48,
      weapon_slash: 0.44,
      weapon_whip: 0.58,
      parry: 0.42,
      parry_low: 0.44,
      telegraph: 0.95,
      telegraph_low: 0.95,
      whiff: 0.44,
      hit: 0.36,
      hit_gut: 0.4,
      hit_side: 0.38,
      stagger: 0.6,
      stagger_spin: 0.64,
      ko: 1.5,
      ko_launch: 1.75,
      ko_spin: 1.7,
      ko_crumple: 1.85,
      ko_skid: 1.65,
      victory: 2.2,
      victory_roar: 2.4,
      victory_brush: 2.4,
      victory_vip: 3.0,
      victory_hero: 3.0,
    };
    this.animDuration = duration ?? defaults[state];

    const dir = this.side === 'left' ? 1 : -1;
    if (state === 'hit' || state === 'hit_gut' || state === 'hit_side') {
      this.targetLunge = -dir * 0.22;
    } else if (state === 'stagger' || state === 'stagger_spin') {
      this.targetLunge = -dir * 0.44;
    } else if (state === 'whiff') {
      this.targetLunge = dir * 0.22;
    } else if (state === 'telegraph' || state === 'telegraph_low') {
      this.targetLunge = -dir * 0.08;
    } else if (state === 'ko_launch') {
      this.targetLunge = -dir * 1.55;
    } else if (state === 'ko_spin') {
      this.targetLunge = -dir * 1.32;
    } else if (state === 'ko_crumple') {
      this.targetLunge = -dir * 0.48;
    } else if (state === 'ko_skid') {
      this.targetLunge = -dir * 1.68;
    } else if (state === 'ko') {
      this.targetLunge = -dir * 0.95;
    } else {
      this.targetLunge = 0;
    }
  }

  public getStrikeEndEffectorWorld(): THREE.Vector3 {
    const spec = STRIKE_SPECS[this.animState];
    if (spec) {
      const bone = this.bones.get(spec.endBone);
      if (bone) {
        this.root.updateMatrixWorld(true);
        const v = new THREE.Vector3(spec.endOffset[0], spec.endOffset[1], spec.endOffset[2]);
        bone.localToWorld(v);
        return v;
      }
    }
    return this.getImpactPointWorld();
  }

  public getImpactPointWorld(): THREE.Vector3 {
    const headBone = this.bones.get('Head');
    if (headBone) {
      this.root.updateMatrixWorld(true);
      const v = new THREE.Vector3(0, 0.05, 0.11);
      headBone.localToWorld(v);
      return v;
    }
    const v = new THREE.Vector3(0, 1.48, 0.11);
    this.root.localToWorld(v);
    return v;
  }

  public getMouthWorldPos(): THREE.Vector3 {
    const headBone = this.bones.get('Head');
    if (headBone) {
      const v = new THREE.Vector3(0, 0.02, 0.12);
      headBone.localToWorld(v);
      return v;
    }
    const v = new THREE.Vector3(0, 1.54, 0.12);
    this.root.localToWorld(v);
    return v;
  }

  public getAnimState(): FighterAnimState {
    return this.animState;
  }

  public hasPendingImpact(): boolean {
    return Boolean(this.pendingImpactCallback) && !this.impactFired;
  }

  /**
   * Zero-twist chained limb solver calibrated to fighter_base.glb's exact Blender bind pose!
   * Swings each bone along the shortest arc from its rest orientation inside the CURRENT rotated parent,
   * eliminating the 100°+ candy-wrapper axial twist at shoulders, elbows, hips, and knees.
   */
  private aimChainBone(
    boneName: string,
    parentCharQuat: THREE.Quaternion,
    desiredCharDir: THREE.Vector3,
    blendAlpha: number,
    outCharQuat?: THREE.Quaternion
  ): void {
    const bone = this.bones.get(boneName);
    const rest = this.restQuats.get(boneName);
    if (!bone || !rest) return;
    tmpRestCharQ.copy(parentCharQuat).multiply(rest);
    tmpRestDir.copy(BONE_AXIS).applyQuaternion(tmpRestCharQ).normalize();
    if (tmpRestDir.dot(desiredCharDir) < -0.999) {
      tmpSwingQ.setFromAxisAngle(FALLBACK_AXIS, Math.PI);
    } else {
      tmpSwingQ.setFromUnitVectors(tmpRestDir, desiredCharDir);
    }
    tmpTargetQ.copy(tmpSwingQ).multiply(tmpRestCharQ);
    tmpInvQ.copy(parentCharQuat).invert();
    tmpLocalQ.copy(tmpInvQ).multiply(tmpTargetQ);
    bone.quaternion.slerp(tmpLocalQ, blendAlpha);
    if (outCharQuat) outCharQuat.copy(parentCharQuat).multiply(bone.quaternion);
  }

  /**
   * Exact 2-bone analytical leg IK (Law of Cosines) so planted shoes stay 100% locked onto the asphalt
   * at every crouch depth, weight shift, and punch step-in with anatomically exact knee tracking over the toes!
   */
  private solveGroundedLegIK(
    sideSign: 1 | -1,
    hipY: number,
    hipZ: number,
    hipsYaw: number,
    footX: number,
    footZ: number,
    footYaw: number,
    footLiftY: number,
    outThigh: [number, number, number],
    outShin: [number, number, number]
  ): void {
    // Rotate hip socket accurately with pelvis yaw (+Y rotation moves +X toward -Z)
    const sockX = sideSign * 0.112 * Math.cos(hipsYaw);
    const sockZ = hipZ - sideSign * 0.112 * Math.sin(hipsYaw);
    ikHip.set(sockX, hipY - 0.02, sockZ);
    ikAnkle.set(footX, ANKLE_GROUND_Y + Math.max(0, footLiftY), footZ);

    ikDiff.subVectors(ikAnkle, ikHip);
    const maxReach = L_THIGH + L_SHIN - 0.006;
    const d = THREE.MathUtils.clamp(ikDiff.length(), 0.24, maxReach);
    ikU.copy(ikDiff).normalize();

    const cosAlpha = THREE.MathUtils.clamp(
      (L_THIGH * L_THIGH + d * d - L_SHIN * L_SHIN) / (2 * L_THIGH * d),
      -1,
      1
    );
    const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

    // Knee tracks cleanly over each foot's toe direction (zero knock-knee / inward bow!)
    const poleYaw = footYaw * 0.72 + sideSign * 0.08;
    ikPole.set(Math.sin(poleYaw), 0, Math.cos(poleYaw));
    ikFwd.copy(ikPole).addScaledVector(ikU, -ikPole.dot(ikU));
    if (ikFwd.lengthSq() < 1e-5) ikFwd.set(0, 0, 1);
    else ikFwd.normalize();

    ikKnee
      .copy(ikHip)
      .addScaledVector(ikU, L_THIGH * cosAlpha)
      .addScaledVector(ikFwd, L_THIGH * sinAlpha);

    tmpDir.subVectors(ikKnee, ikHip).normalize();
    outThigh[0] = tmpDir.x;
    outThigh[1] = tmpDir.y;
    outThigh[2] = tmpDir.z;

    tmpDir.subVectors(ikAnkle, ikKnee).normalize();
    outShin[0] = tmpDir.x;
    outShin[1] = tmpDir.y;
    outShin[2] = tmpDir.z;
  }

  /** Keeps planted feet level & flat on the asphalt instead of tilting awkwardly with shin angle. */
  private levelFootBone(
    boneName: string,
    shinCharQuat: THREE.Quaternion,
    footYaw: number,
    heelLiftPitch: number,
    blendAlpha: number
  ): void {
    const bone = this.bones.get(boneName);
    const rest = this.restQuats.get(boneName);
    if (!bone || !rest) return;
    // In rest pose: ShinCharQ = REST_LEG_QUAT, FootCharQ = REST_LEG_QUAT * rest
    tmpEuler.set(heelLiftPitch, footYaw, 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpFootFlatQ.copy(tmpQuat).multiply(REST_LEG_QUAT).multiply(rest);
    tmpInvQ.copy(shinCharQuat).invert();
    tmpLocalQ.copy(tmpInvQ).multiply(tmpFootFlatQ);
    bone.quaternion.slerp(tmpLocalQ, blendAlpha);
  }

  private setRelativeBone(
    boneName: string,
    parentCharQuat: THREE.Quaternion,
    rx: number,
    ry: number,
    rz: number,
    blendAlpha: number,
    outCharQuat: THREE.Quaternion
  ): void {
    const bone = this.bones.get(boneName);
    const rest = this.restQuats.get(boneName);
    if (!bone || !rest) {
      outCharQuat.copy(parentCharQuat);
      return;
    }
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpLocalQ.copy(rest).multiply(tmpQuat);
    bone.quaternion.slerp(tmpLocalQ, blendAlpha);
    outCharQuat.copy(parentCharQuat).multiply(bone.quaternion);
  }

  public update(dt: number): void {
    const breathRate = 2.6 + this.fatigueLevel * 3.4;
    this.idleClock += dt;
    this.animTime += dt;

    const isKo = isKoAnimState(this.animState);
    const isVictory = isVictoryAnimState(this.animState);
    const isTelegraph = this.animState === 'telegraph' || this.animState === 'telegraph_low';
    const strikeSpec = STRIKE_SPECS[this.animState];
    const isStrike = Boolean(strikeSpec);

    const t = Math.min(1, this.animTime / Math.max(0.01, this.animDuration));

    // Kinetic footwork position curve:
    // Strikes drive cleanly into exact physical contact by impactT, hold briefly through contact, then spring back!
    if (isStrike) {
      const impT = this.activeImpactT;
      let stepCurve = 0;
      if (t <= impT) {
        stepCurve = easeOutCubic(t / Math.max(0.05, impT));
      } else if (t <= impT + 0.16) {
        stepCurve = 1.0 + Math.sin(((t - impT) / 0.16) * Math.PI) * 0.04;
      } else {
        stepCurve = 1 - smooth01((t - impT - 0.16) / Math.max(0.05, 1 - impT - 0.16));
      }
      const desiredLunge = this.strikeStepX * stepCurve;
      const posAlpha = 1 - Math.exp(-32.0 * dt);
      this.lungeOffset = THREE.MathUtils.lerp(this.lungeOffset, desiredLunge, posAlpha);
    } else {
      const lungeRate =
        this.animState === 'ko_skid'
          ? 9.0
          : this.animState === 'ko_launch'
            ? 6.4
            : isKo
              ? 5.2
              : this.animState === 'idle'
                ? 8.5
                : 18.0;
      const posAlpha = 1 - Math.exp(-lungeRate * dt);
      this.lungeOffset = THREE.MathUtils.lerp(this.lungeOffset, this.targetLunge, posAlpha);
    }
    this.root.position.x = this.baseX + this.lungeOffset;

    if (this.vipAura) {
      const auraIntensity = !this.showAura
        ? 0
        : isKo
          ? 0.12
          : isVictory
            ? 1.35
            : isStrike
              ? 1.25
              : 1.0;
      this.vipAura.update(dt, auraIntensity);
      if (this.vipBaseEmissiveIntensity > 0) {
        const glowPulse = this.showAura
          ? this.vipBaseEmissiveIntensity *
            (0.86 + Math.sin(this.idleClock * 4.4) * 0.18) *
            Math.min(1.25, auraIntensity)
          : 0;
        this.torsoMat.emissiveIntensity = glowPulse;
        this.sleeveMat.emissiveIntensity = glowPulse;
        this.pantsMat.emissiveIntensity = glowPulse * 0.85;
        this.gm.coat.emissiveIntensity = glowPulse;
        this.gm.glove.emissiveIntensity = glowPulse * 1.1;
        if (this.currentCostume.extras.fullGoldBody) {
          this.skinMat.emissiveIntensity = glowPulse * 1.12;
        }
      }
    }

    if (this.catTailGroup) {
      const wagSpeed = isStrike ? 13.0 : isVictory ? 10.5 : 3.4;
      const wagAmp = isStrike ? 0.38 : isVictory ? 0.34 : 0.16;
      this.catTailGroup.rotation.y = Math.sin(this.idleClock * wagSpeed) * wagAmp;
      this.catTailGroup.rotation.x = Math.cos(this.idleClock * (wagSpeed * 0.5)) * 0.06;
    }

    if (!this.glbLoaded) {
      if (isStrike && !this.impactFired && t >= this.activeImpactT) {
        this.impactFired = true;
        const cb = this.pendingImpactCallback;
        this.pendingImpactCallback = null;
        cb?.(this.getImpactPointWorld());
      }
      return;
    }

    // Smooth martial-arts envelope synced directly to `impactT`:
    // wind (0 .. impactT*0.48) -> explosive drive peaking RIGHT AT impactT -> smooth elastic follow-through!
    const impT = this.activeImpactT;
    const windEnd = impT * 0.52;
    const wind = t < windEnd ? Math.sin((t / Math.max(0.01, windEnd)) * Math.PI) : 0;
    let strike = 0;
    if (t >= windEnd * 0.45 && t <= impT) {
      strike = easeOutCubic((t - windEnd * 0.45) / Math.max(0.01, impT - windEnd * 0.45));
    } else if (t > impT && t <= impT + 0.14) {
      strike = 1.0; // crisp impact hold so the fist stays visibly planted on target during hitstop!
    } else if (t > impT + 0.14) {
      strike = 1 - smooth01((t - impT - 0.14) / Math.max(0.01, 1 - impT - 0.14));
    }
    const snap = Math.sin(t * Math.PI);

    // =========================================================================
    // 6 ACTIVE, REALISTIC FIGHTING-GAME IDLE ANIMATIONS (2-Bone Leg IK + Feints!)
    // =========================================================================
    const tClk = this.idleClock;
    const breath = Math.sin(tClk * breathRate);
    // Periodic active combat micro-feint every ~3.8s (jab feint / glove tap / neck roll / kick chamber)
    const flairCycle = tClk % 3.8;
    const microFlair =
      flairCycle > 2.75 && flairCycle < 3.45
        ? Math.sin(((flairCycle - 2.75) / 0.7) * Math.PI)
        : 0;
    // Secondary double-pulse for glove taps / quick double-feints
    const doubleTap =
      flairCycle > 2.75 && flairCycle < 3.55
        ? Math.abs(Math.sin(((flairCycle - 2.75) / 0.4) * Math.PI))
        : 0;

    const hipsBone = this.bones.get('Hips');
    let targetHipY = this.restHipsPos.y - 0.042;
    let targetHipZ = this.restHipsPos.z - 0.03;

    // Right-handed +Y rotation: NEGATIVE yaw turns LEFT (+X) forward (+Z) and RIGHT (-X) back (-Z) (Orthodox stance!)
    let hipsRx = 0.04;
    let hipsRy = -0.24;
    let hipsRz = 0;
    let spineRx = 0.08 + breath * (0.022 + this.fatigueLevel * 0.028);
    let spineRy = 0.08;
    let spineRz = 0;
    let chestRx = 0.04 + breath * 0.018;
    let chestRy = 0.05;
    let chestRz = 0;
    let headRx = -0.04;
    let headRy = -(hipsRy + spineRy + chestRy) * 0.88;
    let headRz = 0;

    let uaL: [number, number, number] = [0.22, -0.58, 0.78];
    let faL: [number, number, number] = [-0.26, 0.82, 0.51];
    let uaR: [number, number, number] = [-0.24, -0.64, 0.72];
    let faR: [number, number, number] = [0.3, 0.85, 0.44];

    // Grounded 2-bone IK foot targets in character space (+Z forward, +X left, -X right)
    // Negative footRYaw turns rear right foot cleanly OUTWARD to the right (never pigeon-toed!)
    let useLeftLegIK = true;
    let useRightLegIK = true;
    let footLX = 0.15;
    let footLZ = 0.17;
    let footLLift = 0;
    let footRX = -0.16;
    let footRZ = -0.14;
    let footRLift = 0;
    let footLYaw = 0.05;
    let footRYaw = -0.34;
    let footLPitch = 0;
    let footRPitch = 0;

    let thL: [number, number, number] = [0.04, -0.92, 0.38];
    let shL: [number, number, number] = [0.02, -0.99, -0.1];
    let thR: [number, number, number] = [-0.04, -0.94, -0.32];
    let shR: [number, number, number] = [-0.02, -0.98, -0.18];

    if (this.stance === 'boxer') {
      // PRO BOXER: energetic pendulum bounce, peek-a-boo head slip & weave, active footwork & jab-feint/glove-tap!
      const spd = 3.4 + this.fatigueLevel * 0.7;
      const w = Math.sin(tClk * spd);
      const wLag = Math.sin(tClk * spd - 0.38);
      const weave = Math.cos(tClk * (spd * 0.5));
      const bob = Math.abs(Math.sin(tClk * spd));
      targetHipY = this.restHipsPos.y - 0.068 + bob * 0.036;
      targetHipZ = this.restHipsPos.z - 0.025 + w * 0.072;
      hipsRy = -0.28 - w * 0.11;
      hipsRz = weave * 0.055;
      spineRx = 0.13 + (1 - bob) * 0.06 + microFlair * 0.05;
      spineRy = 0.12 + wLag * 0.14 - microFlair * 0.16;
      spineRz = weave * 0.13;
      chestRy = 0.06 + wLag * 0.09 - microFlair * 0.12;
      chestRz = weave * 0.06;
      headRx = 0.07 - (1 - bob) * 0.04; // chin tucked cleanly behind lead shoulder!
      headRy = -(hipsRy + spineRy + chestRy) * 0.92;
      headRz = -weave * 0.11;
      // High tight peek-a-boo gloves bobbing + quick sharp lead jab-feint!
      uaL = [
        0.16 + weave * 0.09 - microFlair * 0.12,
        -0.5 + bob * 0.09 + microFlair * 0.38,
        0.82 + microFlair * 0.16,
      ];
      faL = [-0.32 + microFlair * 0.28, 0.86 - microFlair * 0.56, 0.38 + microFlair * 0.55];
      uaR = [-0.2 + weave * 0.09, -0.58 - bob * 0.06 + doubleTap * 0.08, 0.76];
      faR = [0.36 + doubleTap * 0.08, 0.88, 0.3];
      footLX = 0.15;
      footLZ = 0.18 + Math.max(0, -w) * 0.025;
      footLYaw = -0.06;
      footRX = -0.16;
      footRZ = -0.15 - Math.max(0, w) * 0.02;
      footRYaw = -0.34;
      footLLift = Math.max(0, -w) * 0.024;
      footLPitch = -footLLift * 5.0;
      footRLift = Math.max(0, w) * 0.036;
      footRPitch = footRLift * 6.5;
    } else if (this.stance === 'silat') {
      // PENCAK SILAT: deep athletic kuda-kuda, fluid figure-8 "bunga silat" hand choreography & agile weight-glide!
      const flow = Math.sin(tClk * 2.15);
      const flow2 = Math.cos(tClk * 2.15);
      const flowLag = Math.sin(tClk * 2.15 - 0.48);
      const wristFlick = Math.sin(tClk * 4.3);
      targetHipY = this.restHipsPos.y - 0.095 + Math.abs(flow) * 0.028;
      targetHipZ = this.restHipsPos.z - 0.03 + flow * 0.078;
      hipsRy = -0.36 - flow * 0.13;
      hipsRz = flow2 * 0.045;
      spineRx = 0.15 + breath * 0.024 + microFlair * 0.04;
      spineRy = 0.16 + flowLag * 0.16 + microFlair * 0.14;
      spineRz = -flowLag * 0.09;
      chestRy = 0.08 + flow2 * 0.1;
      headRx = -0.05;
      headRy = -(hipsRy + spineRy + chestRy) * 0.94;
      headRz = flowLag * 0.06;
      // Hypnotic figure-8 Bunga Silat lead hand + coiled solar-plexus rear parry hand!
      uaL = [
        0.2 + flow2 * 0.18,
        -0.36 + flow * 0.16 + microFlair * 0.14,
        0.86 + Math.abs(flow) * 0.08,
      ];
      faL = [
        -0.18 + flow2 * 0.24 + wristFlick * 0.08,
        0.58 + flow * 0.22 + microFlair * 0.16,
        0.74 - Math.abs(flow2) * 0.12,
      ];
      uaR = [-0.34 - flow * 0.08, -0.7 + flow2 * 0.1, 0.6 + microFlair * 0.14];
      faR = [0.56 - flow * 0.14, 0.36 + flow2 * 0.18 + microFlair * 0.2, 0.74];
      footLX = 0.19;
      footLZ = 0.21 + Math.max(0, flow) * 0.04;
      footLYaw = 0.12 + flow * 0.08;
      footLLift = Math.max(0, flow) * 0.022;
      footRX = -0.2;
      footRZ = -0.17;
      footRYaw = -0.44;
      footRLift = Math.max(0, -flow) * 0.028;
      footRPitch = footRLift * 6.0;
    } else if (this.stance === 'brawler') {
      // STREET BRAWLER: swaggering Crows Zero / Tekken preman — bold shoulder roll, weight rock, neck crack & fist pump!
      const rock = Math.sin(tClk * 2.25);
      const rockLag = Math.sin(tClk * 2.25 - 0.42);
      const roll = Math.cos(tClk * 2.25);
      targetHipY = this.restHipsPos.y - 0.05 + Math.abs(rock) * 0.026;
      targetHipZ = this.restHipsPos.z - 0.02 + rock * 0.075;
      hipsRy = -0.22 - rock * 0.12;
      hipsRz = rock * 0.05;
      spineRx = 0.05 + breath * 0.028 - microFlair * 0.06;
      spineRy = 0.1 + rockLag * 0.18;
      spineRz = rockLag * 0.11 + microFlair * 0.08;
      chestRx = -0.04 - microFlair * 0.05;
      chestRy = roll * 0.12;
      headRx = -0.06 - microFlair * 0.08;
      headRy = -(hipsRy + spineRy + chestRy) * 0.9 - microFlair * 0.18;
      headRz = -rockLag * 0.08 + microFlair * 0.18; // swaggering head-tilt taunt!
      // Heavy loose fists swinging in counter-rhythm + cocky glove-clack / beckon!
      uaL = [0.28 + roll * 0.08, -0.66 + rockLag * 0.12 + microFlair * 0.18, 0.66 + microFlair * 0.14];
      faL = [-0.22 + doubleTap * 0.12, 0.5 + rockLag * 0.14 + microFlair * 0.24, 0.8];
      uaR = [-0.36 + roll * 0.08, -0.74 - rockLag * 0.1 + doubleTap * 0.14, 0.52 + doubleTap * 0.14];
      faR = [0.26 - doubleTap * 0.14, 0.42 - rockLag * 0.12 + doubleTap * 0.24, 0.86];
      footLX = 0.16;
      footLZ = 0.17;
      footLYaw = 0.1;
      footLLift = Math.max(0, -rock) * 0.022;
      footRX = -0.18;
      footRZ = -0.14;
      footRYaw = -0.3;
      footRLift = Math.max(0, rock) * 0.026;
      footRPitch = footRLift * 6.0;
    } else if (this.stance === 'muaythai') {
      // MUAY THAI (Nak Muay): authentic high knee-check march (shin raised clearly to waist height!) + pumping high guard!
      const marchRate = 2.65;
      const sway = Math.sin(tClk * marchRate);
      const swayLag = Math.sin(tClk * marchRate - 0.35);
      const tapPhase = (tClk * 1.38) % 1.45;
      const tap = tapPhase < 0.62 ? Math.sin((tapPhase / 0.62) * Math.PI) : 0;
      const tapEase = Math.pow(tap, 0.85);
      const bounce = Math.abs(Math.cos(tClk * marchRate));
      targetHipY = this.restHipsPos.y - 0.04 + bounce * 0.028 + tapEase * 0.018;
      targetHipZ = this.restHipsPos.z - 0.028 + sway * 0.052 - tapEase * 0.035;
      hipsRy = -0.18 - sway * 0.09 - tapEase * 0.08;
      hipsRz = -tapEase * 0.09;
      spineRx = 0.04 + breath * 0.022 - tapEase * 0.08;
      spineRy = 0.08 + swayLag * 0.11;
      spineRz = swayLag * 0.085 + tapEase * 0.1;
      chestRy = swayLag * 0.08;
      headRy = -(hipsRy + spineRy + chestRy) * 0.9;
      headRz = -swayLag * 0.06 - tapEase * 0.05;
      // High Nak Muay long-guard pumping rhythmically in sync with the high knee-check!
      uaL = [0.2 + sway * 0.07, -0.24 + sway * 0.13 + tapEase * 0.12, 0.92];
      faL = [-0.14 + microFlair * 0.1, 0.76 - swayLag * 0.12 + microFlair * 0.1, 0.62];
      uaR = [-0.2 + sway * 0.07, -0.32 - sway * 0.13, 0.9];
      faR = [0.16 - microFlair * 0.1, 0.8 + swayLag * 0.12, 0.56];
      footLX = 0.16 + tapEase * 0.05;
      footLZ = 0.18 + tapEase * 0.12;
      footLYaw = 0.06 + tapEase * 0.18;
      footLLift = tapEase * 0.36; // unmistakable authentic Nak Muay high knee-check lift!
      footLPitch = -tapEase * 0.65;
      footRX = -0.16;
      footRZ = -0.14;
      footRYaw = -0.28;
      footRLift = (1 - tapEase) * Math.max(0, sway) * 0.035;
      footRPitch = footRLift * 6.5;
    } else if (this.stance === 'karate') {
      // KARATE MASTER (Ryu / Jin): explosive coiled bounce, sharp breathing & crisp probing karate feint!
      const spd = 3.1;
      const pulse = Math.sin(tClk * spd);
      const pulseLag = Math.sin(tClk * spd - 0.32);
      const bounce = Math.pow(0.5 + 0.5 * Math.sin(tClk * (spd * 2)), 1.5);
      targetHipY = this.restHipsPos.y - 0.08 + bounce * 0.032;
      targetHipZ = this.restHipsPos.z - 0.03 + pulse * 0.056 + microFlair * 0.04;
      hipsRy = -0.32 - pulse * 0.08 - microFlair * 0.12;
      spineRx = 0.1 + breath * 0.02 + microFlair * 0.06;
      spineRy = 0.14 + pulseLag * 0.1 - microFlair * 0.18;
      spineRz = pulseLag * 0.055;
      chestRy = 0.06 - microFlair * 0.12;
      headRy = -(hipsRy + spineRy + chestRy) * 0.94;
      // Disciplined probing lead fist that snaps out in a crisp karate feint, rear fist coiled tight at ribs!
      uaL = [
        0.15 - microFlair * 0.08,
        -0.4 + bounce * 0.08 + microFlair * 0.34,
        0.88 + microFlair * 0.11,
      ];
      faL = [-0.14 + microFlair * 0.14, 0.62 - microFlair * 0.44, 0.76 + microFlair * 0.22];
      uaR = [-0.34 - microFlair * 0.06, -0.74 + bounce * 0.04, 0.24 - microFlair * 0.12];
      faR = [0.24, 0.26 + pulse * 0.08 + microFlair * 0.12, 0.92];
      footLX = 0.18;
      footLZ = 0.2 + microFlair * 0.035;
      footLYaw = 0.06;
      footRX = -0.19;
      footRZ = -0.16;
      footRYaw = -0.4;
      footRLift = Math.max(0, pulse) * 0.024 + microFlair * 0.02;
      footRPitch = footRLift * 6.0;
    } else if (this.stance === 'kickboxer') {
      // KICKBOXER / TAEKWONDO (Hwoarang): high-tempo springy split-step + dramatic high lead-leg chamber feint!
      const spd = 3.85;
      const shift = Math.sin(tClk * spd);
      const shiftLag = Math.sin(tClk * spd - 0.3);
      const bounce = Math.abs(Math.sin(tClk * spd));
      const kickCycle = tClk % 2.8;
      const kickFeint =
        kickCycle > 1.85 && kickCycle < 2.55
          ? Math.sin(((kickCycle - 1.85) / 0.7) * Math.PI)
          : 0;
      const kf = Math.pow(kickFeint, 0.82);
      targetHipY = this.restHipsPos.y - 0.062 + bounce * 0.046 + kf * 0.024;
      targetHipZ = this.restHipsPos.z - 0.025 + shift * 0.08 - kf * 0.04;
      hipsRy = -0.42 - shift * 0.11 - kf * 0.12;
      hipsRz = -kf * 0.14;
      spineRx = 0.07 + (1 - bounce) * 0.04 - kf * 0.1;
      spineRy = 0.18 + shiftLag * 0.13;
      spineRz = shiftLag * 0.08 + kf * 0.14;
      chestRy = 0.08 + shiftLag * 0.08;
      headRy = -(hipsRy + spineRy + chestRy) * 0.94;
      headRz = -shiftLag * 0.06 - kf * 0.08;
      // Snappy pumping kickboxer arms counter-balancing the rapid hops & high kick chamber!
      uaL = [0.22 + shiftLag * 0.08 + kf * 0.14, -0.56 + bounce * 0.14, 0.74 + shift * 0.08];
      faL = [-0.2 + shift * 0.1, 0.5 + bounce * 0.14, 0.84];
      uaR = [-0.24 + shiftLag * 0.08 - kf * 0.12, -0.46 + bounce * 0.12, 0.82 - shift * 0.06];
      faR = [0.34 - shift * 0.08, 0.84 - bounce * 0.08, 0.42];
      footLX = 0.16 + kf * 0.06;
      footLZ = 0.2 + shift * 0.036 + kf * 0.15;
      footLYaw = -0.06 + kf * 0.26;
      footRX = -0.17;
      footRZ = -0.16 - shift * 0.028;
      footRYaw = -0.46;
      // Visible springy footwork hops + HIGH waist-level Taekwondo chamber feint every 2.8s!
      footLLift = Math.max(Math.max(0, -shift) * 0.1, kf * 0.4);
      footLPitch = kf > 0.05 ? -kf * 0.72 : -footLLift * 4.5;
      footRLift = (1 - kf) * Math.max(0, shift) * 0.105;
      footRPitch = footRLift * 5.2;
    } else if (this.stance === 'wingchun') {
      // WING CHUN (Ip Man): tall, ramrod-straight upright spine, tucked pelvis, centerline Man Sau + Wu Sau & 3-hit Chain Punch!
      const flow = Math.sin(tClk * 2.5);
      const flow2 = Math.cos(tClk * 2.5);
      // Lightning 3-beat alternating Ip Man Chain Punch (Yat Ji Kuen) burst every 3.8s!
      const chainActive = flairCycle > 2.55 && flairCycle < 3.45;
      const chainPhase = chainActive ? (flairCycle - 2.55) / 0.9 : 0; // 0..1 across 3 rapid punches
      const beatIdx = Math.floor(chainPhase * 3); // 0=L, 1=R, 2=L
      const beatPulse = chainActive ? Math.sin(((chainPhase * 3) % 1) * Math.PI) : 0;
      const chainL = chainActive && (beatIdx === 0 || beatIdx === 2) ? beatPulse : 0;
      const chainR = chainActive && beatIdx === 1 ? beatPulse : 0;

      // Tall poised stance (only slight rooted knee bend — body stays vertically stacked & upright!)
      targetHipY = this.restHipsPos.y - 0.024 + Math.abs(flow) * 0.008;
      targetHipZ = this.restHipsPos.z - 0.005 + flow * 0.014 + (chainL + chainR) * 0.012;
      hipsRx = -0.025; // tucked pelvis (flat lower back, never hunched!)
      hipsRy = -0.1 - flow * 0.03 - chainL * 0.06 + chainR * 0.06;
      spineRx = -0.03 + breath * 0.008; // straight vertical spine, calm like Ip Man even during chain punches
      spineRy = 0.04 + flow2 * 0.035 - chainL * 0.08 + chainR * 0.08;
      chestRx = -0.03 + breath * 0.008; // proud open upright chest, shoulders relaxed
      chestRy = 0.03 - chainL * 0.06 + chainR * 0.06;
      headRx = 0.04; // level, composed gaze straight ahead
      headRy = -(hipsRy + spineRy + chestRy) * 0.94;

      // Classic Ip Man Man Sau (lead left high centerline) & Wu Sau (guarding right at chest centerline) + Chain Punch bursts!
      uaL = [
        THREE.MathUtils.lerp(0.1 + flow2 * 0.035, 0.03, chainL),
        THREE.MathUtils.lerp(-0.28 + flow * 0.06, 0.1, chainL),
        THREE.MathUtils.lerp(0.95, 0.99, chainL),
      ];
      faL = [
        THREE.MathUtils.lerp(-0.22 - flow2 * 0.07, -0.03, chainL),
        THREE.MathUtils.lerp(0.68 + flow * 0.08, 0.12, chainL),
        THREE.MathUtils.lerp(0.7, 0.99, chainL),
      ];
      uaR = [
        THREE.MathUtils.lerp(-0.22 - flow2 * 0.035, -0.03, chainR),
        THREE.MathUtils.lerp(-0.56 - flow * 0.05, 0.1, chainR),
        THREE.MathUtils.lerp(0.8, 0.99, chainR),
      ];
      faR = [
        THREE.MathUtils.lerp(0.42 + flow2 * 0.07, 0.03, chainR),
        THREE.MathUtils.lerp(0.58 - flow * 0.07, 0.12, chainR),
        THREE.MathUtils.lerp(0.69, 0.99, chainR),
      ];

      // Compact, upright Yee Jee Kim Yeung Ma footwork directly beneath the spine
      footLX = 0.145;
      footLZ = 0.13;
      footLYaw = -0.15;
      footRX = -0.145;
      footRZ = -0.11;
      footRYaw = -0.12;
    }

    // Helper: realistic punch step-in footwork via grounded 2-bone IK (lead foot steps forward, rear heel pivots!)
    const applyStepInLegs = (driveAmt: number, deep = 1.0) => {
      footLZ += driveAmt * 0.14 * deep;
      footRZ -= driveAmt * 0.08 * deep;
      footRLift = driveAmt * 0.03 * deep;
      footRPitch = driveAmt * 0.3 * deep;
    };

    this.contactShadow.scale.setScalar(1.0);
    this.contactShadow.position.x = 0;
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78;

    const dir = this.side === 'left' ? 1 : -1;

    switch (this.animState) {
      case 'jab':
        hipsRy += wind * 0.16 - strike * 0.32;
        spineRy += wind * 0.22 - strike * 0.52;
        chestRy += wind * 0.14 - strike * 0.34;
        spineRx += strike * 0.15;
        targetHipY -= strike * 0.045;
        targetHipZ += strike * 0.09;
        applyStepInLegs(strike, 0.75);
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.0, strike),
          THREE.MathUtils.lerp(-0.6, 0.12, strike),
          THREE.MathUtils.lerp(0.76, 0.99, strike),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.02, strike),
          THREE.MathUtils.lerp(0.82, 0.1, strike),
          THREE.MathUtils.lerp(0.52, 0.99, strike),
        ];
        // Right hand stays glued tight to chin!
        uaR = [-0.24, -0.64, 0.72];
        faR = [0.36, 0.86, 0.38];
        break;

      case 'cross':
        // Full kinetic hip-to-shoulder torque straight right (+Ry drives right shoulder forward!)
        hipsRy += -wind * 0.24 + strike * 0.64;
        spineRy += -wind * 0.3 + strike * 0.72;
        chestRy += -wind * 0.2 + strike * 0.48;
        spineRx += strike * 0.2;
        targetHipY -= wind * 0.045 + strike * 0.065;
        targetHipZ += strike * 0.12;
        applyStepInLegs(strike, 1.0);
        uaR = [
          THREE.MathUtils.lerp(-0.26, wind > strike ? -0.56 : 0.02, Math.max(wind, strike)),
          THREE.MathUtils.lerp(-0.66, 0.14, strike),
          THREE.MathUtils.lerp(0.7, wind > strike ? 0.18 : 0.99, Math.max(wind, strike)),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.02, strike),
          THREE.MathUtils.lerp(0.85, 0.12, strike),
          THREE.MathUtils.lerp(0.44, 0.99, strike),
        ];
        // Lead hand snaps back to protect jaw
        uaL = [0.34, -0.72, 0.56];
        faL = [-0.28, 0.88, 0.38];
        break;

      case 'uppercut': {
        const dip = wind;
        hipsRy += -dip * 0.28 + strike * 0.64;
        spineRy += -dip * 0.26 + strike * 0.54;
        spineRx += dip * 0.26 - strike * 0.2;
        chestRx -= strike * 0.16;
        targetHipY += -dip * 0.12 + strike * 0.09;
        targetHipZ += strike * 0.1;
        applyStepInLegs(Math.max(dip * 0.7, strike), 1.0);
        uaR = [
          THREE.MathUtils.lerp(-0.26, dip > strike ? -0.34 : -0.02, Math.max(dip, strike)),
          THREE.MathUtils.lerp(-0.66, dip > strike ? -0.94 : 0.26, Math.max(dip, strike)),
          THREE.MathUtils.lerp(0.7, dip > strike ? 0.12 : 0.96, Math.max(dip, strike)),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.04, Math.max(dip, strike)),
          THREE.MathUtils.lerp(0.85, dip > strike ? 0.15 : 0.94, Math.max(dip, strike)),
          THREE.MathUtils.lerp(0.44, dip > strike ? 0.88 : 0.42, Math.max(dip, strike)),
        ];
        uaL = [0.34, -0.72, 0.54];
        faL = [-0.24, 0.88, 0.36];
        break;
      }

      case 'body_hook': {
        const dip = Math.max(wind, strike * 0.88);
        hipsRy += wind * 0.24 - strike * 0.58;
        spineRy += wind * 0.26 - strike * 0.66;
        spineRx += 0.28 * dip;
        spineRz += 0.22 * strike;
        targetHipY -= 0.12 * dip;
        targetHipZ += strike * 0.11;
        applyStepInLegs(dip, 1.05);
        uaL = [
          THREE.MathUtils.lerp(0.24, wind > strike ? 0.82 : 0.08, Math.max(wind, strike)),
          THREE.MathUtils.lerp(-0.6, -0.34, Math.max(wind, strike)),
          THREE.MathUtils.lerp(0.76, wind > strike ? 0.28 : 0.94, Math.max(wind, strike)),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.62, strike),
          THREE.MathUtils.lerp(0.82, 0.14, strike),
          THREE.MathUtils.lerp(0.52, 0.78, strike),
        ];
        uaR = [-0.32, -0.66, 0.64];
        faR = [0.26, 0.9, 0.34];
        break;
      }

      case 'front_kick': {
        useLeftLegIK = false;
        const chamber = wind;
        const active = Math.max(chamber, strike);
        spineRx -= 0.28 * strike;
        hipsRx -= 0.14 * strike;
        targetHipY += 0.04 * strike;
        thL = [
          THREE.MathUtils.lerp(0.1, 0.06, active),
          THREE.MathUtils.lerp(-0.82, chamber > strike ? 0.38 : 0.22, active),
          THREE.MathUtils.lerp(0.54, 0.96, active),
        ];
        shL = [
          THREE.MathUtils.lerp(0.06, 0.04, active),
          THREE.MathUtils.lerp(-0.97, chamber > strike ? -0.78 : 0.16, active),
          THREE.MathUtils.lerp(-0.18, chamber > strike ? -0.32 : 0.98, active),
        ];
        thR = [-0.1, -0.96, -0.18];
        shR = [-0.06, -0.98, -0.12];
        uaL = [0.46, -0.58, 0.62];
        uaR = [-0.42, -0.62, 0.62];
        break;
      }

      case 'backfist': {
        const whip = t < 0.18 ? 0 : Math.min(1, (t - 0.18) / Math.max(0.05, impT - 0.1));
        const whipEase = easeOutCubic(whip);
        const ret = t > impT + 0.18 ? smooth01((t - impT - 0.18) / Math.max(0.05, 1 - impT - 0.18)) : 0;
        const active = (1 - ret) * (t < 0.18 ? t / 0.18 : 1);

        hipsRy += wind * 0.3 - whipEase * 0.58 * (1 - ret);
        spineRy += wind * 0.42 - whipEase * 0.78 * (1 - ret);
        chestRy += wind * 0.26 - whipEase * 0.48 * (1 - ret);
        targetHipY -= 0.05 * active;
        targetHipZ += active * 0.09;
        applyStepInLegs(active, 0.85);

        const bx = THREE.MathUtils.lerp(-0.55, 0.58, whipEase);
        const bz = THREE.MathUtils.lerp(0.75, 0.84, whipEase);
        uaL = [
          THREE.MathUtils.lerp(0.24, bx, active),
          THREE.MathUtils.lerp(-0.6, 0.16, active),
          THREE.MathUtils.lerp(0.76, bz, active),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, THREE.MathUtils.lerp(-0.82, 0.48, whipEase), active),
          THREE.MathUtils.lerp(0.82, 0.14, active),
          THREE.MathUtils.lerp(0.52, THREE.MathUtils.lerp(0.45, 0.88, whipEase), active),
        ];
        break;
      }

      case 'hook': {
        const arcSweep = t < 0.18 ? 0 : Math.min(1, (t - 0.18) / Math.max(0.05, impT - 0.12));
        const arcEase = easeOutCubic(arcSweep);
        const ret = t > impT + 0.18 ? smooth01((t - impT - 0.18) / Math.max(0.05, 1 - impT - 0.18)) : 0;
        const active = (1 - ret) * (t < 0.18 ? t / 0.18 : 1);

        hipsRy += -wind * 0.36 + arcEase * 0.74 * (1 - ret);
        spineRy += -wind * 0.42 + arcEase * 0.86 * (1 - ret);
        chestRy += -wind * 0.28 + arcEase * 0.5 * (1 - ret);
        targetHipY -= wind * 0.07 + active * 0.06;
        targetHipZ += active * 0.11;
        applyStepInLegs(active, 1.0);

        const swingX = THREE.MathUtils.lerp(-0.92, 0.34, arcEase);
        const swingZ = THREE.MathUtils.lerp(0.18, 0.95, arcEase);
        uaR = [
          THREE.MathUtils.lerp(-0.26, swingX, active),
          THREE.MathUtils.lerp(-0.66, 0.08, active),
          THREE.MathUtils.lerp(0.7, swingZ, active),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(-0.15, 0.88, arcEase), active),
          THREE.MathUtils.lerp(0.85, 0.14, active),
          THREE.MathUtils.lerp(0.44, THREE.MathUtils.lerp(0.85, 0.48, arcEase), active),
        ];
        uaL = [0.34, -0.7, 0.58];
        faL = [-0.28, 0.88, 0.38];
        break;
      }

      case 'overhand': {
        const arc = t < 0.18 ? 0 : Math.min(1, (t - 0.18) / Math.max(0.05, impT - 0.1));
        const arcEase = easeOutCubic(arc);
        const ret = t > impT + 0.18 ? smooth01((t - impT - 0.18) / Math.max(0.05, 1 - impT - 0.18)) : 0;
        const active = (1 - ret) * (t < 0.18 ? t / 0.18 : 1);
        const hop = t > 0.14 && t < 0.54 ? Math.sin(((t - 0.14) / 0.4) * Math.PI) : 0;

        hipsRy += -wind * 0.4 + arcEase * 0.78 * (1 - ret);
        spineRy += -wind * 0.46 + arcEase * 0.9 * (1 - ret);
        spineRx += -wind * 0.12 + arcEase * 0.42 * (1 - ret);
        spineRz += 0.28 * arcEase * (1 - ret);
        targetHipY += -wind * 0.08 + hop * 0.14 - arcEase * 0.06 * (1 - ret);
        targetHipZ += active * 0.14;
        applyStepInLegs(active, 1.15);

        const ox = THREE.MathUtils.lerp(-0.75, 0.18, arcEase);
        const oy = THREE.MathUtils.lerp(0.78, -0.02, arcEase);
        const oz = THREE.MathUtils.lerp(-0.15, 0.98, arcEase);
        uaR = [
          THREE.MathUtils.lerp(-0.26, ox, active),
          THREE.MathUtils.lerp(-0.66, oy, active),
          THREE.MathUtils.lerp(0.7, oz, active),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(-0.25, 0.42, arcEase), active),
          THREE.MathUtils.lerp(0.85, THREE.MathUtils.lerp(0.82, -0.12, arcEase), active),
          THREE.MathUtils.lerp(0.44, THREE.MathUtils.lerp(0.42, 0.92, arcEase), active),
        ];
        uaL = [0.68, -0.48, 0.28];
        faL = [0.42, -0.35, 0.72];
        break;
      }

      case 'weapon_bonk': {
        // Comedic & heavy overhead weapon slam (Centong Bakso / Pentungan / Sarung / Mallet!)
        const active = Math.max(wind, strike);
        const chopArc = Math.min(1, Math.max(0, (t - 0.14) / 0.32));
        const chopEase = chopArc * chopArc * (3 - 2 * chopArc);
        const hop = t > 0.1 && t < 0.46 ? Math.sin(((t - 0.1) / 0.36) * Math.PI) : 0;

        hipsRy += -wind * 0.3 + strike * 0.58;
        spineRy += -wind * 0.26 + strike * 0.64;
        spineRx += -wind * 0.22 + strike * 0.34;
        chestRx += -wind * 0.14 + strike * 0.2;
        targetHipY += -wind * 0.04 + hop * 0.12 - strike * 0.07;
        targetHipZ += strike * 0.15;
        applyStepInLegs(active, 1.12);

        // Wind-up raises weapon straight above head -> slam straight forward & down!
        const wx = THREE.MathUtils.lerp(-0.22, 0.06, chopEase);
        const wy = THREE.MathUtils.lerp(0.95, -0.18, chopEase);
        const wz = THREE.MathUtils.lerp(-0.18, 0.98, chopEase);
        uaR = [
          THREE.MathUtils.lerp(-0.26, wx, active),
          THREE.MathUtils.lerp(-0.66, wy, active),
          THREE.MathUtils.lerp(0.7, wz, active),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(-0.08, 0.08, chopEase), active),
          THREE.MathUtils.lerp(0.85, THREE.MathUtils.lerp(0.92, -0.32, chopEase), active),
          THREE.MathUtils.lerp(0.44, THREE.MathUtils.lerp(-0.25, 0.94, chopEase), active),
        ];
        // Left hand balances guard / holds bowl tightly
        uaL = [0.42, -0.58, 0.68];
        faL = [-0.24, 0.78, 0.54];
        break;
      }

      case 'weapon_slash': {
        // Wide athletic forehand horizontal weapon sweep across the opponent!
        const active = Math.max(wind, strike);
        const sweep = Math.min(1, Math.max(0, (t - 0.12) / 0.34));
        const sweepEase = sweep * sweep * (3 - 2 * sweep);

        hipsRy += -wind * 0.45 + strike * 0.82;
        spineRy += -wind * 0.48 + strike * 0.88;
        chestRy += -wind * 0.28 + strike * 0.54;
        spineRx += strike * 0.18;
        targetHipY -= strike * 0.065;
        targetHipZ += strike * 0.14;
        applyStepInLegs(active, 1.08);

        // Cock weapon wide out right -> whip smoothly across centerline to left!
        const sx = THREE.MathUtils.lerp(-0.88, 0.42, sweepEase);
        const sy = THREE.MathUtils.lerp(0.18, 0.06, sweepEase);
        const sz = THREE.MathUtils.lerp(-0.18, 0.9, sweepEase);
        uaR = [
          THREE.MathUtils.lerp(-0.26, sx, active),
          THREE.MathUtils.lerp(-0.66, sy, active),
          THREE.MathUtils.lerp(0.7, sz, active),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(-0.55, 0.68, sweepEase), active),
          THREE.MathUtils.lerp(0.85, THREE.MathUtils.lerp(0.24, 0.05, sweepEase), active),
          THREE.MathUtils.lerp(0.44, THREE.MathUtils.lerp(0.15, 0.74, sweepEase), active),
        ];
        uaL = [0.46, -0.62, 0.62];
        faL = [-0.28, 0.82, 0.48];
        break;
      }

      case 'weapon_whip': {
        // Flashy spinning-torso heavy weapon finisher whip!
        const active = Math.max(wind, strike);
        const spinT = Math.min(1, Math.max(0, (t - 0.08) / 0.56));
        const spinEase = spinT * spinT * (3 - 2 * spinT);
        const hop = t > 0.1 && t < 0.55 ? Math.sin(((t - 0.1) / 0.45) * Math.PI) : 0;

        hipsRy = -0.22 + spinEase * Math.PI * 2;
        spineRy += strike * 0.65;
        spineRx += strike * 0.16;
        targetHipY += hop * 0.16 - strike * 0.04;
        targetHipZ += strike * 0.16;
        applyStepInLegs(active, 1.18);

        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.58, active),
          THREE.MathUtils.lerp(-0.66, 0.18, active),
          THREE.MathUtils.lerp(0.7, 0.8, active),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.18, active),
          THREE.MathUtils.lerp(0.85, 0.16, active),
          THREE.MathUtils.lerp(0.44, 0.96, active),
        ];
        uaL = [0.54, -0.52, 0.58];
        faL = [-0.24, 0.72, 0.62];
        break;
      }

      case 'elbow':
        hipsRy += wind * 0.2 - strike * 0.52;
        spineRy += wind * 0.28 - strike * 0.78;
        chestRy += wind * 0.18 - strike * 0.44;
        targetHipY -= strike * 0.06;
        targetHipZ += strike * 0.12;
        applyStepInLegs(strike, 1.0);
        uaL = [
          THREE.MathUtils.lerp(0.24, -0.08, strike),
          THREE.MathUtils.lerp(-0.6, 0.28, strike),
          THREE.MathUtils.lerp(0.76, 0.96, strike),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.92, strike),
          THREE.MathUtils.lerp(0.82, 0.12, strike),
          THREE.MathUtils.lerp(0.52, -0.35, strike),
        ];
        break;

      case 'knee_strike': {
        useLeftLegIK = false;
        useRightLegIK = false;
        const hop = t > 0.12 && t < 0.66 ? Math.sin(((t - 0.12) / 0.54) * Math.PI) : 0;
        const thrust = strike;
        targetHipY += -wind * 0.12 + hop * 0.28;
        targetHipZ += thrust * 0.14;
        spineRx -= 0.24 * thrust;
        hipsRx -= 0.18 * thrust;
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.16, thrust),
          THREE.MathUtils.lerp(-0.6, 0.24, wind > thrust ? wind : thrust * 0.3),
          THREE.MathUtils.lerp(0.76, 0.94, Math.max(wind, thrust)),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.1, thrust),
          THREE.MathUtils.lerp(0.82, -0.38, thrust),
          THREE.MathUtils.lerp(0.52, 0.88, thrust),
        ];
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.16, thrust),
          THREE.MathUtils.lerp(-0.66, 0.24, wind > thrust ? wind : thrust * 0.3),
          THREE.MathUtils.lerp(0.7, 0.94, Math.max(wind, thrust)),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.1, thrust),
          THREE.MathUtils.lerp(0.85, -0.38, thrust),
          THREE.MathUtils.lerp(0.44, 0.88, thrust),
        ];
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.04, thrust),
          THREE.MathUtils.lerp(-0.86, 0.52, thrust),
          THREE.MathUtils.lerp(-0.46, 0.88, thrust),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.04, thrust),
          THREE.MathUtils.lerp(-0.93, -0.68, thrust),
          THREE.MathUtils.lerp(-0.34, -0.74, thrust),
        ];
        thL = [0.08, -0.94, -0.18 * hop + 0.35 * (1 - hop)];
        shL = [0.05, -0.96, -0.25];
        this.contactShadow.scale.setScalar(1 - hop * 0.34);
        break;
      }

      case 'lowkick': {
        useRightLegIK = false;
        const chamber = wind;
        spineRz = -0.26 * strike;
        hipsRy += 0.56 * strike;
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.24, Math.max(chamber, strike)),
          THREE.MathUtils.lerp(-0.86, chamber > strike ? 0.15 : -0.12, Math.max(chamber, strike)),
          THREE.MathUtils.lerp(-0.46, 0.96, Math.max(chamber, strike)),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, 0.16, strike),
          THREE.MathUtils.lerp(-0.93, -0.14, strike),
          THREE.MathUtils.lerp(-0.34, chamber > strike ? -0.55 : 0.96, Math.max(chamber, strike)),
        ];
        break;
      }

      case 'roundhouse': {
        useRightLegIK = false;
        const chamber = wind;
        spineRz = -0.46 * Math.max(chamber * 0.6, strike);
        spineRy -= 0.52 * strike;
        targetHipY += 0.05 * strike;
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.34, Math.max(chamber, strike)),
          THREE.MathUtils.lerp(-0.86, 0.42, Math.max(chamber, strike)),
          THREE.MathUtils.lerp(-0.46, 0.86, Math.max(chamber, strike)),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, 0.24, strike),
          THREE.MathUtils.lerp(-0.93, chamber > strike ? -0.45 : 0.44, Math.max(chamber, strike)),
          THREE.MathUtils.lerp(-0.34, chamber > strike ? -0.35 : 0.9, Math.max(chamber, strike)),
        ];
        uaL = [0.55, -0.45, 0.68];
        uaR = [-0.62, -0.55, 0.45];
        break;
      }

      case 'spin_kick': {
        useLeftLegIK = false;
        useRightLegIK = false;
        const spinP = Math.min(1, t / 0.78);
        const spinEase = spinP < 0.5 ? 2 * spinP * spinP : 1 - Math.pow(-2 * spinP + 2, 2) / 2;
        const kickExtend = t > 0.2 && t < 0.66 ? Math.sin(((t - 0.2) / 0.46) * Math.PI) : 0;
        const hop = t > 0.16 && t < 0.68 ? Math.sin(((t - 0.16) / 0.52) * Math.PI) : 0;

        hipsRy = 0.36 - spinEase * Math.PI * 2;
        spineRz = -0.36 * kickExtend;
        spineRx = 0.22 * kickExtend;
        targetHipY += hop * 0.18;

        const kickAngle = hipsRy + Math.PI;
        const kx = Math.sin(kickAngle) * 0.35;
        const kz = Math.cos(kickAngle);
        thR = [
          THREE.MathUtils.lerp(-0.12, kx - 0.25, kickExtend),
          THREE.MathUtils.lerp(-0.86, 0.4, kickExtend),
          THREE.MathUtils.lerp(-0.46, Math.abs(kz) * 0.6 + 0.38, kickExtend),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, kx + 0.15, kickExtend),
          THREE.MathUtils.lerp(-0.93, 0.44, kickExtend),
          THREE.MathUtils.lerp(-0.34, 0.94, kickExtend),
        ];
        uaL = [0.65, -0.35, 0.65];
        uaR = [-0.65, -0.35, -0.65];
        this.contactShadow.scale.setScalar(1 - hop * 0.26);
        break;
      }

      case 'spinning_back_kick': {
        // Classic Taekwondo / Karate Ushiro Geri: rapid 180° back-pivot -> explosive piston heel thrust into +Z -> spin back to guard!
        useRightLegIK = false;
        const spinIn = Math.min(1, t / 0.26);
        const spinOut = t > 0.6 ? smooth01((t - 0.6) / 0.36) : 0;
        const thrust =
          t < 0.22
            ? 0
            : t <= impT + 0.14
              ? easeOutCubic(Math.min(1, (t - 0.22) / Math.max(0.05, impT - 0.22)))
              : Math.max(0, 1 - smooth01((t - impT - 0.14) / 0.24));
        const chamber = t > 0.12 && t < 0.3 ? Math.sin(((t - 0.12) / 0.18) * Math.PI) : 0;

        // Turn back cleanly to opponent (-PI) at impact, then complete full 360° spin back to stance
        hipsRy = -0.32 - easeOutCubic(spinIn) * (Math.PI - 0.32) - spinOut * Math.PI;
        spineRx = 0.36 * thrust; // counter-lean torso away from target for authentic back-kick balance
        spineRz = -0.18 * thrust;
        headRy = 0.78 * (1 - spinOut) * spinIn; // glance over right shoulder at opponent!
        targetHipY -= 0.05 * Math.max(chamber, thrust);
        targetHipZ += 0.08 * thrust;

        // Planted left pivot foot stays firmly grounded via IK
        footLZ = 0.06;
        footLX = 0.12;
        footLYaw = -0.45 * spinIn * (1 - spinOut);

        // Right leg chambers tight, then fires laser-straight backward into +Z!
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.16, Math.max(chamber, thrust)),
          THREE.MathUtils.lerp(-0.86, chamber > thrust ? -0.18 : 0.14, Math.max(chamber, thrust)),
          THREE.MathUtils.lerp(-0.46, chamber > thrust ? -0.35 : 0.97, Math.max(chamber, thrust)),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.06, Math.max(chamber, thrust)),
          THREE.MathUtils.lerp(-0.93, chamber > thrust ? -0.92 : 0.08, Math.max(chamber, thrust)),
          THREE.MathUtils.lerp(-0.34, chamber > thrust ? -0.38 : 0.99, Math.max(chamber, thrust)),
        ];
        // Compact tucked guard arms during spin
        uaL = [0.42, -0.48, -0.58 * thrust + 0.58 * (1 - thrust)];
        faL = [0.22, 0.55, -0.68 * thrust + 0.52 * (1 - thrust)];
        uaR = [-0.46, -0.45, -0.52 * thrust + 0.52 * (1 - thrust)];
        faR = [-0.18, 0.6, -0.62 * thrust + 0.44 * (1 - thrust)];
        break;
      }

      case 'spinning_elbow': {
        // Muay Thai Sok Klab: explosive 360° step-in spin driving the bent RIGHT elbow point straight across the jaw!
        const spinP = Math.min(1, t / 0.76);
        const spinEase = spinP < 0.5 ? 2 * spinP * spinP : 1 - Math.pow(-2 * spinP + 2, 2) / 2;
        const slice =
          t < 0.16
            ? 0
            : t <= impT + 0.14
              ? easeOutCubic(Math.min(1, (t - 0.16) / Math.max(0.05, impT - 0.16)))
              : Math.max(0, 1 - smooth01((t - impT - 0.14) / 0.28));

        hipsRy = -0.22 - spinEase * Math.PI * 2;
        spineRy = -0.35 * slice;
        chestRy = -0.28 * slice;
        spineRx = 0.14 * slice;
        targetHipY -= 0.07 * slice;
        targetHipZ += 0.13 * slice;
        applyStepInLegs(slice, 1.05);

        // Right upper arm drives horizontally forward at chin height; forearm folds razor-tight inward so the ELBOW leads!
        uaR = [
          THREE.MathUtils.lerp(-0.26, 0.14, slice),
          THREE.MathUtils.lerp(-0.66, 0.26, slice),
          THREE.MathUtils.lerp(0.7, 0.96, slice),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.88, slice),
          THREE.MathUtils.lerp(0.85, 0.12, slice),
          THREE.MathUtils.lerp(0.44, -0.44, slice),
        ];
        // Left arm tucked tight at chest for fast spin velocity
        uaL = [0.28, -0.68, 0.52];
        faL = [-0.45, 0.65, 0.55];
        break;
      }

      case 'spinning_backfist': {
        // Lightning-fast 360° spin whipping the back of the right fist across opponent's temple!
        const spinP = Math.min(1, t / 0.72);
        const spinEase = spinP < 0.5 ? 2 * spinP * spinP : 1 - Math.pow(-2 * spinP + 2, 2) / 2;
        const whip =
          t < 0.15
            ? 0
            : t <= impT + 0.14
              ? easeOutCubic(Math.min(1, (t - 0.15) / Math.max(0.05, impT - 0.15)))
              : Math.max(0, 1 - smooth01((t - impT - 0.14) / 0.26));

        hipsRy = -0.24 - spinEase * Math.PI * 2;
        spineRy = -0.42 * whip;
        chestRy = -0.32 * whip;
        targetHipY -= 0.05 * whip;
        targetHipZ += 0.11 * whip;
        applyStepInLegs(whip, 0.95);

        const wx = THREE.MathUtils.lerp(-0.65, 0.36, whip);
        uaR = [
          THREE.MathUtils.lerp(-0.26, wx, whip),
          THREE.MathUtils.lerp(-0.66, 0.18, whip),
          THREE.MathUtils.lerp(0.7, 0.92, whip),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(-0.5, 0.52, whip), whip),
          THREE.MathUtils.lerp(0.85, 0.16, whip),
          THREE.MathUtils.lerp(0.44, 0.86, whip),
        ];
        uaL = [0.32, -0.7, 0.56];
        faL = [-0.36, 0.78, 0.45];
        break;
      }

      case 'superman_punch': {
        // Iconic MMA/Muay Thai flying Superman Punch: fake right knee lift -> airborne kick-back torque + laser right cross!
        useLeftLegIK = false;
        useRightLegIK = false;
        const fakeLift = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) : 0;
        const fly = t > 0.14 && t < 0.72 ? Math.sin(((t - 0.14) / 0.58) * Math.PI) : 0;
        const drive = strike;

        targetHipY += -0.06 * fakeLift + fly * 0.28;
        targetHipZ += drive * 0.18;
        hipsRy += -fakeLift * 0.2 + drive * 0.68;
        spineRy += -fakeLift * 0.24 + drive * 0.76;
        spineRx += drive * 0.26;
        chestRx += drive * 0.14;

        // Right arm fires a blistering fully-extended flying cross straight into +Z!
        uaR = [
          THREE.MathUtils.lerp(-0.26, 0.06, drive),
          THREE.MathUtils.lerp(-0.66, 0.16, drive),
          THREE.MathUtils.lerp(0.7, 0.98, drive),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.04, drive),
          THREE.MathUtils.lerp(0.85, 0.14, drive),
          THREE.MathUtils.lerp(0.44, 0.99, drive),
        ];
        // Left guard tucked tightly under chin
        uaL = [0.36, -0.62, 0.56];
        faL = [-0.34, 0.82, 0.36];

        // Right leg fakes forward, then snaps straight backward (-Z) for authentic Superman torque!
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.14, Math.max(fakeLift, fly)),
          THREE.MathUtils.lerp(-0.86, fakeLift > drive ? 0.22 : -0.34, Math.max(fakeLift, fly)),
          THREE.MathUtils.lerp(-0.46, fakeLift > drive ? 0.88 : -0.92, Math.max(fakeLift, fly)),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.1, Math.max(fakeLift, fly)),
          THREE.MathUtils.lerp(-0.93, fakeLift > drive ? -0.78 : -0.52, Math.max(fakeLift, fly)),
          THREE.MathUtils.lerp(-0.34, fakeLift > drive ? -0.58 : -0.84, Math.max(fakeLift, fly)),
        ];
        // Left leg lifts off & trails cleanly in flight
        thL = [0.1, -0.88, 0.26 * (1 - fly) - 0.18 * fly];
        shL = [0.06, -0.86, -0.48 * fly - 0.16 * (1 - fly)];
        this.contactShadow.scale.setScalar(1 - fly * 0.34);
        break;
      }

      case 'axe_kick': {
        // Taekwondo / Karate Kakato Otoshi: swing right leg sky-high past head -> vicious downward heel chop!
        useRightLegIK = false;
        const riseEnd = impT * 0.62;
        const rise = t < riseEnd ? easeOutCubic(t / Math.max(0.05, riseEnd)) : 1;
        const chop =
          t < riseEnd
            ? 0
            : t <= impT + 0.14
              ? easeOutCubic(Math.min(1, (t - riseEnd) / Math.max(0.05, impT - riseEnd)))
              : Math.max(0, 1 - smooth01((t - impT - 0.14) / 0.28));
        const active = t <= impT + 0.14 ? rise : chop;

        // Torso leans back on high lift, then crunches forward to power the downward heel slam!
        spineRx = -0.32 * rise * (1 - chop) + 0.26 * chop;
        spineRz = -0.22 * active;
        hipsRy += 0.28 * active;
        targetHipY += 0.04 * rise * (1 - chop) - 0.05 * chop;
        targetHipZ += 0.08 * chop;

        // Right leg sweeps up to y=+0.94 overhead, then slams down to chest/shoulder height (+Z)!
        const legY = THREE.MathUtils.lerp(-0.86, THREE.MathUtils.lerp(0.94, 0.16, chop), active);
        const legZ = THREE.MathUtils.lerp(-0.46, THREE.MathUtils.lerp(0.32, 0.98, chop), active);
        thR = [THREE.MathUtils.lerp(-0.12, -0.18, active), legY, legZ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.1, active),
          THREE.MathUtils.lerp(-0.93, THREE.MathUtils.lerp(0.95, 0.06, chop), active),
          THREE.MathUtils.lerp(-0.34, THREE.MathUtils.lerp(0.26, 0.99, chop), active),
        ];
        // Arms counter-balance cleanly
        uaL = [0.56, -0.45, 0.58];
        faL = [-0.25, 0.72, 0.54];
        uaR = [-0.52, -0.58, 0.36];
        faR = [0.18, 0.62, 0.68];
        break;
      }

      case 'flying_knee': {
        // Explosive Tony Jaa / Muay Thai Kao Loi: crouch -> soaring high leap -> spearing right knee skyward!
        useLeftLegIK = false;
        useRightLegIK = false;
        const crouch = t < 0.16 ? Math.sin((t / 0.16) * Math.PI) : 0;
        const leap = t > 0.12 && t < 0.78 ? Math.sin(((t - 0.12) / 0.66) * Math.PI) : 0;
        const thrust = strike;

        targetHipY += -crouch * 0.16 + leap * 0.44;
        targetHipZ += thrust * 0.16;
        spineRx += crouch * 0.26 - thrust * 0.22;
        hipsRx -= 0.2 * thrust;
        hipsRy += 0.24 * thrust;

        // Right knee spears high & forward; shin folds tightly underneath
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.05, Math.max(leap, thrust)),
          THREE.MathUtils.lerp(-0.86, 0.62, Math.max(leap, thrust)),
          THREE.MathUtils.lerp(-0.46, 0.82, Math.max(leap, thrust)),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.04, Math.max(leap, thrust)),
          THREE.MathUtils.lerp(-0.93, -0.62, Math.max(leap, thrust)),
          THREE.MathUtils.lerp(-0.34, -0.78, Math.max(leap, thrust)),
        ];
        // Left launch leg tucks dynamically behind in mid-air
        thL = [0.12, -0.72 - 0.2 * (1 - leap), -0.62 * leap + 0.25 * (1 - leap)];
        shL = [0.08, -0.48 - 0.45 * (1 - leap), -0.84 * leap - 0.22 * (1 - leap)];
        // Hands swing down dramatically from high guard like Muay Thai clinch pull
        uaL = [0.24, THREE.MathUtils.lerp(-0.6, -0.25, thrust), THREE.MathUtils.lerp(0.76, 0.92, thrust)];
        faL = [-0.26, THREE.MathUtils.lerp(0.82, -0.58, thrust), THREE.MathUtils.lerp(0.52, 0.78, thrust)];
        uaR = [-0.26, THREE.MathUtils.lerp(-0.66, -0.25, thrust), THREE.MathUtils.lerp(0.7, 0.92, thrust)];
        faR = [0.3, THREE.MathUtils.lerp(0.85, -0.58, thrust), THREE.MathUtils.lerp(0.44, 0.78, thrust)];
        this.contactShadow.scale.setScalar(1 - leap * 0.44);
        (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78 - leap * 0.34;
        break;
      }

      case 'hurricane_kick': {
        // Showstopper 360° Jumping Tornado Kick: chamber left knee -> airborne 360° spin -> blazing high roundhouse whip!
        useLeftLegIK = false;
        useRightLegIK = false;
        const hop = t > 0.12 && t < 0.78 ? Math.sin(((t - 0.12) / 0.66) * Math.PI) : 0;
        const spinP = Math.min(1, t / 0.82);
        const spinEase = spinP < 0.5 ? 2 * spinP * spinP : 1 - Math.pow(-2 * spinP + 2, 2) / 2;
        const whip =
          t < 0.24
            ? 0
            : t <= impT + 0.16
              ? easeOutCubic(Math.min(1, (t - 0.24) / Math.max(0.05, impT - 0.24)))
              : Math.max(0, 1 - smooth01((t - impT - 0.16) / 0.26));

        hipsRy = -0.2 - spinEase * Math.PI * 2;
        spineRz = -0.44 * whip;
        spineRx = -0.14 * whip;
        targetHipY += hop * 0.36;
        targetHipZ += whip * 0.12;

        // Right leg whips out high & horizontal at head height!
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.32, whip),
          THREE.MathUtils.lerp(-0.86, 0.48, whip),
          THREE.MathUtils.lerp(-0.46, 0.84, whip),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, 0.18, whip),
          THREE.MathUtils.lerp(-0.93, 0.46, whip),
          THREE.MathUtils.lerp(-0.34, 0.9, whip),
        ];
        // Left knee drives up high to power the tornado spin
        thL = [0.16, THREE.MathUtils.lerp(-0.92, 0.35, hop), THREE.MathUtils.lerp(0.28, 0.85, hop)];
        shL = [0.1, THREE.MathUtils.lerp(-0.95, -0.76, hop), THREE.MathUtils.lerp(-0.22, -0.62, hop)];
        uaL = [0.68, -0.25, 0.58];
        faL = [0.22, 0.64, 0.68];
        uaR = [-0.68, -0.28, -0.52];
        faR = [-0.28, 0.58, -0.64];
        this.contactShadow.scale.setScalar(1 - hop * 0.42);
        (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78 - hop * 0.3;
        break;
      }

      case 'dragon_upper': {
        useLeftLegIK = false;
        useRightLegIK = false;
        const crouch = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) : 0;
        const leap = t > 0.16 && t < 0.78 ? Math.sin(((t - 0.16) / 0.62) * Math.PI) : 0;
        const rise = strike;

        targetHipY += -crouch * 0.16 + leap * 0.42;
        hipsRy += -crouch * 0.36 + rise * 0.82;
        spineRy += -crouch * 0.32 + rise * 0.68;
        spineRx += crouch * 0.32 - rise * 0.28;
        headRx -= rise * 0.25;

        uaR = [
          THREE.MathUtils.lerp(-0.26, crouch > rise ? -0.35 : -0.06, Math.max(crouch, rise)),
          THREE.MathUtils.lerp(-0.66, crouch > rise ? -0.92 : 0.96, Math.max(crouch, rise)),
          THREE.MathUtils.lerp(0.7, crouch > rise ? 0.15 : 0.38, Math.max(crouch, rise)),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.04, Math.max(crouch, rise)),
          THREE.MathUtils.lerp(0.85, crouch > rise ? 0.1 : 0.99, Math.max(crouch, rise)),
          THREE.MathUtils.lerp(0.44, crouch > rise ? 0.85 : 0.2, Math.max(crouch, rise)),
        ];
        uaL = [0.45, -0.78, 0.35];
        faL = [-0.25, 0.55, 0.75];
        thR = [
          THREE.MathUtils.lerp(-0.12, -0.14, leap),
          THREE.MathUtils.lerp(-0.86, 0.45, leap),
          THREE.MathUtils.lerp(-0.46, 0.88, leap),
        ];
        shR = [
          THREE.MathUtils.lerp(-0.08, -0.08, leap),
          THREE.MathUtils.lerp(-0.93, -0.85, leap),
          THREE.MathUtils.lerp(-0.34, -0.45, leap),
        ];
        thL = [0.1, -0.95, 0.15];
        shL = [0.06, -0.98, -0.12];
        this.contactShadow.scale.setScalar(1 - leap * 0.42);
        (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78 - leap * 0.32;
        break;
      }

      case 'parry':
        spineRy += -wind * 0.25 + strike * 0.62;
        targetHipY -= strike * 0.08;
        applyStepInLegs(strike, 0.85);
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.1, strike),
          THREE.MathUtils.lerp(-0.6, 0.18, strike),
          THREE.MathUtils.lerp(0.76, 0.97, strike),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.72, strike),
          THREE.MathUtils.lerp(0.82, 0.62, strike),
          THREE.MathUtils.lerp(0.52, 0.36, strike),
        ];
        break;

      case 'parry_low':
        hipsRy += -wind * 0.22 + strike * 0.54;
        spineRy += -wind * 0.2 + strike * 0.7;
        spineRx += 0.16 * strike;
        targetHipY -= 0.12 * strike;
        applyStepInLegs(strike, 0.95);
        uaR = [
          THREE.MathUtils.lerp(-0.26, 0.18, strike),
          THREE.MathUtils.lerp(-0.66, -0.1, strike),
          THREE.MathUtils.lerp(0.7, 0.96, strike),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.78, strike),
          THREE.MathUtils.lerp(0.85, 0.45, strike),
          THREE.MathUtils.lerp(0.44, 0.44, strike),
        ];
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.04, strike),
          THREE.MathUtils.lerp(-0.6, 0.12, strike),
          THREE.MathUtils.lerp(0.76, 0.98, strike),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.06, strike),
          THREE.MathUtils.lerp(0.82, 0.18, strike),
          THREE.MathUtils.lerp(0.52, 0.96, strike),
        ];
        break;

      case 'telegraph': {
        const w = Math.min(1, t * 2.0);
        const pulse = Math.sin(this.idleClock * 15) * 0.06;
        targetHipY -= 0.09 * w;
        spineRy += 0.54 * w;
        hipsRy += 0.25 * w;
        uaR = [-0.82, -0.28 + pulse, -0.48];
        faR = [-0.35, 0.76, 0.54];
        break;
      }

      case 'telegraph_low': {
        const w = Math.min(1, t * 2.2);
        const pulse = Math.sin(this.idleClock * 17) * 0.05;
        targetHipY -= 0.17 * w;
        spineRx += 0.26 * w;
        spineRy -= 0.42 * w;
        uaL = [0.68, -0.35 + pulse, 0.62];
        faL = [0.35, 0.52, 0.78];
        uaR = [-0.72, -0.58 - pulse, 0.25];
        faR = [-0.25, 0.68, 0.68];
        break;
      }

      case 'whiff':
        spineRx += 0.38 * snap;
        spineRy -= 0.42 * snap;
        spineRz += 0.22 * snap;
        targetHipY -= 0.08 * snap;
        applyStepInLegs(snap * 0.6, 0.8);
        uaR = [-0.15, -0.35, 0.92];
        faR = [0.25, -0.2, 0.94];
        uaL = [0.68, -0.58, 0.35];
        faL = [0.55, -0.35, 0.72];
        break;

      case 'hit':
        spineRx -= 0.36 * snap;
        headRx -= 0.74 * Math.sin(Math.min(1, t * 1.45) * Math.PI);
        targetHipY -= 0.05 * snap;
        uaL = [0.52, -0.42, 0.72];
        uaR = [-0.52, -0.42, 0.72];
        break;

      case 'hit_gut':
        spineRx += 0.58 * snap;
        chestRx += 0.24 * snap;
        headRx += 0.38 * snap;
        targetHipY -= 0.14 * snap;
        uaL = [0.18, -0.82, 0.54];
        faL = [-0.56, -0.32, 0.76];
        uaR = [-0.18, -0.82, 0.54];
        faR = [0.56, -0.32, 0.76];
        break;

      case 'hit_side':
        spineRy -= 0.58 * snap;
        spineRz += 0.34 * snap;
        headRy -= 0.82 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
        headRz += 0.38 * snap;
        targetHipY -= 0.06 * snap;
        uaL = [0.68, -0.3, 0.62];
        uaR = [-0.42, -0.68, 0.58];
        break;

      case 'stagger':
        spineRx -= 0.54 * snap;
        spineRz -= 0.28 * snap;
        headRx -= 0.76 * snap;
        targetHipY -= 0.07 * snap;
        uaL = [0.78, -0.22, 0.56];
        faL = [0.58, 0.44, 0.66];
        uaR = [-0.78, -0.22, 0.56];
        faR = [-0.58, 0.44, 0.66];
        break;

      case 'stagger_spin':
        hipsRy -= 0.88 * snap;
        spineRy -= 0.7 * snap;
        spineRx -= 0.32 * snap;
        spineRz += 0.28 * snap;
        headRy -= 0.64 * snap;
        targetHipY -= 0.1 * snap;
        uaL = [0.85, -0.15, 0.48];
        faL = [0.72, 0.35, 0.55];
        uaR = [-0.85, -0.18, -0.42];
        faR = [-0.75, 0.25, -0.58];
        break;

      case 'ko_launch': {
        let hipY = 0.17;
        if (t < 0.48) {
          const p = t / 0.48;
          const arc = Math.sin(p * Math.PI);
          hipY = THREE.MathUtils.lerp(this.restHipsPos.y, 0.17, p * p) + arc * 0.58;
        } else if (t < 0.74) {
          if (this.koSlamStage < 1) {
            this.koSlamStage = 1;
            this.onGroundSlam?.(this.root.position.x - dir * 0.32, 1.3);
          }
          const bp = (t - 0.48) / 0.26;
          hipY = 0.17 + Math.sin(bp * Math.PI) * 0.18;
        } else {
          if (this.koSlamStage < 2) {
            this.koSlamStage = 2;
            this.onGroundSlam?.(this.root.position.x - dir * 0.35, 0.55);
          }
          hipY = 0.17 + Math.sin(this.idleClock * 2.2) * 0.008;
        }
        const tilt = Math.min(1, t / 0.44);
        const tiltEase = easeOutCubic(tilt);
        const airborne = t < 0.48 ? Math.sin((t / 0.48) * Math.PI) : 0;

        targetHipY = hipY;
        targetHipZ = this.restHipsPos.z - 0.44 * tiltEase;
        hipsRx = -1.52 * tiltEase - airborne * 0.22;
        hipsRy = 0.2 * (1 - tiltEase);
        hipsRz = 0.16 * tiltEase;
        spineRx = -0.35 * airborne;
        headRx = -0.82 * airborne - 0.22 * tiltEase;

        uaL = [0.85, 0.45 * airborne + 0.08 * (1 - airborne), -0.35 - 0.3 * (1 - airborne)];
        faL = [0.75, 0.55 * airborne, -0.55];
        uaR = [-0.85, 0.45 * airborne + 0.08 * (1 - airborne), -0.35 - 0.3 * (1 - airborne)];
        faR = [-0.75, 0.55 * airborne, -0.55];
        thL = [0.22, 0.32 * airborne + 0.06, 0.94];
        shL = [0.18, -0.45 * airborne + 0.02, 0.94];
        thR = [-0.26, 0.42 * airborne + 0.08, 0.92];
        shR = [-0.2, -0.38 * airborne + 0.02, 0.94];

        const shadowScale = 1.0 - airborne * 0.42 + (1 - airborne) * 0.62 * tiltEase;
        this.contactShadow.scale.set(shadowScale, Math.max(0.55, 0.95 - airborne * 0.35), 1);
        this.contactShadow.position.x = -dir * 0.36 * tiltEase;
        (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78 - airborne * 0.38;
        break;
      }

      case 'ko_spin': {
        const spinT = Math.min(1, t / 0.56);
        const spinEase = 1 - Math.pow(1 - spinT, 2.2);
        const spinAngle = -spinEase * Math.PI * 1.65;
        const fallT = t < 0.22 ? 0 : Math.min(1, (t - 0.22) / 0.42);
        const fallEase = fallT * fallT;
        const bounce = t >= 0.64 && t < 0.84 ? Math.sin(((t - 0.64) / 0.2) * Math.PI) * 0.12 : 0;

        if (t >= 0.62 && this.koSlamStage < 1) {
          this.koSlamStage = 1;
          this.onGroundSlam?.(this.root.position.x - dir * 0.25, 1.2);
        } else if (t >= 0.84 && this.koSlamStage < 2) {
          this.koSlamStage = 2;
          this.onGroundSlam?.(this.root.position.x - dir * 0.25, 0.45);
        }

        const airLift = t < 0.44 ? Math.sin((t / 0.44) * Math.PI) * 0.24 : 0;
        targetHipY = THREE.MathUtils.lerp(this.restHipsPos.y, 0.18, fallEase) + airLift + bounce;
        targetHipZ = this.restHipsPos.z - 0.32 * fallEase;

        hipsRy = 0.36 + spinAngle;
        hipsRx = -1.42 * fallEase;
        hipsRz = 0.52 * fallEase;
        spineRx = -0.25 * (1 - fallEase);
        headRy = 0.65 * (1 - spinEase);

        const cs = Math.cos(hipsRy);
        const sn = Math.sin(hipsRy);
        uaL = [cs * 0.88 - sn * 0.2, 0.22 * (1 - fallEase) + 0.04, -sn * 0.88 - cs * 0.2];
        faL = [cs * 0.78 - sn * 0.45, 0.18 * (1 - fallEase), -sn * 0.78 - cs * 0.45];
        uaR = [-cs * 0.88 - sn * 0.2, 0.22 * (1 - fallEase) + 0.04, sn * 0.88 - cs * 0.2];
        faR = [-cs * 0.78 - sn * 0.45, 0.18 * (1 - fallEase), sn * 0.78 - cs * 0.45];
        thL = [sn * 0.85 + cs * 0.25, -0.35 * (1 - fallEase) + 0.12, cs * 0.85 - sn * 0.25];
        shL = [sn * 0.92 + cs * 0.15, -0.55 * (1 - fallEase) + 0.04, cs * 0.92 - sn * 0.15];
        thR = [sn * 0.8 - cs * 0.3, -0.35 * (1 - fallEase) + 0.08, cs * 0.8 + sn * 0.3];
        shR = [sn * 0.7 - cs * 0.35, -0.5 * (1 - fallEase) + 0.02, cs * 0.7 + sn * 0.35];

        this.contactShadow.scale.set(1.48, 1.08, 1);
        this.contactShadow.position.x = -dir * 0.22 * fallEase;
        break;
      }

      case 'ko_crumple': {
        if (t < 0.4) {
          const p = t / 0.4;
          const tremble = Math.sin(t * 58) * 0.03 * (1 - p * 0.4);
          targetHipY = THREE.MathUtils.lerp(this.restHipsPos.y, 0.56, p * p);
          hipsRx = 0.26 * p;
          spineRx = 0.65 * p + tremble;
          chestRx = 0.28 * p;
          headRx = 0.48 * p;
          uaL = [0.15, -0.82, 0.55];
          faL = [-0.62, -0.35, 0.72];
          uaR = [-0.15, -0.82, 0.55];
          faR = [0.62, -0.35, 0.72];
          thL = [0.16, -0.62, 0.76];
          shL = [0.12, -0.78, -0.62];
          thR = [-0.16, -0.62, 0.76];
          shR = [-0.12, -0.78, -0.62];
        } else if (t < 0.72) {
          if (this.koSlamStage < 1) {
            this.koSlamStage = 1;
            this.onGroundSlam?.(this.root.position.x, 0.62);
          }
          const p = (t - 0.4) / 0.32;
          const tilt = Math.pow(p, 2.2);
          targetHipY = THREE.MathUtils.lerp(0.54, 0.42, tilt);
          hipsRx = THREE.MathUtils.lerp(0.28, 0.62, tilt);
          spineRx = THREE.MathUtils.lerp(0.68, 0.52, tilt);
          headRx = 0.58;
          uaL = [0.22, -0.86, 0.46];
          faL = [-0.45, -0.58, 0.68];
          uaR = [-0.22, -0.86, 0.46];
          faR = [0.45, -0.58, 0.68];
          thL = [0.16, -0.82, 0.54];
          shL = [0.14, -0.18, -0.96];
          thR = [-0.16, -0.82, 0.54];
          shR = [-0.14, -0.18, -0.96];
        } else {
          const p = Math.min(1, (t - 0.72) / 0.24);
          const ease = easeOutCubic(p);
          if (p >= 0.72 && this.koSlamStage < 2) {
            this.koSlamStage = 2;
            this.onGroundSlam?.(this.root.position.x + dir * 0.26, 1.15);
          }
          targetHipY = THREE.MathUtils.lerp(0.42, 0.16, ease);
          targetHipZ = this.restHipsPos.z + 0.34 * ease;
          hipsRx = THREE.MathUtils.lerp(0.62, 1.48, ease);
          hipsRz = 0.32 * ease;
          spineRx = 0.24 * (1 - ease);
          headRy = 0.52 * ease;
          uaL = [0.76, -0.12, 0.64];
          faL = [0.64, -0.04, 0.76];
          uaR = [-0.72, -0.12, 0.68];
          faR = [-0.52, -0.04, 0.84];
          thL = [0.18, -0.14, -0.95];
          shL = [0.22, -0.04, -0.96];
          thR = [-0.22, -0.14, -0.94];
          shR = [-0.18, -0.04, -0.96];
          this.contactShadow.scale.set(1.52, 0.94, 1);
          this.contactShadow.position.x = dir * 0.28 * ease;
        }
        break;
      }

      case 'ko_skid': {
        const drop = Math.min(1, t / 0.34);
        const dropEase = drop * drop;
        const legWhip = t >= 0.28 && t < 0.68 ? Math.sin(((t - 0.28) / 0.4) * Math.PI) : 0;

        if (t >= 0.33 && this.koSlamStage < 1) {
          this.koSlamStage = 1;
          this.onGroundSlam?.(this.root.position.x - dir * 0.2, 1.15);
        } else if (t >= 0.64 && this.koSlamStage < 2) {
          this.koSlamStage = 2;
          this.onGroundSlam?.(this.root.position.x + dir * 0.22, 0.55);
        }

        targetHipY = THREE.MathUtils.lerp(this.restHipsPos.y, 0.16, dropEase);
        targetHipZ = this.restHipsPos.z - 0.48 * dropEase;
        hipsRx = -1.5 * dropEase;
        hipsRy = 0.12 * (1 - dropEase);
        spineRx = -0.18 * (1 - dropEase);
        headRx = -0.55 * (1 - dropEase);

        uaL = [0.58, 0.16 * (1 - dropEase), -0.8];
        faL = [0.42, 0.06, -0.9];
        uaR = [-0.58, 0.16 * (1 - dropEase), -0.8];
        faR = [-0.42, 0.06, -0.9];
        thL = [0.16, 0.08 + legWhip * 0.72, 0.96 - legWhip * 0.28];
        shL = [0.14, 0.02 + legWhip * 0.58, 0.98 - legWhip * 0.22];
        thR = [-0.2, 0.1 + legWhip * 0.8, 0.95 - legWhip * 0.32];
        shR = [-0.16, 0.02 + legWhip * 0.68, 0.98 - legWhip * 0.26];

        this.contactShadow.scale.set(1.62, 0.92, 1);
        this.contactShadow.position.x = -dir * 0.38 * dropEase;
        break;
      }

      case 'ko': {
        const fall = Math.min(1, t * 1.45);
        const ease = easeOutCubic(fall);
        if (fall >= 0.78 && this.koSlamStage < 1) {
          this.koSlamStage = 1;
          this.onGroundSlam?.(this.root.position.x - dir * 0.34, 1.0);
        }
        targetHipY = THREE.MathUtils.lerp(this.restHipsPos.y, 0.17, ease);
        targetHipZ = this.restHipsPos.z - 0.36 * ease;
        hipsRx = -1.48 * ease;
        hipsRy = 0.18 * (1 - ease);
        hipsRz = 0.14 * ease;
        uaL = [0.85, 0.1, -0.45];
        faL = [0.7, 0.0, -0.65];
        uaR = [-0.85, 0.1, -0.45];
        faR = [-0.7, 0.0, -0.65];
        thL = [0.18, 0.08, 0.96];
        shL = [0.14, 0.0, 0.98];
        thR = [-0.22, 0.12, 0.95];
        shR = [-0.18, 0.0, 0.98];
        this.contactShadow.scale.set(1.55, 0.92, 1);
        this.contactShadow.position.x = -dir * 0.34;
        break;
      }

      case 'victory': {
        const p = Math.min(1, t * 1.9);
        const lift = p * p * p * (p * (p * 6 - 15) + 10);
        targetHipY = this.restHipsPos.y + Math.sin(this.idleClock * 2.4) * 0.015;
        spineRx = -0.1 * lift;
        headRx = -0.06 * lift;
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.34, lift),
          THREE.MathUtils.lerp(-0.66, 0.92, lift),
          THREE.MathUtils.lerp(0.7, 0.18, lift),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.14, lift),
          THREE.MathUtils.lerp(0.85, 0.98, lift),
          THREE.MathUtils.lerp(0.44, 0.12, lift),
        ];
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.36, lift),
          THREE.MathUtils.lerp(-0.6, -0.86, lift),
          THREE.MathUtils.lerp(0.76, 0.24, lift),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, 0.2, lift),
          THREE.MathUtils.lerp(0.82, -0.92, lift),
          THREE.MathUtils.lerp(0.52, 0.28, lift),
        ];
        break;
      }

      case 'victory_roar': {
        const p = Math.min(1, t * 1.85);
        const lift = p * p * p * (p * (p * 6 - 15) + 10);
        const pulse = Math.sin(this.idleClock * 3.8) * 0.03 * lift;
        targetHipY = this.restHipsPos.y + 0.03 * lift + pulse * 0.3;
        spineRx = -0.18 * lift;
        chestRx = -0.12 * lift;
        headRx = -0.3 * lift;
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.62, lift),
          THREE.MathUtils.lerp(-0.66, 0.78 + pulse, lift),
          THREE.MathUtils.lerp(0.7, 0.12, lift),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.34, lift),
          THREE.MathUtils.lerp(0.85, 0.94, lift),
          THREE.MathUtils.lerp(0.44, 0.18, lift),
        ];
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.62, lift),
          THREE.MathUtils.lerp(-0.6, 0.78 + pulse, lift),
          THREE.MathUtils.lerp(0.76, 0.12, lift),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, 0.34, lift),
          THREE.MathUtils.lerp(0.82, 0.94, lift),
          THREE.MathUtils.lerp(0.52, 0.18, lift),
        ];
        break;
      }

      case 'victory_brush': {
        const p = Math.min(1, t * 1.8);
        const settle = p * p * p * (p * (p * 6 - 15) + 10);
        const flick = Math.sin(this.idleClock * 3.6) * 0.14 * settle;
        targetHipY = this.restHipsPos.y + Math.sin(this.idleClock * 2.0) * 0.01;
        hipsRy = 0.56 * settle;
        spineRx = -0.1 * settle;
        spineRy = -0.24 * settle;
        headRy = -0.32 * settle;
        headRx = -0.08 * settle;
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.38, settle),
          THREE.MathUtils.lerp(-0.6, -0.88, settle),
          THREE.MathUtils.lerp(0.76, 0.14, settle),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, -0.12, settle),
          THREE.MathUtils.lerp(0.82, -0.78, settle),
          THREE.MathUtils.lerp(0.52, 0.56, settle),
        ];
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.32, settle),
          THREE.MathUtils.lerp(-0.66, -0.34, settle),
          THREE.MathUtils.lerp(0.7, 0.86, settle),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, 0.68 + flick, settle),
          THREE.MathUtils.lerp(0.85, 0.62, settle),
          THREE.MathUtils.lerp(0.44, 0.38, settle),
        ];
        break;
      }

      case 'victory_vip': {
        // Regal Mythic VIP Power-Stance: broad chest expansion, slow martial-arts salute & imperial aura hover!
        const p = Math.min(1, t * 1.55);
        const ease = p * p * p * (p * (p * 6 - 15) + 10);
        const breathe = Math.sin(this.idleClock * 2.6) * 0.025 * ease;
        targetHipY = this.restHipsPos.y + 0.045 * ease + breathe * 0.4;
        hipsRy = 0.32 * ease;
        spineRx = -0.16 * ease;
        chestRx = -0.1 * ease;
        spineRy = -0.18 * ease;
        headRy = -0.14 * ease;
        headRx = -0.12 * ease;
        // Right fist raised high with regal confidence, left palm open low in martial discipline
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.58, ease),
          THREE.MathUtils.lerp(-0.66, 0.72 + breathe, ease),
          THREE.MathUtils.lerp(0.7, 0.34, ease),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.18, ease),
          THREE.MathUtils.lerp(0.85, 0.96, ease),
          THREE.MathUtils.lerp(0.44, 0.22, ease),
        ];
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.72, ease),
          THREE.MathUtils.lerp(-0.6, -0.42 + breathe * 0.5, ease),
          THREE.MathUtils.lerp(0.76, 0.52, ease),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, 0.44, ease),
          THREE.MathUtils.lerp(0.82, -0.24, ease),
          THREE.MathUtils.lerp(0.52, 0.86, ease),
        ];
        break;
      }

      case 'victory_hero': {
        // Iconic Blockbuster Superhero Pose: deep knee-charge dip -> explosive upward chest-out Hero Power Stance!
        const dip = t < 0.22 ? Math.sin((t / 0.22) * Math.PI) : 0;
        const p = Math.min(1, Math.max(0, (t - 0.12) / 0.52));
        const ease = p * p * p * (p * (p * 6 - 15) + 10);
        const hover = Math.sin(this.idleClock * 3.2) * 0.025 * ease;
        targetHipY = this.restHipsPos.y - dip * 0.14 + 0.055 * ease + hover;
        hipsRy = -0.28 * ease;
        spineRx = dip * 0.22 - 0.18 * ease;
        chestRx = -0.12 * ease;
        spineRy = 0.22 * ease;
        headRx = -0.15 * ease;
        headRy = 0.08 * ease;
        // Hero right arm punches skyward / repulsor-aimed forward-up, left arm clenched powerfully at hip-side!
        uaR = [
          THREE.MathUtils.lerp(-0.26, -0.42, ease),
          THREE.MathUtils.lerp(-0.66, 0.88 + hover, ease),
          THREE.MathUtils.lerp(0.7, 0.24, ease),
        ];
        faR = [
          THREE.MathUtils.lerp(0.3, -0.12, ease),
          THREE.MathUtils.lerp(0.85, 0.98, ease),
          THREE.MathUtils.lerp(0.44, 0.16, ease),
        ];
        uaL = [
          THREE.MathUtils.lerp(0.24, 0.68, ease),
          THREE.MathUtils.lerp(-0.6, -0.68, ease),
          THREE.MathUtils.lerp(0.76, -0.24, ease),
        ];
        faL = [
          THREE.MathUtils.lerp(-0.26, 0.52, ease),
          THREE.MathUtils.lerp(0.82, -0.78, ease),
          THREE.MathUtils.lerp(0.52, 0.34, ease),
        ];
        break;
      }
    }

    // Disable grounded IK during KO falls where legs fly airborne/sprawl on asphalt
    if (isKo) {
      useLeftLegIK = false;
      useRightLegIK = false;
    }

    // Solve exact 2-bone grounded leg IK so planted feet stay 100% locked onto the asphalt!
    if (useLeftLegIK) {
      this.solveGroundedLegIK(1, targetHipY, targetHipZ, hipsRy, footLX, footLZ, footLYaw, footLLift, thL, shL);
    }
    if (useRightLegIK) {
      this.solveGroundedLegIK(-1, targetHipY, targetHipZ, hipsRy, footRX, footRZ, footRYaw, footRLift, thR, shR);
    }

    const isFastSpinMove =
      this.animState === 'spin_kick' ||
      this.animState === 'spinning_back_kick' ||
      this.animState === 'spinning_elbow' ||
      this.animState === 'spinning_backfist' ||
      this.animState === 'hurricane_kick' ||
      this.animState === 'superman_punch' ||
      this.animState === 'flying_knee' ||
      this.animState === 'axe_kick' ||
      this.animState === 'ko_spin';
    const boneSpeed = isFastSpinMove
      ? 26.0
      : isStrike
        ? 22.0
        : isKo
          ? 11.5
          : isVictory
            ? 10.5
            : this.animState === 'idle'
              ? 14.5
              : 15.0;
    const boneAlpha = 1 - Math.exp(-boneSpeed * dt);

    if (hipsBone) {
      hipsBone.position.y = THREE.MathUtils.lerp(hipsBone.position.y, targetHipY, boneAlpha);
      hipsBone.position.z = THREE.MathUtils.lerp(hipsBone.position.z, targetHipZ, boneAlpha);
    }

    const idQ = tmpTargetQ.identity();
    this.setRelativeBone('Hips', idQ, hipsRx, hipsRy, hipsRz, boneAlpha, qHips);
    this.setRelativeBone('Spine', qHips, spineRx, spineRy, spineRz, boneAlpha, qSpine);
    this.setRelativeBone('Chest', qSpine, chestRx, chestRy, chestRz, boneAlpha, qChest);
    this.setRelativeBone('Head', qChest, headRx, headRy, headRz, boneAlpha, tmpQuat);

    // Subtle natural clavicle follow so shoulders round smoothly with forward/upward arm movement
    const shLFwd = Math.max(0, uaL[2]) * 0.14;
    const shLUp = Math.max(0, uaL[1] + 0.45) * 0.12;
    const shRFwd = Math.max(0, uaR[2]) * 0.14;
    const shRUp = Math.max(0, uaR[1] + 0.45) * 0.12;
    this.setRelativeBone('Shoulder_L', qChest, shLUp, 0, -shLFwd, boneAlpha, qShL);
    this.setRelativeBone('Shoulder_R', qChest, shRUp, 0, shRFwd, boneAlpha, qShR);

    // Zero-twist chained limb solver: 0.0° axial twist at shoulders, elbows, hips & knees!
    tmpDir.set(uaL[0], uaL[1], uaL[2]).normalize();
    this.aimChainBone('UpperArm_L', qShL, tmpDir, boneAlpha, qUaL);
    tmpDir.set(faL[0], faL[1], faL[2]).normalize();
    this.aimChainBone('Forearm_L', qUaL, tmpDir, boneAlpha);

    tmpDir.set(uaR[0], uaR[1], uaR[2]).normalize();
    this.aimChainBone('UpperArm_R', qShR, tmpDir, boneAlpha, qUaR);
    tmpDir.set(faR[0], faR[1], faR[2]).normalize();
    this.aimChainBone('Forearm_R', qUaR, tmpDir, boneAlpha);

    tmpDir.set(thL[0], thL[1], thL[2]).normalize();
    this.aimChainBone('Thigh_L', qHips, tmpDir, boneAlpha, qThL);
    tmpDir.set(shL[0], shL[1], shL[2]).normalize();
    this.aimChainBone('Shin_L', qThL, tmpDir, boneAlpha, qShLOut);
    if (useLeftLegIK) {
      this.levelFootBone('Foot_L', qShLOut, footLYaw, footLPitch, boneAlpha);
    } else {
      const fL = this.bones.get('Foot_L');
      const fLR = this.restQuats.get('Foot_L');
      if (fL && fLR) fL.quaternion.slerp(fLR, boneAlpha);
    }

    tmpDir.set(thR[0], thR[1], thR[2]).normalize();
    this.aimChainBone('Thigh_R', qHips, tmpDir, boneAlpha, qThR);
    tmpDir.set(shR[0], shR[1], shR[2]).normalize();
    this.aimChainBone('Shin_R', qThR, tmpDir, boneAlpha, qShROut);
    if (useRightLegIK) {
      this.levelFootBone('Foot_R', qShROut, footRYaw, footRPitch, boneAlpha);
    } else {
      const fR = this.bones.get('Foot_R');
      const fRR = this.restQuats.get('Foot_R');
      if (fR && fRR) fR.quaternion.slerp(fRR, boneAlpha);
    }

    // Fire true-contact impact callback RIGHT WHEN the posed limb physically reaches opponent!
    if (isStrike && !this.impactFired && t >= this.activeImpactT) {
      this.impactFired = true;
      const cb = this.pendingImpactCallback;
      this.pendingImpactCallback = null;
      if (cb) {
        cb(this.getStrikeEndEffectorWorld());
      }
    }

    // Smoothly return to idle after non-looping action completes
    if (
      this.animState !== 'idle' &&
      !isKo &&
      !isTelegraph &&
      !isVictory &&
      this.animTime >= this.animDuration
    ) {
      this.animState = 'idle';
      this.animTime = 0;
      this.targetLunge = 0;
    }
  }
}
