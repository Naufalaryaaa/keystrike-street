import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from '../world/toon';

export type HairStyleId =
  | 'swept'
  | 'curly'
  | 'afro'
  | 'spiky'
  | 'locs'
  | 'ponytail'
  | 'mohawk'
  | 'pompadour'
  | 'mullet'
  | 'comma'
  | 'undercut'
  | 'samurai_bun'
  | 'cornrows'
  | 'wolfcut'
  | 'buzz'
  | 'bald';

export interface HairStyleOption {
  id: HairStyleId;
  label: string;
}

export const HAIR_STYLES: HairStyleOption[] = [
  { id: 'swept', label: 'Street Swept' },
  { id: 'curly', label: 'Curly Fade' },
  { id: 'afro', label: 'Curly Afro' },
  { id: 'spiky', label: 'Anime Spiky' },
  { id: 'mohawk', label: 'Punk Mohawk' },
  { id: 'pompadour', label: 'Pompadour' },
  { id: 'mullet', label: 'Modern Mullet' },
  { id: 'comma', label: 'Comma Hair' },
  { id: 'undercut', label: 'Slick Undercut' },
  { id: 'wolfcut', label: 'Wolf Cut' },
  { id: 'samurai_bun', label: 'Samurai Bun' },
  { id: 'ponytail', label: 'Silat Ponytail' },
  { id: 'locs', label: 'Dreadlocks' },
  { id: 'cornrows', label: 'Cornrows' },
  { id: 'buzz', label: 'Buzz Cut' },
  { id: 'bald', label: 'Bald / Clean' },
];

export interface SwatchOption {
  name: string;
  hex: string;
}

export const SKIN_TONE_PRESETS: SwatchOption[] = [
  { name: 'Porcelain', hex: '#f1d2bc' },
  { name: 'Fair Warm', hex: '#e2b896' },
  { name: 'Light Tan', hex: '#d2a27c' },
  { name: 'Sawo Matang', hex: '#bc8863' },
  { name: 'Golden Brown', hex: '#9f6b47' },
  { name: 'Deep Bronze', hex: '#7c4e33' },
  { name: 'Rich Espresso', hex: '#5b3724' },
  { name: 'Obsidian', hex: '#3f2619' },
];

export const HAIR_COLOR_PRESETS: SwatchOption[] = [
  { name: 'Jet Black', hex: '#15161b' },
  { name: 'Dark Espresso', hex: '#2a1d17' },
  { name: 'Chestnut', hex: '#543222' },
  { name: 'Bleached Blonde', hex: '#e2c16b' },
  { name: 'Ash Silver', hex: '#bfc6d2' },
  { name: 'Crimson Red', hex: '#9e2323' },
  { name: 'Sunset Orange', hex: '#d9621f' },
  { name: 'Street Blue', hex: '#264b8c' },
  { name: 'Emerald', hex: '#1f7a4c' },
  { name: 'Electric Violet', hex: '#6c32a8' },
  { name: 'Neon Cyan', hex: '#22a6b8' },
  { name: 'Sakura Pink', hex: '#d45b8a' },
];

const cachedHairGeos = new Map<HairStyleId, THREE.BufferGeometry>();

function normalizeGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  // Strip UVs if inconsistent across primitives so mergeGeometries never fails
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function sphereAt(
  r: number,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  wSeg = 9,
  hSeg = 7
): THREE.BufferGeometry {
  const g = normalizeGeo(new THREE.SphereGeometry(r, wSeg, hSeg));
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function coneAt(
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  seg = 7,
  sx = 1,
  sz = 1
): THREE.BufferGeometry {
  const g = normalizeGeo(new THREE.ConeGeometry(r, h, seg));
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function capsuleAt(
  r: number,
  len: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sz = 1
): THREE.BufferGeometry {
  const g = normalizeGeo(new THREE.CapsuleGeometry(r, len, 4, 8));
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

/**
 * Builds merged single-draw-call stylized geometry for custom 3D hairstyles.
 * All coordinates are calibrated directly to fighter_base.glb's Head bone local space:
 * - Head center: (0, 0.115, 0.004), radius ~0.105
 * - Eyes: y = 0.092, z = 0.106
 * - Crown top: y = 0.227
 */
function getHairGeometry(style: HairStyleId): THREE.BufferGeometry | null {
  if (style === 'swept' || style === 'bald') return null;
  const cached = cachedHairGeos.get(style);
  if (cached) return cached;

  const parts: THREE.BufferGeometry[] = [];

  if (style === 'buzz') {
    // Tight cropped scalp cap covering crown & back above ears
    parts.push(sphereAt(0.112, 0, 0.135, -0.012, 0.99, 0.92, 1.03, 12, 9));
    parts.push(sphereAt(0.095, 0, 0.155, 0.028, 1.02, 0.72, 0.85, 10, 7));
  } else if (style === 'curly') {
    // Curly top / taper fade: textured dense curls across crown & forehead!
    parts.push(sphereAt(0.108, 0, 0.152, -0.008, 0.98, 0.78, 1.02, 10, 8));
    const curlCoords: [number, number, number, number][] = [
      [0.0, 0.232, 0.025, 0.044],
      [-0.048, 0.224, 0.036, 0.041],
      [0.048, 0.224, 0.036, 0.041],
      [-0.08, 0.202, 0.018, 0.038],
      [0.08, 0.202, 0.018, 0.038],
      [0.0, 0.214, 0.078, 0.04],
      [-0.044, 0.202, 0.075, 0.036],
      [0.044, 0.202, 0.075, 0.036],
      [-0.068, 0.21, -0.038, 0.042],
      [0.068, 0.21, -0.038, 0.042],
      [0.0, 0.228, -0.048, 0.045],
      [-0.052, 0.184, -0.084, 0.041],
      [0.052, 0.184, -0.084, 0.041],
      [0.0, 0.188, -0.095, 0.043],
      [0.0, 0.145, -0.098, 0.038],
      [-0.052, 0.142, -0.086, 0.036],
      [0.052, 0.142, -0.086, 0.036],
    ];
    for (const [cx, cy, cz, cr] of curlCoords) {
      parts.push(sphereAt(cr, cx, cy, cz, 1, 0.95, 1, 7, 6));
    }
  } else if (style === 'afro') {
    // Full round voluminous curly Afro silhouette with organic bumpy cloud lobes
    parts.push(sphereAt(0.158, 0, 0.192, -0.018, 1.08, 1.02, 1.04, 12, 10));
    const lobes: [number, number, number, number][] = [
      [0, 0.315, -0.01, 0.064],
      [-0.092, 0.285, 0.012, 0.062],
      [0.092, 0.285, 0.012, 0.062],
      [-0.135, 0.215, -0.01, 0.062],
      [0.135, 0.215, -0.01, 0.062],
      [-0.125, 0.145, -0.048, 0.056],
      [0.125, 0.145, -0.048, 0.056],
      [0, 0.258, 0.094, 0.058],
      [-0.072, 0.242, 0.088, 0.054],
      [0.072, 0.242, 0.088, 0.054],
      [0, 0.245, -0.132, 0.066],
      [-0.088, 0.228, -0.118, 0.062],
      [0.088, 0.228, -0.118, 0.062],
      [0, 0.155, -0.144, 0.062],
      [-0.075, 0.135, -0.124, 0.055],
      [0.075, 0.135, -0.124, 0.055],
    ];
    for (const [lx, ly, lz, lr] of lobes) {
      parts.push(sphereAt(lr, lx, ly, lz, 1, 0.96, 1, 7, 6));
    }
  } else if (style === 'spiky') {
    // Classic manga street-brawler spiky hair (swept-up sharp tufts!)
    parts.push(sphereAt(0.112, 0, 0.142, -0.012, 1.0, 0.88, 1.04, 10, 8));
    // Crown & front sweeping spikes
    parts.push(coneAt(0.052, 0.165, 0.0, 0.258, 0.052, 0.35, 0, 0));
    parts.push(coneAt(0.048, 0.155, -0.052, 0.248, 0.036, 0.25, 0, 0.36));
    parts.push(coneAt(0.048, 0.155, 0.052, 0.248, 0.036, 0.25, 0, -0.36));
    parts.push(coneAt(0.054, 0.175, 0.0, 0.272, -0.025, -0.22, 0, 0));
    parts.push(coneAt(0.048, 0.155, -0.068, 0.236, -0.038, -0.18, 0, 0.56));
    parts.push(coneAt(0.048, 0.155, 0.068, 0.236, -0.038, -0.18, 0, -0.56));
    // Back flared spikes
    parts.push(coneAt(0.05, 0.15, 0.0, 0.212, -0.105, -0.82, 0, 0));
    parts.push(coneAt(0.045, 0.14, -0.064, 0.192, -0.095, -0.78, 0, 0.42));
    parts.push(coneAt(0.045, 0.14, 0.064, 0.192, -0.095, -0.78, 0, -0.42));
    parts.push(coneAt(0.04, 0.12, 0.0, 0.132, -0.118, -1.25, 0, 0));
    // Front forehead bangs
    parts.push(coneAt(0.028, 0.09, -0.032, 0.172, 0.102, 2.55, 0, 0.2));
    parts.push(coneAt(0.026, 0.085, 0.036, 0.172, 0.102, 2.55, 0, -0.22));
  } else if (style === 'locs') {
    // Stylized street dreadlocks / locs cascading back & sides
    parts.push(sphereAt(0.112, 0, 0.152, -0.01, 1.0, 0.86, 1.03, 10, 8));
    const rings: [number, number, number, number, number, number][] = [
      // x, y, z, rx, rz, len
      [0.0, 0.145, -0.122, 0.28, 0, 0.18],
      [-0.045, 0.142, -0.116, 0.26, 0.18, 0.19],
      [0.045, 0.142, -0.116, 0.26, -0.18, 0.19],
      [-0.088, 0.138, -0.092, 0.2, 0.3, 0.18],
      [0.088, 0.138, -0.092, 0.2, -0.3, 0.18],
      [-0.112, 0.132, -0.042, 0.08, 0.32, 0.17],
      [0.112, 0.132, -0.042, 0.08, -0.32, 0.17],
      [-0.108, 0.136, 0.016, -0.06, 0.28, 0.14],
      [0.108, 0.136, 0.016, -0.06, -0.28, 0.14],
      // Upper crown layered locs sweeping back
      [-0.034, 0.222, -0.035, 1.25, 0.18, 0.12],
      [0.034, 0.222, -0.035, 1.25, -0.18, 0.12],
      [0.0, 0.232, -0.012, 1.32, 0, 0.13],
      [-0.065, 0.205, 0.025, 1.05, 0.35, 0.1],
      [0.065, 0.205, 0.025, 1.05, -0.35, 0.1],
    ];
    for (const [x, y, z, rx, rz, len] of rings) {
      parts.push(capsuleAt(0.022, len, x, y, z, rx, 0, rz));
    }
  } else if (style === 'ponytail') {
    // Slicked-back martial artist / Silat crown + tied high ponytail in back!
    parts.push(sphereAt(0.113, 0, 0.144, -0.01, 1.0, 0.89, 1.04, 12, 9));
    // Bun / tie knot at back of head
    parts.push(sphereAt(0.038, 0, 0.175, -0.125, 1.0, 1.0, 1.0, 8, 7));
    // Flowing layered ponytail tail curving down the back
    parts.push(capsuleAt(0.036, 0.14, 0, 0.125, -0.168, 0.42, 0, 0));
    parts.push(coneAt(0.042, 0.16, 0, 0.025, -0.202, 2.88, 0, 0, 8));
    // Loose side temple strands
    parts.push(coneAt(0.018, 0.075, -0.074, 0.138, 0.072, 2.75, 0, 0.22));
    parts.push(coneAt(0.018, 0.075, 0.074, 0.138, 0.072, 2.75, 0, -0.22));
  } else if (style === 'mohawk') {
    // Clean shaved sides (ZERO temple clipping!) + continuous sculpted central punk crest ridge + 7 layered blade spikes!
    const cx = 0;
    const cy = 0.116;
    const cz = 0.002;
    const skullR = 0.104;

    // Continuous tight center root-strip hugging strictly along the sagittal crown (x = 0)
    const rootAngles = [0.68, 0.36, 0.04, -0.28, -0.62, -0.96, -1.32, -1.64];
    for (let i = 0; i < rootAngles.length; i++) {
      const a = rootAngles[i];
      const ry = cy + Math.cos(a) * skullR;
      const rz = cz + Math.sin(a) * skullR;
      const w = i === 0 || i === rootAngles.length - 1 ? 0.022 : 0.028;
      parts.push(sphereAt(0.036, cx, ry, rz, w / 0.036, 0.85, 1.15, 8, 6));
    }

    // 7 overlapping blade-shaped punk spikes fanning cleanly from forehead to nape
    const spikeDefs: [number, number, number][] = [
      // [angleRad (0=straight up, +forward, -back), height, radius]
      [0.54, 0.115, 0.034],
      [0.28, 0.155, 0.038],
      [0.02, 0.175, 0.041],
      [-0.24, 0.17, 0.04],
      [-0.52, 0.155, 0.038],
      [-0.84, 0.135, 0.035],
      [-1.18, 0.11, 0.03],
    ];
    for (const [a, h, r] of spikeDefs) {
      const baseR = skullR + h * 0.42;
      const sy = cy + Math.cos(a) * baseR;
      const sz = cz + Math.sin(a) * baseR;
      // Slightly flattened laterally (sx = 0.64) like a crisp mohawk fin with bold depth (sz = 1.18)
      parts.push(coneAt(r, h, cx, sy, sz, a, 0, 0, 8, 0.64, 1.18));
    }
  } else if (style === 'pompadour') {
    // Classic Japanese Street / Barbershop Pompadour: sleek tapered sides + big sculpted sweeping front wave!
    parts.push(sphereAt(0.112, 0, 0.145, -0.012, 0.99, 0.88, 1.04, 12, 9));
    // Sculpted overhanging pompadour wave roll rising cleanly above forehead
    parts.push(capsuleAt(0.058, 0.11, 0, 0.228, 0.056, 1.18, 0, 0, 1.18, 0.92));
    parts.push(sphereAt(0.064, 0, 0.225, 0.112, 1.08, 0.88, 0.96, 10, 8));
    parts.push(sphereAt(0.054, -0.045, 0.214, 0.072, 0.92, 0.84, 1.08, 8, 7));
    parts.push(sphereAt(0.054, 0.045, 0.214, 0.072, 0.92, 0.84, 1.08, 8, 7));
    // Swept-back crown ridge tapering into crisp ducktail back
    parts.push(capsuleAt(0.052, 0.1, 0, 0.225, -0.042, 1.52, 0, 0, 1.12, 0.88));
    parts.push(coneAt(0.046, 0.11, 0, 0.132, -0.118, -2.55, 0, 0, 8, 1.25, 0.82));
  } else if (style === 'mullet') {
    // Trendy Modern Indonesian Street / Wolf Mullet: textured messy crown + clean temples + long feathered nape!
    parts.push(sphereAt(0.111, 0, 0.152, -0.012, 0.98, 0.84, 1.03, 12, 9));
    // Textured messy volume puffs on top & wispy front fringe
    const topTufts: [number, number, number, number][] = [
      [0, 0.232, 0.025, 0.048],
      [-0.048, 0.222, 0.032, 0.042],
      [0.048, 0.222, 0.032, 0.042],
      [0, 0.23, -0.038, 0.05],
      [-0.055, 0.214, -0.034, 0.044],
      [0.055, 0.214, -0.034, 0.044],
    ];
    for (const [tx, ty, tz, tr] of topTufts) {
      parts.push(sphereAt(tr, tx, ty, tz, 1.05, 0.86, 1.08, 8, 6));
    }
    // Forehead wispy fringe strands
    parts.push(coneAt(0.024, 0.082, -0.036, 0.172, 0.104, 2.72, 0, 0.18));
    parts.push(coneAt(0.024, 0.085, 0.0, 0.174, 0.108, 2.78, 0, -0.06));
    parts.push(coneAt(0.024, 0.08, 0.04, 0.172, 0.102, 2.72, 0, -0.2));
    // Iconic layered mullet back curtain cascading down the neck!
    parts.push(capsuleAt(0.048, 0.12, 0, 0.108, -0.118, 0.22, 0, 0, 1.65, 0.72));
    parts.push(coneAt(0.038, 0.145, 0, 0.025, -0.136, 2.94, 0, 0, 7, 1.2, 0.75));
    parts.push(coneAt(0.034, 0.14, -0.052, 0.035, -0.118, 2.86, 0, 0.24, 7, 1.05, 0.75));
    parts.push(coneAt(0.034, 0.14, 0.052, 0.035, -0.118, 2.86, 0, -0.24, 7, 1.05, 0.75));
    parts.push(coneAt(0.026, 0.115, -0.086, 0.065, -0.082, 2.78, 0, 0.34, 6));
    parts.push(coneAt(0.026, 0.115, 0.086, 0.065, -0.082, 2.78, 0, -0.34, 6));
  } else if (style === 'comma') {
    // Popular Korean / Street Comma Hair: soft parted crown + curved inward comma bangs framing the forehead!
    parts.push(sphereAt(0.115, 0, 0.15, -0.01, 1.02, 0.9, 1.05, 12, 9));
    // Soft parted left & right crown domes
    parts.push(sphereAt(0.068, -0.044, 0.205, 0.015, 1.02, 0.85, 1.15, 9, 7));
    parts.push(sphereAt(0.066, 0.046, 0.202, 0.015, 1.02, 0.84, 1.15, 9, 7));
    // Iconic inward-curling comma bangs on left & right of forehead (leaves crisp center V-part!)
    parts.push(capsuleAt(0.026, 0.068, -0.052, 0.176, 0.095, 0.28, 0, -0.45, 0.95, 0.72));
    parts.push(coneAt(0.024, 0.062, -0.024, 0.145, 0.11, 2.65, 0, -0.68, 7, 0.95, 0.65));
    parts.push(capsuleAt(0.026, 0.066, 0.054, 0.174, 0.094, 0.28, 0, 0.48, 0.95, 0.72));
    parts.push(coneAt(0.024, 0.06, 0.028, 0.145, 0.109, 2.65, 0, 0.68, 7, 0.95, 0.65));
    // Neat sideburns & clean rounded back taper
    parts.push(capsuleAt(0.024, 0.062, -0.096, 0.135, 0.022, 0.08, 0, 0.14, 0.75, 0.9));
    parts.push(capsuleAt(0.024, 0.062, 0.096, 0.135, 0.022, 0.08, 0, -0.14, 0.75, 0.9));
    parts.push(sphereAt(0.085, 0, 0.122, -0.068, 1.08, 0.85, 0.78, 10, 7));
  } else if (style === 'undercut') {
    // Sharp Barbershop Disconnected Slick Undercut: CLEAN shaved sides + thick slicked-back top slab!
    // Sits strictly above the temples (y >= 0.175) so shaved sides are 100% clean!
    parts.push(sphereAt(0.088, 0, 0.195, -0.005, 0.96, 0.62, 1.24, 12, 9));
    parts.push(capsuleAt(0.056, 0.125, 0, 0.228, 0.004, 1.54, 0, 0, 1.38, 0.78));
    // Swept-up front hairline quiff
    parts.push(sphereAt(0.052, 0, 0.226, 0.084, 1.35, 0.74, 0.86, 10, 7));
    // Sleek layered flow swept smoothly toward the back crown
    parts.push(capsuleAt(0.044, 0.095, -0.036, 0.218, -0.022, 1.48, 0.08, 0.12, 1.0, 0.78));
    parts.push(capsuleAt(0.044, 0.095, 0.036, 0.218, -0.022, 1.48, -0.08, -0.12, 1.0, 0.78));
    parts.push(coneAt(0.044, 0.095, 0, 0.188, -0.114, -1.95, 0, 0, 8, 1.35, 0.68));
  } else if (style === 'samurai_bun') {
    // Street Ronin / Samurai Man Bun: pulled-back sleek crown + high tied topknot bun + loose warrior bangs!
    parts.push(sphereAt(0.113, 0, 0.145, -0.01, 1.0, 0.88, 1.04, 12, 9));
    // Tied knot stem + round topknot bun sitting high on upper-back crown
    parts.push(capsuleAt(0.028, 0.045, 0, 0.242, -0.052, -0.45, 0, 0));
    parts.push(sphereAt(0.054, 0, 0.278, -0.072, 1.05, 0.92, 1.08, 10, 8));
    // Short stray samurai tuft flicking out behind the bun
    parts.push(coneAt(0.028, 0.09, 0, 0.268, -0.125, -1.25, 0, 0, 7));
    // Loose framing bangs across left/right temples
    parts.push(coneAt(0.018, 0.085, -0.068, 0.142, 0.082, 2.75, 0, 0.22));
    parts.push(coneAt(0.018, 0.085, 0.068, 0.142, 0.082, 2.75, 0, -0.22));
  } else if (style === 'cornrows') {
    // Street Fighter Braided Cornrows: 7 crisp front-to-back braided ridges hugging the scalp + hanging back tips!
    const rowXs = [-0.072, -0.048, -0.024, 0, 0.024, 0.048, 0.072];
    for (let r = 0; r < rowXs.length; r++) {
      const rx = rowXs[r];
      const latFactor = Math.sqrt(Math.max(0.15, 1 - (rx / 0.106) * (rx / 0.106)));
      const arcR = 0.106 * latFactor;
      const braidAngles = [0.64, 0.28, -0.08, -0.44, -0.82, -1.18, -1.52];
      for (const a of braidAngles) {
        const by = 0.118 + Math.cos(a) * arcR;
        const bz = 0.002 + Math.sin(a) * arcR;
        parts.push(sphereAt(0.017, rx, by, bz, 0.88, 0.95, 1.25, 7, 5));
      }
      // Hanging braided tail tips at the nape
      const tailLen = 0.095 - Math.abs(r - 3) * 0.01;
      const tailZ = -0.098 * latFactor - 0.016;
      parts.push(capsuleAt(0.014, tailLen, rx * 0.94, 0.055, tailZ, 0.16, 0, rx * 1.4));
    }
  } else if (style === 'wolfcut') {
    // Shaggy Anime / Street Wolf Cut: voluminous crown + swept side cheek layers + flared neck shag!
    parts.push(sphereAt(0.116, 0, 0.152, -0.01, 1.03, 0.9, 1.06, 12, 9));
    // Layered shaggy crown tufts
    parts.push(sphereAt(0.062, -0.048, 0.214, 0.01, 1.05, 0.82, 1.12, 8, 6));
    parts.push(sphereAt(0.062, 0.048, 0.214, 0.01, 1.05, 0.82, 1.12, 8, 6));
    parts.push(sphereAt(0.064, 0, 0.222, -0.025, 1.12, 0.82, 1.1, 8, 6));
    // Jagged bangs sweeping over forehead
    parts.push(coneAt(0.026, 0.095, -0.046, 0.168, 0.102, 2.75, 0, 0.26));
    parts.push(coneAt(0.028, 0.098, -0.01, 0.172, 0.108, 2.8, 0, 0.06));
    parts.push(coneAt(0.026, 0.092, 0.032, 0.17, 0.104, 2.78, 0, -0.18));
    // Cheek-framing shaggy side locks
    parts.push(coneAt(0.03, 0.135, -0.096, 0.105, 0.042, 2.82, 0, 0.22));
    parts.push(coneAt(0.03, 0.135, 0.096, 0.105, 0.042, 2.82, 0, -0.22));
    parts.push(coneAt(0.032, 0.145, -0.104, 0.088, -0.022, 2.92, 0, 0.34));
    parts.push(coneAt(0.032, 0.145, 0.104, 0.088, -0.022, 2.92, 0, -0.34));
    // Flared back wolf-shag tips curling outward at shoulders
    parts.push(coneAt(0.042, 0.155, 0, 0.048, -0.126, 2.68, 0, 0, 7, 1.25, 0.8));
    parts.push(coneAt(0.036, 0.148, -0.062, 0.056, -0.106, 2.66, 0, 0.36, 7));
    parts.push(coneAt(0.036, 0.148, 0.062, 0.056, -0.106, 2.66, 0, -0.36, 7));
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) return null;
  merged.computeVertexNormals();
  cachedHairGeos.set(style, merged);
  return merged;
}

/**
 * Builds a stylized cel-shaded 3D hair mesh with comic ink outline for attachment to `Head` bone.
 * Returns null for `'swept'` (uses GLB's default hair) or `'bald'`.
 */
export function buildCustomHairMesh(
  style: HairStyleId,
  hairMat: THREE.MeshToonMaterial,
  outlineThickness = 0.0085
): THREE.Mesh | null {
  const geo = getHairGeometry(style);
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, hairMat);
  mesh.name = `CustomHair_${style}`;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  attachInkOutline(mesh, outlineThickness, 0x0b0c10);
  return mesh;
}

/** Cool street sunglasses sitting cleanly over the fighter's eyes (Head bone space). */
export function buildShadesGroup(frameColor = '#14161b', lensColor = '#1f2836'): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_Shades';
  const frameMat = createToonMaterial({ color: frameColor });
  const lensMat = createToonMaterial({ color: lensColor });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.014, 0.02), frameMat);
  bridge.position.set(0, 0.101, 0.114);
  attachInkOutline(bridge, 0.004, 0x0b0c10);
  g.add(bridge);

  for (const sgn of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.036, 0.018), lensMat);
    lens.position.set(sgn * 0.044, 0.094, 0.115);
    attachInkOutline(lens, 0.004, 0x0b0c10);
    g.add(lens);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.115), frameMat);
    arm.position.set(sgn * 0.096, 0.098, 0.06);
    g.add(arm);
  }
  return g;
}

