import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadSharedFighterGlb } from '../fighters/FighterRig';
import {
  buildBandanaGroup,
  buildCustomHairMesh,
  buildShadesGroup,
  buildStreetCapGroup,
  HairStyleId,
} from '../fighters/HairStyles';
import { createContactShadowTexture, getToonFabricTexture } from './textures';
import { createToonMaterial, getSkinnedInkOutlineMaterial } from './toon';
import { FabricPattern } from '../data/costumes';

type CrowdPersonality =
  | 'clap'
  | 'cheer'
  | 'fist_pump'
  | 'arms_crossed'
  | 'hype_lean'
  | 'record_phone';

interface CrowdSpec {
  x: number;
  y: number;
  z: number;
  phase: number;
  heightScale: number;
  buildScale: number;
  personality: CrowdPersonality;
  shirtColor: string;
  accentColor: string;
  pattern: FabricPattern;
  pantsColor: string;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  accessory?: 'shades' | 'cap' | 'bandana';
  accessoryColor?: string;
}

interface RiggedSpectator {
  spec: CrowdSpec;
  root: THREE.Group;
  bones: Map<string, THREE.Bone>;
  restQuats: Map<string, THREE.Quaternion>;
  restHipsY: number;
  baseYaw: number;
  currentYaw: number;
}

const BONE_AXIS = new THREE.Vector3(0, 1, 0);
const FALLBACK_AXIS = new THREE.Vector3(0, 0, 1);
const tmpEuler = new THREE.Euler();
const tmpQuat = new THREE.Quaternion();
const tmpInvQ = new THREE.Quaternion();
const tmpTargetQ = new THREE.Quaternion();
const tmpLocalQ = new THREE.Quaternion();
const tmpRestCharQ = new THREE.Quaternion();
const tmpRestDir = new THREE.Vector3();
const tmpSwingQ = new THREE.Quaternion();
const tmpDir = new THREE.Vector3();
const qHips = new THREE.Quaternion();
const qSpine = new THREE.Quaternion();
const qChest = new THREE.Quaternion();
const qShL = new THREE.Quaternion();
const qShR = new THREE.Quaternion();
const qUaL = new THREE.Quaternion();
const qUaR = new THREE.Quaternion();
const qThL = new THREE.Quaternion();
const qThR = new THREE.Quaternion();

/**
 * Dense 360-degree bustling Indonesian street crowd encircling the fighters on ALL 4 SIDES
 * (North sidewalk, West road arc, East road arc, AND South sidewalk by Warnet 24 Jam,
 * Warteg Bahari, Pos Ronda & Pangkas Rambut).
 * Specs are interleaved across all 4 sides so even Medium/Fast density keeps every side lively!
 */
export class StreetCrowd {
  public readonly group = new THREE.Group();

  private readonly spectators: RiggedSpectator[] = [];
  private readonly specs: CrowdSpec[];
  private elapsed = 0;
  private excitement = 0;
  private cheerBurstTimer = 0;
  private crowdDensity: 'full' | 'medium' = 'full';

