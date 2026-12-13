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
  { id: 'locs', label: 'Dreadlocks' },
  { id: 'ponytail', label: 'Silat Ponytail' },
  { id: 'mohawk', label: 'Punk Mohawk' },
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
  { name: 'Street Blue', hex: '#264b8c' },
  { name: 'Emerald', hex: '#1f7a4c' },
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
  seg = 7
): THREE.BufferGeometry {
  const g = normalizeGeo(new THREE.ConeGeometry(r, h, seg));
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
  rz = 0
): THREE.BufferGeometry {
  const g = normalizeGeo(new THREE.CapsuleGeometry(r, len, 4, 7));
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
    // Shaved sides + bold tall street punk mohawk ridge front-to-back!
    parts.push(sphereAt(0.106, 0, 0.136, -0.01, 0.96, 0.85, 1.0, 10, 8));
    parts.push(coneAt(0.038, 0.15, 0, 0.258, 0.068, 0.28, 0, 0, 7));
    parts.push(coneAt(0.042, 0.175, 0, 0.278, 0.012, 0.05, 0, 0, 7));
    parts.push(coneAt(0.042, 0.175, 0, 0.268, -0.046, -0.25, 0, 0, 7));
    parts.push(coneAt(0.038, 0.15, 0, 0.225, -0.098, -0.68, 0, 0, 7));
    parts.push(coneAt(0.032, 0.125, 0, 0.162, -0.122, -1.12, 0, 0, 7));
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