/** Martial-arts / street bandana wrapped around the forehead with fluttering back tails. */
export function buildBandanaGroup(color = '#c92a2a'): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_Bandana';
  const mat = createToonMaterial({ color });

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.112, 0.036, 16, 1, true), mat);
  band.position.set(0, 0.152, 0.002);
  band.scale.set(0.97, 1, 1.07);
  attachInkOutline(band, 0.005, 0x0b0c10);
  g.add(band);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mat);
  knot.position.set(0, 0.15, -0.122);
  attachInkOutline(knot, 0.005, 0x0b0c10);
  g.add(knot);

  for (const sgn of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.125, 0.009), mat);
    tail.position.set(sgn * 0.022, 0.095, -0.148);
    tail.rotation.set(0.32, 0, sgn * 0.24);
    attachInkOutline(tail, 0.004, 0x0b0c10);
    g.add(tail);
  }
  return g;
}

/** Street snapback baseball cap sitting snugly on crown. */
export function buildStreetCapGroup(color = '#1e2430', accentColor = '#e8b339'): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_Cap';
  const capMat = createToonMaterial({ color });
  const accMat = createToonMaterial({ color: accentColor });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.119, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat
  );
  dome.position.set(0, 0.145, -0.002);
  dome.scale.set(0.98, 0.92, 1.06);
  attachInkOutline(dome, 0.006, 0x0b0c10);
  g.add(dome);

  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.014, 0.125), accMat);
  brim.position.set(0, 0.152, 0.128);
  brim.rotation.x = 0.08;
  attachInkOutline(brim, 0.005, 0x0b0c10);
  g.add(brim);

  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 5), accMat);
  btn.position.set(0, 0.252, -0.002);
  g.add(btn);

  return g;
}