  constructor() {
    // Interleaved 22 diverse spectators across North, South, West, and East sides!
    this.specs = [
      // --- WAVE 1 (Always visible in both Full & Medium/Fast modes: all 4 sides covered!) ---
      // 0: North center-left
      {
        x: -1.42, y: 0.2, z: -2.86, phase: 2.3, heightScale: 1.03, buildScale: 1.02,
        personality: 'arms_crossed', shirtColor: '#222731', accentColor: '#3a414f', pattern: 'fleece',
        pantsColor: '#1d2027', skinColor: '#8d5b3c', hairStyle: 'locs', hairColor: '#15161a',
        accessory: 'shades',
      },
      // 1: South Warnet 24 Jam curb (fills exact empty left/south foreground!)
      {
        x: -3.85, y: 0.2, z: 6.82, phase: 0.9, heightScale: 1.01, buildScale: 1.01,
        personality: 'cheer', shirtColor: '#e8b43a', accentColor: '#1c1f26', pattern: 'cotton',
        pantsColor: '#1c1e24', skinColor: '#4c2e1e', hairStyle: 'afro', hairColor: '#141518',
      },
      // 2: West arc center
      {
        x: -2.78, y: 0, z: -0.35, phase: 1.9, heightScale: 0.97, buildScale: 0.96,
        personality: 'hype_lean', shirtColor: '#d9d4c8', accentColor: '#1f232b', pattern: 'cotton',
        pantsColor: '#2a2e38', skinColor: '#e2b997', hairStyle: 'swept', hairColor: '#d9b560',
      },
      // 3: East arc center
      {
        x: 2.78, y: 0, z: -0.3, phase: 2.8, heightScale: 0.98, buildScale: 0.97,
        personality: 'hype_lean', shirtColor: '#2e5d40', accentColor: '#f0e9da', pattern: 'cotton',
        pantsColor: '#22242c', skinColor: '#563422', hairStyle: 'locs', hairColor: '#131418',
        accessory: 'bandana', accessoryColor: '#c72c2c',
      },
      // 4: South Pos Ronda / Warteg Bahari (fills far left in Photo Mode!)
      {
        x: -7.15, y: 0.2, z: 6.95, phase: 1.4, heightScale: 1.04, buildScale: 1.05,
        personality: 'fist_pump', shirtColor: '#4a3123', accentColor: '#c4965a', pattern: 'batik',
        pantsColor: '#222120', skinColor: '#b98562', hairStyle: 'pompadour', hairColor: '#161514',
      },
      // 5: North center-right
      {
        x: 0.55, y: 0.2, z: -3.18, phase: 2.7, heightScale: 0.97, buildScale: 0.96,
        personality: 'cheer', shirtColor: '#eae6dc', accentColor: '#c9433a', pattern: 'cotton',
        pantsColor: '#2a303c', skinColor: '#e4bc9a', hairStyle: 'ponytail', hairColor: '#2a1d17',
      },
      // 6: South Warnet / Pangkas center-right curb
      {
        x: 1.15, y: 0.2, z: 6.85, phase: 2.1, heightScale: 0.99, buildScale: 0.99,
        personality: 'record_phone', shirtColor: '#dcd7cc', accentColor: '#263344', pattern: 'cotton',
        pantsColor: '#232732', skinColor: '#c3906b', hairStyle: 'comma', hairColor: '#191716',
      },
      // 7: West left-back arc
      {
        x: -3.12, y: 0, z: -1.55, phase: 0.6, heightScale: 1.01, buildScale: 1.02,
        personality: 'cheer', shirtColor: '#314563', accentColor: '#e2c56e', pattern: 'cotton',
        pantsColor: '#1d2026', skinColor: '#43291b', hairStyle: 'curly', hairColor: '#111216',
      },
      // 8: East right-back arc
      {
        x: 3.12, y: 0, z: -1.5, phase: 1.2, heightScale: 1.03, buildScale: 1.0,
        personality: 'clap', shirtColor: '#2a3444', accentColor: '#d6a44b', pattern: 'denim',
        pantsColor: '#202229', skinColor: '#ecd0ba', hairStyle: 'spiky', hairColor: '#261b15',
      },
      // 9: South-West road flank (near Warnet & crosswalk!)
      {
        x: -4.45, y: 0, z: 3.15, phase: 1.7, heightScale: 1.0, buildScale: 1.0,
        personality: 'clap', shirtColor: '#c9382f', accentColor: '#f2e8d5', pattern: 'cotton',
        pantsColor: '#202228', skinColor: '#7a4d32', hairStyle: 'afro', hairColor: '#141519',
      },
      // 10: North right
      {
        x: 1.52, y: 0.2, z: -2.88, phase: 1.5, heightScale: 1.05, buildScale: 1.06,
        personality: 'fist_pump', shirtColor: '#294058', accentColor: '#9c7d50', pattern: 'denim',
        pantsColor: '#21242b', skinColor: '#5e3a26', hairStyle: 'buzz', hairColor: '#141519',
      },
      // 11: South-East road flank (near Pangkas Rambut)
      {
        x: 3.35, y: 0, z: 2.65, phase: 2.9, heightScale: 1.02, buildScale: 1.03,
        personality: 'cheer', shirtColor: '#253952', accentColor: '#e9e4d9', pattern: 'cotton',
        pantsColor: '#1d2027', skinColor: '#e6c1a2', hairStyle: 'wolfcut', hairColor: '#1a1816',
      },
      // 12: North center filming
      {
        x: -0.45, y: 0.2, z: -3.28, phase: 0.8, heightScale: 0.99, buildScale: 0.98,
        personality: 'record_phone', shirtColor: '#d97a32', accentColor: '#1c1f26', pattern: 'cotton',
        pantsColor: '#222630', skinColor: '#c89570', hairStyle: 'mullet', hairColor: '#171513',
      },
      // 13: South Pos Ronda hanging out right by the wooden hut!
      {
        x: -9.05, y: 0.2, z: 7.02, phase: 3.2, heightScale: 0.98, buildScale: 1.0,
        personality: 'arms_crossed', shirtColor: '#1f6e44', accentColor: '#e9f2ec', pattern: 'cotton',
        pantsColor: '#1f222a', skinColor: '#9f6b47', hairStyle: 'buzz', hairColor: '#141518',
        accessory: 'cap', accessoryColor: '#1c2432',
      },
      // 14: West foreground flank
      {
        x: -2.95, y: 0, z: 1.05, phase: 3.1, heightScale: 1.06, buildScale: 1.07,
        personality: 'arms_crossed', shirtColor: '#1b1d22', accentColor: '#8d2424', pattern: 'fleece',
        pantsColor: '#1a1c22', skinColor: '#6d442c', hairStyle: 'bald', hairColor: '#141519',
        accessory: 'shades',
      },
      // 15: East foreground flank
      {
        x: 2.98, y: 0, z: 1.02, phase: 0.5, heightScale: 1.05, buildScale: 1.06,
        personality: 'fist_pump', shirtColor: '#252830', accentColor: '#c74336', pattern: 'fleece',
        pantsColor: '#1d1f26', skinColor: '#aa7754', hairStyle: 'mohawk', hairColor: '#c93a32',
      },

      // --- WAVE 2 (Extra lush crowd in Balanced / High quality modes) ---
      // 16: North far-left
      {
        x: -3.55, y: 0.2, z: -2.85, phase: 0.4, heightScale: 1.04, buildScale: 1.05,
        personality: 'fist_pump', shirtColor: '#c9382f', accentColor: '#f2e8d5', pattern: 'cotton',
        pantsColor: '#1f232c', skinColor: '#4c2f1f', hairStyle: 'afro', hairColor: '#121317',
      },
      // 17: South Warnet entrance spectator
      {
        x: -1.4, y: 0.2, z: 7.18, phase: 2.5, heightScale: 0.97, buildScale: 0.96,
        personality: 'clap', shirtColor: '#2b4059', accentColor: '#d9a44e', pattern: 'denim',
        pantsColor: '#1e2128', skinColor: '#f0d2bc', hairStyle: 'undercut', hairColor: '#4b3121',
      },
      // 18: North left-mid
      {
        x: -2.45, y: 0.2, z: -3.12, phase: 1.1, heightScale: 0.96, buildScale: 0.95,
        personality: 'clap', shirtColor: '#ece8df', accentColor: '#253242', pattern: 'cotton',
        pantsColor: '#252933', skinColor: '#f0d2bc', hairStyle: 'curly', hairColor: '#4b3121',
      },
      // 19: South Counter Pulsa east sidewalk
      {
        x: 4.55, y: 0.2, z: 6.95, phase: 1.8, heightScale: 1.02, buildScale: 1.02,
        personality: 'hype_lean', shirtColor: '#7a2b34', accentColor: '#f0e7d8', pattern: 'cotton',
        pantsColor: '#21242c', skinColor: '#5b3724', hairStyle: 'cornrows', hairColor: '#121317',
      },
      // 20: North far-right
      {
        x: 2.65, y: 0.2, z: -3.02, phase: 3.3, heightScale: 0.98, buildScale: 0.97,
        personality: 'clap', shirtColor: '#1f6e44', accentColor: '#e9f2ec', pattern: 'cotton',
        pantsColor: '#262a34', skinColor: '#b98562', hairStyle: 'curly', hairColor: '#181513',
        accessory: 'cap', accessoryColor: '#192330',
      },
      // 21: West outer spectator filming
      {
        x: -3.72, y: 0, z: 0.28, phase: 2.4, heightScale: 0.95, buildScale: 0.95,
        personality: 'record_phone', shirtColor: '#4a3123', accentColor: '#c4965a', pattern: 'batik',
        pantsColor: '#23262e', skinColor: '#f3d7c2', hairStyle: 'samurai_bun', hairColor: '#241812',
      },
    ];

    void this.initCrowdRigs();
  }