/** Chunky Street DJ / Brawler Over-Ear Headphones sitting cleanly over both ears. */
export function buildHeadphonesGroup(
  color = '#1e2430',
  accentColor = '#f2b329'
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_Headphones';
  const bodyMat = createToonMaterial({ color });
  const padMat = createToonMaterial({ color: '#14161c' });
  const accMat = createToonMaterial({ color: accentColor });

  // Curved over-head band arching cleanly above crown/hair
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.122, 0.014, 7, 18, Math.PI),
    bodyMat
  );
  band.position.set(0, 0.128, -0.002);
  attachInkOutline(band, 0.0045, 0x0b0c10);
  g.add(band);

  // Soft top cushion pad under headband
  const topPad = new THREE.Mesh(
    new THREE.TorusGeometry(0.114, 0.011, 6, 12, Math.PI * 0.52),
    padMat
  );
  topPad.position.set(0, 0.128, -0.002);
  topPad.rotation.z = Math.PI * 0.24;
  g.add(topPad);

  for (const sgn of [-1, 1]) {
    // Plush ear cushion ring
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.02, 12),
      padMat
    );
    cushion.rotation.z = Math.PI / 2;
    cushion.position.set(sgn * 0.112, 0.106, -0.004);
    attachInkOutline(cushion, 0.004, 0x0b0c10);
    g.add(cushion);

    // Outer ear-cup shell
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.043, 0.024, 12),
      bodyMat
    );
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sgn * 0.128, 0.106, -0.004);
    attachInkOutline(cup, 0.0045, 0x0b0c10);
    g.add(cup);

    // Metallic accent ring emblem on outer cup
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10),
      accMat
    );
    badge.rotation.z = Math.PI / 2;
    badge.position.set(sgn * 0.141, 0.106, -0.004);
    g.add(badge);
  }

  return g;
}