  public setDensityMode(mode: 'full' | 'medium'): void {
    this.crowdDensity = mode;
    for (let i = 0; i < this.spectators.length; i++) {
      // Interleaved indices 0..15 ALWAYS include North, South, West & East crowds!
      this.spectators[i].root.visible = mode === 'full' ? true : i < 16;
    }
  }

  private async initCrowdRigs(): Promise<void> {
    try {
      const gltf = await loadSharedFighterGlb();
      const outlineMat = getSkinnedInkOutlineMaterial(0.01, 0x0b0c10);
      const sharedEyeMat = new THREE.MeshBasicMaterial({ color: 0x0c0d11 });
      const sharedBeltMat = createToonMaterial({ color: 0x15161a });
      const sharedShoeMat = createToonMaterial({ color: 0x1d1f25 });
      const sharedSoleMat = createToonMaterial({ color: 0xebe6dc });
      const phoneBodyMat = new THREE.MeshBasicMaterial({ color: 0x15171c });
      const phoneScreenMat = new THREE.MeshBasicMaterial({ color: 0x8ad8ff });
      const phoneGeo = new THREE.BoxGeometry(0.075, 0.145, 0.014);
      const screenGeo = new THREE.PlaneGeometry(0.062, 0.12);

      // Single instanced contact shadow plane under all 22 spectators (1 draw call total!)
      const shadowGeo = new THREE.PlaneGeometry(1.12, 1.12);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      });
      const shadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, this.specs.length);
      const sDummy = new THREE.Object3D();

      for (let i = 0; i < this.specs.length; i++) {
        const sp = this.specs[i];
        const baseYaw = Math.atan2(0 - sp.x, 0 - sp.z);
        const root = new THREE.Group();
        root.position.set(sp.x, sp.y, sp.z);
        root.rotation.y = baseYaw;
        root.scale.set(sp.buildScale, sp.heightScale, sp.buildScale);
        if (this.crowdDensity === 'medium' && i >= 16) root.visible = false;

        sDummy.position.set(sp.x, sp.y + 0.008, sp.z);
        sDummy.rotation.set(-Math.PI / 2, 0, 0);
        sDummy.scale.setScalar(1);
        sDummy.updateMatrix();
        shadowInst.setMatrixAt(i, sDummy.matrix);

        const clone = SkeletonUtils.clone(gltf.scene);
        const bones = new Map<string, THREE.Bone>();
        const restQuats = new Map<string, THREE.Quaternion>();
        let restHipsY = 0.86;

        const shirtMat = createToonMaterial({
          map: getToonFabricTexture(sp.pattern, sp.shirtColor, sp.accentColor),
          color: 0xffffff,
        });
        const pantsMat = createToonMaterial({
          map: getToonFabricTexture('cotton', sp.pantsColor, sp.accentColor),
          color: 0xffffff,
        });
        const skinMat = createToonMaterial({ color: sp.skinColor });
        const hairMat = createToonMaterial({ color: sp.hairColor });

        const outlineTargets: THREE.SkinnedMesh[] = [];
        const toRemove: THREE.Object3D[] = [];
        const useDefaultHair = sp.hairStyle === 'swept';

        clone.traverse((node) => {
          if (node.name.startsWith('GEAR_')) {
            toRemove.push(node);
            return;
          }
          if ((node as THREE.Bone).isBone) {
            const b = node as THREE.Bone;
            bones.set(b.name, b);
            restQuats.set(b.name, b.quaternion.clone());
            if (b.name === 'Hips') restHipsY = b.position.y;
          }
          if ((node as THREE.SkinnedMesh).isSkinnedMesh) {
            const sm = node as THREE.SkinnedMesh;
            sm.frustumCulled = false;
            sm.castShadow = false;
            sm.receiveShadow = false;

            const origMat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
            const mName = origMat?.name ?? '';

            if (mName.includes('Mat_SkinArm')) {
              sm.material = skinMat;
            } else if (mName.includes('Mat_Skin')) {
              sm.material = skinMat;
              outlineTargets.push(sm);
            } else if (mName.includes('Mat_Hair')) {
              sm.material = hairMat;
              sm.visible = useDefaultHair;
            } else if (mName.includes('Mat_Torso')) {
              sm.material = shirtMat;
              outlineTargets.push(sm);
            } else if (mName.includes('Mat_Sleeve')) {
              sm.material = shirtMat;
            } else if (mName.includes('Mat_Pants')) {
              sm.material = pantsMat;
              outlineTargets.push(sm);
            } else if (mName.includes('Mat_Belt')) {
              sm.material = sharedBeltMat;
            } else if (mName.includes('Mat_Shoe')) {
              sm.material = sharedShoeMat;
            } else if (mName.includes('Mat_Sole')) {
              sm.material = sharedSoleMat;
            } else if (mName.includes('Mat_Eye')) {
              sm.material = sharedEyeMat;
            } else {
              sm.visible = false;
            }
          }
        });

        // Strip unused GEAR_* nodes completely for leaner traversal & faster rendering
        for (const rem of toRemove) rem.parent?.remove(rem);

        // Clean comic ink outline on primary silhouette (Torso, Pants, Skin)
        for (const sm of outlineTargets) {
          const outSm = new THREE.SkinnedMesh(sm.geometry, outlineMat);
          outSm.bind(sm.skeleton, sm.bindMatrix);
          outSm.frustumCulled = false;
          outSm.castShadow = false;
          outSm.receiveShadow = false;
          sm.parent?.add(outSm);
        }

        const headBone = bones.get('Head');
        if (headBone) {
          if (!useDefaultHair) {
            const customHair = buildCustomHairMesh(sp.hairStyle, hairMat, 0.008);
            if (customHair) headBone.add(customHair);
          }
          if (sp.accessory === 'shades') {
            headBone.add(buildShadesGroup());
          } else if (sp.accessory === 'bandana') {
            headBone.add(buildBandanaGroup(sp.accessoryColor ?? '#c92a2a'));
          } else if (sp.accessory === 'cap') {
            headBone.add(buildStreetCapGroup(sp.accessoryColor ?? '#1c2432', sp.accentColor));
          }
        }

        if (sp.personality === 'record_phone') {
          const handR = bones.get('Hand_R');
          if (handR) {
            const phone = new THREE.Mesh(phoneGeo, phoneBodyMat);
            phone.position.set(0, 0.08, 0.02);
            const scr = new THREE.Mesh(screenGeo, phoneScreenMat);
            scr.position.set(0, 0, -0.008);
            scr.rotation.y = Math.PI;
            phone.add(scr);
            handR.add(phone);
          }
        }

        root.add(clone);
        this.group.add(root);
        this.spectators.push({
          spec: sp,
          root,
          bones,
          restQuats,
          restHipsY,
          baseYaw,
          currentYaw: baseYaw,
        });
      }

      shadowInst.instanceMatrix.needsUpdate = true;
      this.group.add(shadowInst);
    } catch (err) {
      console.error('Failed to build Blender StreetCrowd:', err);
    }
  }

  public excite(amount = 1.0): void {
    this.excitement = Math.min(1.4, Math.max(this.excitement, amount));
    if (amount >= 0.7) {
      this.cheerBurstTimer = Math.max(this.cheerBurstTimer, 1.85);
    }
  }

  /**
   * Zero-twist chained limb aiming calibrated to fighter_base.glb's exact Blender bind pose!
   * Prevents 100°+ shoulder/elbow/knee twist on all street spectators.
   */
  private aimChainBone(
    s: RiggedSpectator,
    boneName: string,
    parentCharQ: THREE.Quaternion,
    dx: number,
    dy: number,
    dz: number,
    alpha: number,
    outCharQ?: THREE.Quaternion
  ): void {
    const bone = s.bones.get(boneName);
    const rest = s.restQuats.get(boneName);
    if (!bone || !rest) return;
    tmpDir.set(dx, dy, dz).normalize();
    tmpRestCharQ.copy(parentCharQ).multiply(rest);
    tmpRestDir.copy(BONE_AXIS).applyQuaternion(tmpRestCharQ).normalize();
    if (tmpRestDir.dot(tmpDir) < -0.999) {
      tmpSwingQ.setFromAxisAngle(FALLBACK_AXIS, Math.PI);
    } else {
      tmpSwingQ.setFromUnitVectors(tmpRestDir, tmpDir);
    }
    tmpTargetQ.copy(tmpSwingQ).multiply(tmpRestCharQ);
    tmpInvQ.copy(parentCharQ).invert();
    tmpLocalQ.copy(tmpInvQ).multiply(tmpTargetQ);
    bone.quaternion.slerp(tmpLocalQ, alpha);
    if (outCharQ) outCharQ.copy(parentCharQ).multiply(bone.quaternion);
  }

  private setRelBone(
    s: RiggedSpectator,
    boneName: string,
    parentCharQ: THREE.Quaternion,
    rx: number,
    ry: number,
    rz: number,
    alpha: number,
    outCharQ: THREE.Quaternion
  ): void {
    const bone = s.bones.get(boneName);
    const rest = s.restQuats.get(boneName);
    if (!bone || !rest) {
      outCharQ.copy(parentCharQ);
      return;
    }
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpLocalQ.copy(rest).multiply(tmpQuat);
    bone.quaternion.slerp(tmpLocalQ, alpha);
    outCharQ.copy(parentCharQ).multiply(bone.quaternion);
  }

  public update(dt: number, focusX = 0): void {
    this.elapsed += dt;
    this.excitement = Math.max(0, this.excitement - dt * 1.15);
    if (this.cheerBurstTimer > 0) this.cheerBurstTimer = Math.max(0, this.cheerBurstTimer - dt);
    if (this.spectators.length === 0) return;

    const alpha = 1 - Math.exp(-13.0 * dt);
    const hype = this.excitement;

    for (let i = 0; i < this.spectators.length; i++) {
      const s = this.spectators[i];
      if (!s.root.visible) continue;
      const sp = s.spec;
      const t = this.elapsed + sp.phase;

      const lookYaw = Math.atan2(focusX - sp.x, 0 - sp.z);
      let dYaw = lookYaw - s.currentYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      s.currentYaw += dYaw * Math.min(1, dt * 4.5);
      s.root.rotation.y = s.currentYaw;

      const activeMode: CrowdPersonality =
        this.cheerBurstTimer > 0 && sp.personality === 'arms_crossed'
          ? i % 2 === 0
            ? 'cheer'
            : 'fist_pump'
          : sp.personality;

      let jumpY = 0;
      let spineRx = 0.05;
      let spineRz = Math.sin(t * 1.9) * 0.04;
      let headRx = Math.sin(t * (3.0 + hype * 5.0)) * (0.06 + hype * 0.09);

      let uaL: [number, number, number] = [0.24, -0.92, 0.25];
      let faL: [number, number, number] = [-0.08, -0.78, 0.62];
      let uaR: [number, number, number] = [-0.24, -0.92, 0.25];
      let faR: [number, number, number] = [0.08, -0.78, 0.62];

      // Natural straight standing street legs (zero bow-legged twist!)
      const thL: [number, number, number] = [0.03, -0.99, 0.08];
      const shL: [number, number, number] = [0.015, -0.998, -0.03];
      const thR: [number, number, number] = [-0.03, -0.99, -0.06];
      const shR: [number, number, number] = [-0.015, -0.998, -0.04];

      if (activeMode === 'clap') {
        const rate = 7.5 + hype * 6.5;
        const clap = 0.5 + 0.5 * Math.sin(t * rate);
        jumpY = Math.abs(Math.sin(t * (rate * 0.5))) * (0.015 + hype * 0.05);
        spineRx = 0.09 + clap * 0.03;
        uaL = [0.34 - clap * 0.16, -0.58, 0.74];
        faL = [-0.62 - clap * 0.26, 0.42, 0.62];
        uaR = [-0.34 + clap * 0.16, -0.58, 0.74];
        faR = [0.62 + clap * 0.26, 0.42, 0.62];
      } else if (activeMode === 'cheer') {
        const pump = Math.sin(t * (5.2 + hype * 5.0));
        jumpY = Math.max(0, pump) * (0.03 + hype * 0.11);
        spineRx = -0.06 + pump * 0.05;
        uaL = [0.42, 0.8 + pump * 0.18, 0.34];
        faL = [0.16, 0.94, 0.28];
        uaR = [-0.42, 0.8 - pump * 0.18, 0.34];
        faR = [-0.16, 0.94, 0.28];
      } else if (activeMode === 'fist_pump') {
        const pump = Math.sin(t * (4.8 + hype * 5.2));
        jumpY = Math.abs(pump) * (0.018 + hype * 0.055);
        spineRx = 0.07;
        uaR = [-0.28, 0.52 + pump * 0.44, 0.65];
        faR = [-0.12, 0.82 + pump * 0.24, 0.52];
        uaL = [0.42, -0.78, 0.18];
        faL = [-0.55, -0.42, 0.65];
      } else if (activeMode === 'arms_crossed') {
        spineRx = -0.04;
        uaL = [0.22, -0.72, 0.65];
        faL = [-0.94, 0.14, 0.28];
        uaR = [-0.22, -0.72, 0.65];
        faR = [0.94, 0.24, 0.22];
      } else if (activeMode === 'record_phone') {
        const jitter = Math.sin(t * (3.5 + hype * 8.0)) * (0.04 + hype * 0.08);
        jumpY = Math.max(0, Math.sin(t * 5.5)) * hype * 0.06;
        spineRx = 0.08;
        uaR = [-0.18, -0.05 + jitter, 0.95];
        faR = [0.12, 0.78 + jitter, 0.6];
        uaL = [0.34, -0.76, 0.48];
        faL = [-0.24, 0.42 + hype * 0.35, 0.82];
      } else {
        const pulse = Math.sin(t * (3.6 + hype * 4.5));
        jumpY = Math.abs(pulse) * (0.015 + hype * 0.045);
        spineRx = 0.2 + hype * 0.08;
        uaL = [0.26, -0.32 + pulse * 0.26, 0.88];
        faL = [-0.12, 0.34 + pulse * 0.34, 0.92];
        uaR = [-0.34, -0.68, 0.64];
        faR = [0.24, -0.22, 0.92];
      }

      const hipsBone = s.bones.get('Hips');
      if (hipsBone) {
        hipsBone.position.y = THREE.MathUtils.lerp(hipsBone.position.y, s.restHipsY + jumpY, alpha);
      }

      const idQ = tmpTargetQ.identity();
      this.setRelBone(s, 'Hips', idQ, 0.03, 0, 0, alpha, qHips);
      this.setRelBone(s, 'Spine', qHips, spineRx, 0, spineRz, alpha, qSpine);
      this.setRelBone(s, 'Chest', qSpine, 0.03, 0, 0, alpha, qChest);
      this.setRelBone(s, 'Head', qChest, headRx, 0, 0, alpha, tmpQuat);

      const shLRest = s.restQuats.get('Shoulder_L');
      const shRRest = s.restQuats.get('Shoulder_R');
      if (shLRest) qShL.copy(qChest).multiply(shLRest);
      else qShL.copy(qChest);
      if (shRRest) qShR.copy(qChest).multiply(shRRest);
      else qShR.copy(qChest);

      this.aimChainBone(s, 'UpperArm_L', qShL, uaL[0], uaL[1], uaL[2], alpha, qUaL);
      this.aimChainBone(s, 'Forearm_L', qUaL, faL[0], faL[1], faL[2], alpha);

      this.aimChainBone(s, 'UpperArm_R', qShR, uaR[0], uaR[1], uaR[2], alpha, qUaR);
      this.aimChainBone(s, 'Forearm_R', qUaR, faR[0], faR[1], faR[2], alpha);

      this.aimChainBone(s, 'Thigh_L', qHips, thL[0], thL[1], thL[2], alpha, qThL);
      this.aimChainBone(s, 'Shin_L', qThL, shL[0], shL[1], shL[2], alpha);

      this.aimChainBone(s, 'Thigh_R', qHips, thR[0], thR[1], thR[2], alpha, qThR);
      this.aimChainBone(s, 'Shin_R', qThR, shR[0], shR[1], shR[2], alpha);
    }
  }
}