/** Cozy cuffed knit Street Beanie sitting snugly over the crown. */
export function buildBeanieGroup(
  color = '#242936',
  accentColor = '#f2b329'
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_Beanie';
  const knitMat = createToonMaterial({ color });
  const patchMat = createToonMaterial({ color: accentColor });

  // Rounded slouchy beanie dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    knitMat
  );
  dome.position.set(0, 0.144, -0.006);
  dome.scale.set(0.99, 1.06, 1.08);
  attachInkOutline(dome, 0.0055, 0x0b0c10);
  g.add(dome);

  // Thick folded ribbed cuff around forehead & temples
  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.109, 0.022, 8, 18),
    knitMat
  );
  cuff.rotation.x = Math.PI / 2 + 0.06;
  cuff.position.set(0, 0.156, -0.004);
  cuff.scale.set(0.98, 1.07, 1.15);
  attachInkOutline(cuff, 0.005, 0x0b0c10);
  g.add(cuff);

  // Woven streetwear logo patch on front cuff
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.024, 0.012), patchMat);
  tag.position.set(0.036, 0.158, 0.12);
  tag.rotation.y = 0.28;
  attachInkOutline(tag, 0.003, 0x0b0c10);
  g.add(tag);

  return g;
}

/** Sleek Neo-Tokyo Glowing Cyber Visor wrapping cleanly across the eyes. */
export function buildCyberVisorGroup(
  color = '#141722',
  glowColor = '#3ef5ff'
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HeadExtra_CyberVisor';
  const frameMat = createToonMaterial({ color });
  const visorMat = new THREE.MeshBasicMaterial({ color: glowColor });

  // Curved wraparound glowing neon lens shield
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.116, 0.042, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    visorMat
  );
  shield.position.set(0, 0.098, 0.008);
  attachInkOutline(shield, 0.0045, 0x0b0c10);
  g.add(shield);

  // Upper & lower armored visor trim bars
  for (const dy of [-0.022, 0.022]) {
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.121, 0.121, 0.009, 16, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
      frameMat
    );
    rim.position.set(0, 0.098 + dy, 0.008);
    g.add(rim);
  }

  // Side tech-ear hinge pods
  for (const sgn of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.045), frameMat);
    pod.position.set(sgn * 0.113, 0.098, 0.022);
    attachInkOutline(pod, 0.004, 0x0b0c10);
    g.add(pod);
  }

  return g;
}
