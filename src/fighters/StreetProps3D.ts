import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from '../world/toon';

export type StreetPropSetId =
  | 'bakso_chef'
  | 'peci_sultan'
  | 'pawang_bowl'
  | 'cat_oyen'
  | 'hansip_cap'
  | 'jukir_vest'
  | 'warkop_barista'
  | 'pocong_street'
  | 'warteg_king'
  | 'sultan_festival';

function normGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.BufferGeometry {
  const g = normGeo(new THREE.BoxGeometry(w, h, d));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function sphere(
  r: number,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  wSeg = 10,
  hSeg = 8
): THREE.BufferGeometry {
  const g = normGeo(new THREE.SphereGeometry(r, wSeg, hSeg));
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function cone(
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  seg = 10
): THREE.BufferGeometry {
  const g = normGeo(new THREE.ConeGeometry(r, h, seg));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  seg = 12
): THREE.BufferGeometry {
  const g = normGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function addMerged(
  parent: THREE.Group,
  parts: THREE.BufferGeometry[],
  mat: THREE.Material,
  outlineThickness = 0.0065
): void {
  if (parts.length === 0) return;
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) return;
  const mesh = new THREE.Mesh(merged, mat);
  if (outlineThickness > 0) attachInkOutline(mesh, outlineThickness, 0x0b0c10);
  parent.add(mesh);
}

/**
 * Creates a smooth UV-mapped tabby orange-stripe canvas texture for Kucing Oyen's continuous curved tail!
 */
let catTailTex: THREE.CanvasTexture | null = null;
function getCatTailTexture(): THREE.CanvasTexture {
  if (catTailTex) return catTailTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f28524';
  ctx.fillRect(0, 0, 256, 64);
  // Crisp dark-orange tabby rings along the length of the tail (U axis)
  ctx.fillStyle = '#b54612';
  for (let x = 22; x < 218; x += 38) {
    ctx.fillRect(x, 0, 16, 64);
  }
  // Cute cream tip at the very end of the tail!
  ctx.fillStyle = '#fdf5e6';
  ctx.fillRect(222, 0, 34, 64);
  ctx.fillStyle = '#0d0e12';
  ctx.fillRect(220, 0, 3, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  catTailTex = tex;
  return tex;
}

/**
 * Creates a crisp green-gold Wadimor plaid canvas texture for Sultan Sarung's rolled "Perang Sarung" whip!
 */
let sarungWhipTex: THREE.CanvasTexture | null = null;
function getSarungWhipTexture(): THREE.CanvasTexture {
  if (sarungWhipTex) return sarungWhipTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#166e46';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0d3f28';
  for (let x = 0; x < 256; x += 28) ctx.fillRect(x, 0, 12, 128);
  for (let y = 0; y < 128; y += 28) ctx.fillRect(0, y, 256, 10);
  ctx.fillStyle = '#f4c438';
  for (let x = 14; x < 256; x += 56) ctx.fillRect(x, 0, 4, 128);
  for (let y = 14; y < 128; y += 56) ctx.fillRect(0, y, 256, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  sarungWhipTex = tex;
  return tex;
}

// ============================================================================
// HEADGEAR BUILDERS (Head bone local space: center y=0.115, crown y=0.227, face +Z)
// ============================================================================

/** 1. JURAGAN BAKSO — Snug tilted Chef Toque Hat (sits flush on head, zero hover!) */
function buildBaksoHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Bakso';
  const whiteMat = createToonMaterial({ color: 0xf7f3ea });
  const redMat = createToonMaterial({ color: 0xd42626 });

  // Snug crimson chef headband hugging forehead/temples cleanly
  addMerged(
    g,
    [cyl(0.12, 0.118, 0.05, 0, 0.158, 0.0, -0.04, 0, 0.03, 18)],
    redMat,
    0.0055
  );

  // Puffy pleated chef crown sitting cleanly on the band
  const puffs: THREE.BufferGeometry[] = [
    cyl(0.116, 0.112, 0.072, 0, 0.208, -0.004, -0.04, 0, 0.03, 16),
    sphere(0.108, 0, 0.268, -0.006, 1.12, 0.72, 1.08, 12, 8),
    sphere(0.062, -0.068, 0.262, 0.028, 1, 0.88, 1, 8, 6),
    sphere(0.062, 0.068, 0.262, 0.028, 1, 0.88, 1, 8, 6),
    sphere(0.062, 0, 0.275, 0.068, 1, 0.85, 1, 8, 6),
    sphere(0.064, 0, 0.266, -0.072, 1, 0.88, 1, 8, 6),
  ];
  addMerged(g, puffs, whiteMat, 0.006);
  return g;
}

/** 2. SULTAN SARUNG & PECI — Authentic Sculpted Oval Velvet Black Peci (Songkok) + Shades! */
function buildPeciHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Peci';
  const velvetMat = createToonMaterial({ color: 0x15161c });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const frameMat = createToonMaterial({ color: 0x14161b });
  const lensMat = createToonMaterial({ color: 0x1e283a });

  // Authentic oval-boat Indonesian Songkok / Peci hugging the crown snugly (no blocky brick!)
  const peciBody = normGeo(new THREE.CylinderGeometry(0.102, 0.112, 0.102, 20));
  peciBody.scale(0.92, 1.0, 1.16);
  peciBody.rotateX(-0.04);
  peciBody.translate(0, 0.194, -0.002);

  // Subtle curved boat crown cap on top of peci
  const peciTop = normGeo(new THREE.SphereGeometry(0.102, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  peciTop.scale(0.92, 0.22, 1.16);
  peciTop.rotateX(-0.04);
  peciTop.translate(0, 0.244, -0.004);

  addMerged(g, [peciBody, peciTop], velvetMat, 0.0055);

  // Thin elegant gold embroidered rim hugging the base of the Peci + tiny gold front pin
  const goldRim = normGeo(new THREE.CylinderGeometry(0.1135, 0.115, 0.014, 20));
  goldRim.scale(0.925, 1.0, 1.165);
  goldRim.rotateX(-0.04);
  goldRim.translate(0, 0.148, 0.0);
  const goldPin = box(0.026, 0.026, 0.012, 0, 0.192, 0.122, 0, 0, Math.PI / 4);
  addMerged(g, [goldRim, goldPin], goldMat, 0.0035);

  // Cool dark retro sunglasses sitting flush over eyes
  addMerged(
    g,
    [
      box(0.164, 0.014, 0.018, 0, 0.102, 0.113),
      box(0.012, 0.012, 0.105, -0.094, 0.098, 0.06),
      box(0.012, 0.012, 0.105, 0.094, 0.098, 0.06),
    ],
    frameMat,
    0.0035
  );
  addMerged(
    g,
    [
      box(0.06, 0.036, 0.016, -0.044, 0.094, 0.115),
      box(0.06, 0.036, 0.016, 0.044, 0.094, 0.115),
    ],
    lensMat,
    0.0035
  );
  return g;
}

/** 3. DUKUN PAWANG HUJAN — Wide Woven Bamboo Caping + Dangling Yellow Talisman! */
function buildPawangHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Pawang';
  const bambooMat = createToonMaterial({ color: 0xd9a854 });
  const rimMat = createToonMaterial({ color: 0x6b421f });
  const redMat = createToonMaterial({ color: 0xc92222 });
  const talismanMat = createToonMaterial({ color: 0xffe46b });

  addMerged(
    g,
    [cone(0.32, 0.18, 0, 0.275, -0.008, -0.05, 0, 0, 16)],
    bambooMat,
    0.007
  );
  addMerged(
    g,
    [
      cyl(0.324, 0.328, 0.018, 0, 0.188, -0.008, -0.05, 0, 0, 16),
      cyl(0.112, 0.112, 0.038, 0, 0.18, -0.005, 0, 0, 0, 12),
    ],
    rimMat,
    0.005
  );
  addMerged(
    g,
    [sphere(0.028, 0, 0.368, -0.015, 1, 1.2, 1, 8, 6)],
    redMat,
    0.0045
  );
  addMerged(
    g,
    [box(0.052, 0.115, 0.008, 0.125, 0.135, 0.255, 0.1, -0.25, -0.08)],
    talismanMat,
    0.004
  );
  addMerged(
    g,
    [
      box(0.016, 0.075, 0.012, 0.125, 0.135, 0.258, 0.1, -0.25, -0.08),
      box(0.036, 0.014, 0.012, 0.125, 0.16, 0.258, 0.1, -0.25, -0.08),
    ],
    redMat,
    0
  );
  return g;
}

/** 4. MASKOT KUCING OYEN — Chaotic Cute Sculpted 3D Orange Tabby Cat Head! */
function buildCatOyenHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_CatOyen';
  const orangeMat = createToonMaterial({ color: 0xf28524 });
  const stripeMat = createToonMaterial({ color: 0xb84812 });
  const creamMat = createToonMaterial({ color: 0xfdf5e6 });
  const pinkMat = createToonMaterial({ color: 0xff7da0 });
  const darkMat = createToonMaterial({ color: 0x15161b });
  const eyeYellowMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });

  addMerged(
    g,
    [
      sphere(0.165, 0, 0.132, 0.008, 1.12, 0.96, 1.05, 14, 10),
      cone(0.068, 0.145, -0.118, 0.285, 0.01, 0.05, 0, 0.34, 6),
      cone(0.068, 0.145, 0.118, 0.285, 0.01, 0.05, 0, -0.34, 6),
    ],
    orangeMat,
    0.0075
  );
  addMerged(
    g,
    [
      cone(0.036, 0.088, -0.114, 0.278, 0.042, 0.12, 0, 0.34, 5),
      cone(0.036, 0.088, 0.114, 0.278, 0.042, 0.12, 0, -0.34, 5),
      sphere(0.022, 0, 0.102, 0.188, 1.25, 0.8, 0.7, 7, 6),
    ],
    pinkMat,
    0.004
  );
  addMerged(
    g,
    [
      sphere(0.052, -0.044, 0.075, 0.155, 1.15, 0.82, 0.85, 9, 7),
      sphere(0.052, 0.044, 0.075, 0.155, 1.15, 0.82, 0.85, 9, 7),
      sphere(0.042, 0, 0.045, 0.148, 1.15, 0.72, 0.8, 8, 6),
    ],
    creamMat,
    0.005
  );
  addMerged(
    g,
    [
      box(0.022, 0.068, 0.025, 0, 0.228, 0.145, -0.42, 0, 0),
      box(0.02, 0.06, 0.025, -0.046, 0.22, 0.14, -0.38, 0, 0.22),
      box(0.02, 0.06, 0.025, 0.046, 0.22, 0.14, -0.38, 0, -0.22),
      box(0.052, 0.016, 0.02, -0.158, 0.115, 0.078, 0, 0.85, 0.15),
      box(0.052, 0.016, 0.02, 0.158, 0.115, 0.078, 0, -0.85, -0.15),
    ],
    stripeMat,
    0
  );
  addMerged(
    g,
    [
      sphere(0.036, -0.068, 0.145, 0.152, 1.15, 0.88, 0.55, 9, 7),
      sphere(0.036, 0.068, 0.145, 0.152, 1.15, 0.88, 0.55, 9, 7),
    ],
    eyeYellowMat,
    0.004
  );
  addMerged(
    g,
    [
      box(0.014, 0.044, 0.014, -0.068, 0.145, 0.172),
      box(0.014, 0.044, 0.014, 0.068, 0.145, 0.172),
      box(0.068, 0.018, 0.022, -0.068, 0.172, 0.162, 0, 0.18, -0.22),
      box(0.068, 0.018, 0.022, 0.068, 0.172, 0.162, 0, -0.18, 0.22),
      box(0.11, 0.008, 0.008, -0.155, 0.092, 0.142, 0, 0.22, 0.14),
      box(0.11, 0.008, 0.008, -0.155, 0.07, 0.142, 0, 0.22, -0.08),
      box(0.11, 0.008, 0.008, 0.155, 0.092, 0.142, 0, -0.22, -0.14),
      box(0.11, 0.008, 0.008, 0.155, 0.07, 0.142, 0, -0.22, 0.08),
    ],
    darkMat,
    0
  );
  return g;
}

/** 5. KOMANDAN HANSIP 3000 — Legendary Olive Hansip Helmet with Gold Commander Star! */
function buildHansipHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Hansip';
  const hansipGreen = createToonMaterial({ color: 0x3b6e3c });
  const darkGreen = createToonMaterial({ color: 0x224224 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });

  addMerged(
    g,
    [
      sphere(0.126, 0, 0.162, -0.004, 1.02, 0.88, 1.08, 14, 10),
      cyl(0.128, 0.136, 0.035, 0, 0.145, -0.004, 0.05, 0, 0, 14),
    ],
    hansipGreen,
    0.0065
  );
  addMerged(
    g,
    [
      box(0.185, 0.016, 0.095, 0, 0.145, 0.128, 0.16, 0, 0),
      box(0.24, 0.018, 0.022, 0, 0.165, 0.095),
    ],
    darkGreen,
    0.005
  );
  addMerged(
    g,
    [
      box(0.042, 0.042, 0.016, 0, 0.195, 0.124, -0.18, 0, 0),
      box(0.042, 0.042, 0.016, 0, 0.195, 0.124, -0.18, 0, Math.PI / 4),
    ],
    goldMat,
    0.004
  );
  return g;
}

/** 6. JUKIR SAKTI — Classic Outdoor Bucket Hat (Topi Rimba Parkir) + Cool Shades! */
function buildJukirHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Jukir';
  const hatMat = createToonMaterial({ color: 0x263244 });
  const orangeMat = createToonMaterial({ color: 0xff6b1a });
  const lensMat = createToonMaterial({ color: 0x161c26 });

  // Bucket hat dome + floppy sloped brim
  addMerged(
    g,
    [
      cyl(0.104, 0.116, 0.088, 0, 0.202, 0, -0.04, 0, 0, 16),
      cyl(0.118, 0.192, 0.042, 0, 0.148, 0.004, -0.04, 0, 0, 18),
    ],
    hatMat,
    0.0055
  );
  // Reflective neon-orange safety band around bucket hat
  addMerged(
    g,
    [cyl(0.117, 0.12, 0.018, 0, 0.168, 0, -0.04, 0, 0, 16)],
    orangeMat,
    0.003
  );
  // Sleek street shades
  addMerged(
    g,
    [
      box(0.16, 0.013, 0.016, 0, 0.101, 0.113),
      box(0.058, 0.034, 0.016, -0.043, 0.094, 0.115),
      box(0.058, 0.034, 0.016, 0.043, 0.094, 0.115),
    ],
    lensMat,
    0.0035
  );
  return g;
}

/** 7. BARISTA WARKOP — Cozy Ribbed Warkop Beanie (Kupluk) + Round Hipster Glasses! */
function buildWarkopHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Warkop';
  const beanieMat = createToonMaterial({ color: 0x5c3620 });
  const cuffMat = createToonMaterial({ color: 0x3b2214 });
  const frameMat = createToonMaterial({ color: 0xd9a84e });

  // Snug ribbed fisherman beanie sitting cleanly on crown
  addMerged(
    g,
    [
      sphere(0.116, 0, 0.158, -0.004, 1.0, 0.94, 1.06, 14, 10),
      sphere(0.032, 0, 0.272, -0.015, 1.0, 0.85, 1.0, 8, 6),
    ],
    beanieMat,
    0.006
  );
  addMerged(
    g,
    [cyl(0.12, 0.122, 0.042, 0, 0.155, -0.004, -0.06, 0, 0, 16)],
    cuffMat,
    0.0045
  );
  // Hipster round gold-rimmed spectacles!
  const lRing = normGeo(new THREE.TorusGeometry(0.026, 0.005, 6, 14));
  lRing.translate(-0.042, 0.096, 0.116);
  const rRing = normGeo(new THREE.TorusGeometry(0.026, 0.005, 6, 14));
  rRing.translate(0.042, 0.096, 0.116);
  addMerged(
    g,
    [lRing, rRing, box(0.032, 0.007, 0.008, 0, 0.098, 0.116)],
    frameMat,
    0.0025
  );
  return g;
}

/** 8. HYPEBEAST POCONG — Iconic Cream-White Tied Kafan Hood + Cute Top-Knot Bun (Jambul Pocong) + Shades! */
function buildPocongHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Pocong';
  const clothMat = createToonMaterial({ color: 0xf4eee0 });
  const ropeMat = createToonMaterial({ color: 0xd92c2c });
  const shadesMat = createToonMaterial({ color: 0x12141a });

  // Snug wrapped kafan cloth hood enveloping crown & cheeks + iconic tall tied top-knot bun!
  addMerged(
    g,
    [
      sphere(0.124, 0, 0.132, -0.012, 1.04, 1.04, 1.08, 14, 10),
      // Cute tall bunched cloth top-knot (Jambul Pocong!) sticking straight up!
      cyl(0.032, 0.046, 0.068, 0, 0.258, -0.008, -0.08, 0, 0, 10),
      sphere(0.056, 0, 0.328, -0.014, 0.92, 1.25, 0.92, 10, 8),
      // Extra cloth side flare tufts on top-knot
      cone(0.044, 0.085, -0.028, 0.345, -0.014, -0.1, 0, 0.38, 7),
      cone(0.044, 0.085, 0.028, 0.345, -0.014, -0.1, 0, -0.38, 7),
    ],
    clothMat,
    0.0065
  );
  // Bright crimson street-hypebeast tie cord cinching the top-knot & chin wrap!
  addMerged(
    g,
    [
      cyl(0.042, 0.042, 0.022, 0, 0.282, -0.01, -0.08, 0, 0, 12),
      cyl(0.118, 0.122, 0.018, 0, 0.02, -0.004, 0.12, 0, 0, 14),
    ],
    ropeMat,
    0.004
  );
  // Cool hypebeast dark shades!
  addMerged(
    g,
    [
      box(0.168, 0.015, 0.018, 0, 0.104, 0.115),
      box(0.064, 0.038, 0.018, -0.044, 0.095, 0.116),
      box(0.064, 0.038, 0.018, 0.044, 0.095, 0.116),
    ],
    shadesMat,
    0.0038
  );
  return g;
}

/** 9. RAJA WARTEG — Classic Street Chef Headband (Ikat Kepala) with Flying Tails! */
function buildWartegHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Warteg';
  const blueMat = createToonMaterial({ color: 0x1b65b8 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });

  addMerged(
    g,
    [
      cyl(0.118, 0.116, 0.044, 0, 0.156, 0.002, 0, 0, 0, 16),
      sphere(0.026, 0, 0.154, -0.126, 1, 1, 1, 8, 6),
      box(0.024, 0.14, 0.01, -0.024, 0.094, -0.152, 0.34, 0, 0.24),
      box(0.024, 0.14, 0.01, 0.024, 0.094, -0.152, 0.34, 0, -0.24),
    ],
    blueMat,
    0.005
  );
  // Bold gold forehead stripe & Warteg medallion
  addMerged(
    g,
    [
      cyl(0.12, 0.12, 0.012, 0, 0.156, 0.002, 0, 0, 0, 16),
      cyl(0.028, 0.028, 0.014, 0, 0.158, 0.118, Math.PI / 2, 0, 0, 10),
    ],
    goldMat,
    0.0035
  );
  return g;
}

/** 10. SULTAN FESTIVAL (STAGE 20 GRAND BOSS) — Ornate Golden Nusantara Festival Crown! */
function buildSultanFestivalHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_SultanFestival';
  const goldMat = createToonMaterial({ color: 0xf6c438, emissive: 0x8a5c00, emissiveIntensity: 0.26 });
  const crimsonMat = createToonMaterial({ color: 0xc91b24 });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0x4cf7ff });

  // Velvet crimson crown base cap + gleaming 5-peak golden festival crown!
  addMerged(
    g,
    [sphere(0.115, 0, 0.175, -0.004, 1.0, 0.84, 1.05, 14, 9)],
    crimsonMat,
    0.0055
  );
  const goldParts: THREE.BufferGeometry[] = [
    cyl(0.12, 0.118, 0.042, 0, 0.168, 0, 0, 0, 0, 16),
    // 5 heroic royal crown spikes around brow!
    cone(0.036, 0.11, 0, 0.238, 0.11, -0.14, 0, 0, 5),
    cone(0.03, 0.092, -0.088, 0.228, 0.068, -0.08, 0, 0.26, 5),
    cone(0.03, 0.092, 0.088, 0.228, 0.068, -0.08, 0, -0.26, 5),
    cone(0.026, 0.08, -0.105, 0.22, -0.04, 0.1, 0, 0.32, 5),
    cone(0.026, 0.08, 0.105, 0.22, -0.04, 0.1, 0, -0.32, 5),
    // Top royal orb finial
    sphere(0.026, 0, 0.285, -0.004, 1, 1, 1, 8, 6),
  ];
  addMerged(g, goldParts, goldMat, 0.005);

  // Glowing cyan festival jewel right on center brow!
  addMerged(
    g,
    [sphere(0.022, 0, 0.188, 0.126, 0.85, 1.2, 0.65, 8, 6)],
    gemMat,
    0.0035
  );
  return g;
}

// ============================================================================
// CLEAN CHEST ACCENTS (Zero messy floating back clutter!)
// ============================================================================

function buildCleanChestProp(propSet: StreetPropSetId): THREE.Group {
  const g = new THREE.Group();
  g.name = `StreetPropChest_${propSet}`;

  if (propSet === 'bakso_chef') {
    // Single unified Centong Bakso strapped diagonally across back (exact Oni Katana mount: z = -0.175!)
    const ladle = new THREE.Group();
    ladle.position.set(0, 0.07, -0.175);
    ladle.rotation.set(0, 0, -0.56);

    const woodMat = createToonMaterial({ color: 0x9c6234 });
    const steelMat = createToonMaterial({ color: 0xdce4ee });
    const hollowMat = createToonMaterial({ color: 0x626c7a });
    const redMat = createToonMaterial({ color: 0xd42626 });

    // All parts aligned strictly along local Y of `ladle` (zero floating or misaligned sub-parts!)
    addMerged(
      ladle,
      [cyl(0.017, 0.015, 0.22, 0, -0.22, 0, 0, 0, 0, 10)],
      woodMat,
      0.0045
    );
    addMerged(
      ladle,
      [cyl(0.019, 0.019, 0.028, 0, -0.34, 0, 0, 0, 0, 10)],
      redMat,
      0.004
    );
    addMerged(
      ladle,
      [
        cyl(0.012, 0.014, 0.36, 0, 0.06, 0, 0, 0, 0, 10),
        // Sleek stainless steel ladle cup sitting cleanly at the top end (+Y) above right shoulder!
        cyl(0.078, 0.052, 0.048, 0, 0.29, -0.018, Math.PI / 2, 0, 0, 16),
        sphere(0.056, 0, 0.29, -0.042, 1.0, 1.0, 0.5, 12, 8),
      ],
      steelMat,
      0.0055
    );
    // Shaded concave interior facing back (-Z) so it reads unmistakably as a soup ladle!
    addMerged(
      ladle,
      [cyl(0.066, 0.06, 0.01, 0, 0.29, -0.002, Math.PI / 2, 0, 0, 14)],
      hollowMat,
      0
    );
    g.add(ladle);
  } else if (propSet === 'peci_sultan') {
    // Authentic body-hugging Indonesian Selempang Sarung — generously cleared outside convex chest (+0.172) & back (-0.178) so ZERO clipping ever!
    const sarungMat = createToonMaterial({ map: getSarungWhipTexture(), color: 0xffffff });
    const goldMat = createToonMaterial({ color: 0xf4c438 });

    const loopPts = [
      new THREE.Vector3(-0.138, 0.226, 0.0),     // Left shoulder top
      new THREE.Vector3(-0.088, 0.158, 0.168),   // Front left upper chest
      new THREE.Vector3(0.02, 0.052, 0.174),     // Front center chest (clears convex torso cleanly!)
      new THREE.Vector3(0.128, -0.048, 0.158),   // Front right rib
      new THREE.Vector3(0.194, -0.112, 0.005),   // Right waist wrap
      new THREE.Vector3(0.128, -0.048, -0.168),  // Back right rib
      new THREE.Vector3(0.02, 0.058, -0.182),    // Back center (clears back torso cleanly!)
      new THREE.Vector3(-0.088, 0.162, -0.166),  // Back left shoulder blade
    ];
    const curve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal');

    // Twist-free flat folded-cloth ribbon aligned strictly tangent to torso surface
    const segs = 48;
    const ringSegs = 8;
    const halfW = 0.052;
    const halfT = 0.014;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const tmpP = new THREE.Vector3();
    const tmpT = new THREE.Vector3();
    const tmpOut = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpN = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      curve.getPointAt(u % 1, tmpP);
      curve.getTangentAt(u % 1, tmpT).normalize();
      tmpOut.set(tmpP.x, (tmpP.y - 0.04) * 0.55, tmpP.z).normalize();
      tmpSide.crossVectors(tmpT, tmpOut).normalize();
      tmpN.crossVectors(tmpSide, tmpT).normalize();

      for (let j = 0; j <= ringSegs; j++) {
        const a = (j / ringSegs) * Math.PI * 2;
        const cs = Math.cos(a) * halfW;
        const sn = Math.sin(a) * halfT;
        positions.push(
          tmpP.x + tmpSide.x * cs + tmpN.x * sn,
          tmpP.y + tmpSide.y * cs + tmpN.y * sn,
          tmpP.z + tmpSide.z * cs + tmpN.z * sn
        );
        uvs.push(u * 4.5, j / ringSegs);
      }
    }
    const stride = ringSegs + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < ringSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + j + 1;
        const d = i * stride + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    const sashGeo = new THREE.BufferGeometry();
    sashGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    sashGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    sashGeo.setIndex(indices);
    sashGeo.computeVertexNormals();

    const sashMesh = new THREE.Mesh(sashGeo, sarungMat);
    attachInkOutline(sashMesh, 0.0055, 0x0b0c10);
    g.add(sashMesh);

    // Neat tied sarung knot & soft draped cloth flap hanging cleanly at right waist!
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), sarungMat);
    knot.scale.set(0.85, 1.05, 1.15);
    knot.position.set(0.202, -0.115, 0.015);
    attachInkOutline(knot, 0.0048, 0x0b0c10);
    g.add(knot);

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, -0.12, 0.015),
      new THREE.Vector3(0.22, -0.185, 0.01),
      new THREE.Vector3(0.228, -0.255, -0.008),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 10, 0.026, 8, false);
    tailGeo.scale(0.62, 1.0, 1.45);
    tailGeo.translate(0.2 * (1 - 0.62), 0, 0);
    const tailMesh = new THREE.Mesh(tailGeo, sarungMat);
    attachInkOutline(tailMesh, 0.0045, 0x0b0c10);
    g.add(tailMesh);

    addMerged(
      g,
      [cyl(0.038, 0.038, 0.016, 0.202, -0.115, 0.015, 0, 0, Math.PI / 2, 12)],
      goldMat,
      0.003
    );
  } else if (propSet === 'pawang_bowl') {
    // Sleek wooden ritual bead necklace hugging front collar
    const redMat = createToonMaterial({ color: 0xb82222 });
    const beads: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const u = -1 + (i / 8) * 2;
      const bx = u * 0.12;
      const by = 0.175 - (1 - u * u) * 0.1;
      const bz = 0.124 + (1 - Math.abs(u)) * 0.02;
      beads.push(sphere(0.02, bx, by, bz, 1, 1, 1, 7, 6));
    }
    addMerged(g, beads, redMat, 0.0038);

    // Flush-mounted Golden Singing Bowl (Mangkok Kuningan) + unified Ritual Mallet on Back (Captain-Shield flat profile!)
    const bowlSet = new THREE.Group();
    bowlSet.position.set(0, 0.08, -0.172);

    const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0x7a5200, emissiveIntensity: 0.22 });
    const bronzeMat = createToonMaterial({ color: 0x9e6c16 });
    const woodMat = createToonMaterial({ color: 0x6b3c1d });

    // Slim flush bowl disc facing outward (-Z), zero bulky hump!
    addMerged(
      bowlSet,
      [
        cyl(0.135, 0.102, 0.048, 0, 0, -0.014, Math.PI / 2, 0, 0, 18),
        cyl(0.138, 0.136, 0.014, 0, 0, -0.036, Math.PI / 2, 0, 0, 18),
      ],
      goldMat,
      0.0055
    );
    // Recessed darker golden interior basin
    addMerged(
      bowlSet,
      [cyl(0.114, 0.095, 0.012, 0, 0, -0.04, Math.PI / 2, 0, 0, 16)],
      bronzeMat,
      0
    );

    // Unified striker mallet tucked cleanly diagonally across the bowl!
    const mallet = new THREE.Group();
    mallet.position.set(0, 0, -0.056);
    mallet.rotation.set(0, 0, -0.62);
    addMerged(
      mallet,
      [cyl(0.014, 0.013, 0.34, 0, 0, 0, 0, 0, 0, 9)],
      woodMat,
      0.004
    );
    addMerged(
      mallet,
      [sphere(0.034, 0, 0.175, 0, 1, 1.1, 1, 9, 7)],
      redMat,
      0.0045
    );
    bowlSet.add(mallet);
    g.add(bowlSet);
  } else if (propSet === 'cat_oyen') {
    // Cute red collar + gleaming golden jingle bell around neck (smooth wagging tail lives on Hips!)
    const redMat = createToonMaterial({ color: 0xd92626 });
    const goldMat = createToonMaterial({ color: 0xf7c93e });
    addMerged(
      g,
      [cyl(0.104, 0.11, 0.03, 0, 0.205, 0.008, 0.08, 0, 0, 14)],
      redMat,
      0.0048
    );
    addMerged(
      g,
      [sphere(0.036, 0, 0.178, 0.132, 1, 1, 1, 9, 7)],
      goldMat,
      0.0048
    );
  } else if (propSet === 'hansip_cap') {
    // Clean commander gold epaulettes + chest whistle
    const goldMat = createToonMaterial({ color: 0xf4c438 });
    const woodMat = createToonMaterial({ color: 0x8a5228 });
    const gripMat = createToonMaterial({ color: 0x181b22 });

    addMerged(
      g,
      [
        box(0.105, 0.02, 0.052, -0.155, 0.194, 0, 0, 0, 0.28),
        box(0.105, 0.02, 0.052, 0.155, 0.194, 0, 0, 0, -0.28),
        cyl(0.015, 0.013, 0.052, -0.06, 0.095, 0.14, 0, 0, Math.PI / 2, 8),
      ],
      goldMat,
      0.0038
    );

    // Single unified Wooden Pentungan strapped diagonally flush across the back (ALL parts on one local Y axis!)
    const baton = new THREE.Group();
    baton.position.set(0, 0.06, -0.172);
    baton.rotation.set(0, 0, 0.58);

    addMerged(
      baton,
      [cyl(0.022, 0.019, 0.42, 0, 0.08, 0, 0, 0, 0, 10)],
      woodMat,
      0.005
    );
    addMerged(
      baton,
      [
        cyl(0.02, 0.02, 0.14, 0, -0.2, 0, 0, 0, 0, 10),
        sphere(0.022, 0, -0.275, 0, 1, 1, 1, 8, 6),
      ],
      gripMat,
      0.0045
    );
    addMerged(
      baton,
      [
        cyl(0.026, 0.026, 0.022, 0, -0.125, 0, 0, 0, 0, 10),
        sphere(0.023, 0, 0.295, 0, 1, 0.85, 1, 8, 6),
      ],
      goldMat,
      0.004
    );
    g.add(baton);
  } else if (propSet === 'jukir_vest') {
    // Glowing Red-Orange Traffic Light Baton (Tongkat Parkir!) strapped cleanly on back + silver chest whistle!
    const baton = new THREE.Group();
    baton.position.set(0, 0.07, -0.172);
    baton.rotation.set(0, 0, -0.58);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
    const gripMat = createToonMaterial({ color: 0x1a1d24 });
    const silverMat = createToonMaterial({ color: 0xe2e8f0 });

    addMerged(baton, [cyl(0.022, 0.022, 0.36, 0, 0.1, 0, 0, 0, 0, 10)], glowMat, 0.0045);
    addMerged(
      baton,
      [
        cyl(0.024, 0.022, 0.16, 0, -0.16, 0, 0, 0, 0, 10),
        cyl(0.026, 0.026, 0.022, 0, 0.285, 0, 0, 0, 0, 10),
      ],
      gripMat,
      0.004
    );
    g.add(baton);
    // Silver parking whistle on chest!
    addMerged(
      g,
      [cyl(0.015, 0.013, 0.05, 0.055, 0.115, 0.145, 0, 0, Math.PI / 2, 8)],
      silverMat,
      0.0035
    );
  } else if (propSet === 'warkop_barista') {
    // Iconic Vintage Indonesian Hot-Water Thermos (Termos Warkop!) strapped diagonally cleanly on back!
    const thermos = new THREE.Group();
    thermos.position.set(0, 0.06, -0.185);
    thermos.rotation.set(0, 0, 0.42);
    const bodyMat = createToonMaterial({ color: 0xe64838 });
    const creamMat = createToonMaterial({ color: 0xf7efe0 });
    const lidMat = createToonMaterial({ color: 0x242833 });

    addMerged(
      thermos,
      [
        cyl(0.068, 0.068, 0.32, 0, 0, 0, 0, 0, 0, 14),
        // Classic curved side handle on thermos
        box(0.024, 0.18, 0.045, 0.078, 0.02, 0),
      ],
      bodyMat,
      0.0055
    );
    // Cream retro stripe band + glossy cup lid on top
    addMerged(
      thermos,
      [
        cyl(0.071, 0.071, 0.072, 0, 0.02, 0, 0, 0, 0, 14),
        cyl(0.054, 0.064, 0.075, 0, 0.195, 0, 0, 0, 0, 12),
      ],
      creamMat,
      0.004
    );
    addMerged(
      thermos,
      [cyl(0.07, 0.07, 0.024, 0, -0.17, 0, 0, 0, 0, 14)],
      lidMat,
      0.0035
    );
    g.add(thermos);
  } else if (propSet === 'pocong_street') {
    // Crimson street-hypebeast waist & back tie ribbons fluttering neatly on back!
    const redMat = createToonMaterial({ color: 0xd92c2c });
    addMerged(
      g,
      [
        sphere(0.032, 0, -0.06, -0.165, 1, 1, 0.7, 8, 6),
        box(0.028, 0.18, 0.012, -0.032, -0.15, -0.175, 0.22, 0, 0.26),
        box(0.028, 0.18, 0.012, 0.032, -0.15, -0.175, 0.22, 0, -0.26),
      ],
      redMat,
      0.0045
    );
  } else if (propSet === 'warteg_king') {
    // Legendary Giant Steel Wajan (Wok Shield!) mounted flush flat on back like Captain America's shield!
    const wok = new THREE.Group();
    wok.position.set(0, 0.08, -0.185);
    const steelMat = createToonMaterial({ color: 0x3b404a });
    const rimMat = createToonMaterial({ color: 0x9aa4b2 });
    const handleMat = createToonMaterial({ color: 0x16181e });

    // Convex wok shell facing back (-Z)
    addMerged(
      wok,
      [
        sphere(0.195, 0, 0, 0.02, 1.0, 1.0, 0.34, 16, 10),
        cyl(0.198, 0.196, 0.018, 0, 0, 0.016, Math.PI / 2, 0, 0, 20),
      ],
      steelMat,
      0.006
    );
    // Polished steel outer ring highlight
    addMerged(
      wok,
      [cyl(0.14, 0.14, 0.01, 0, 0, -0.044, Math.PI / 2, 0, 0, 16)],
      rimMat,
      0
    );
    // Twin iconic wok ear handles on left & right sides!
    addMerged(
      wok,
      [
        box(0.065, 0.022, 0.026, -0.22, 0, 0.015),
        box(0.065, 0.022, 0.026, 0.22, 0, 0.015),
      ],
      handleMat,
      0.0045
    );
    g.add(wok);
  } else if (propSet === 'sultan_festival') {
    // Stage 20 Grand Boss: Sculpted Golden Royal Shoulder Pauldrons + Glowing Festival Sun-Emblem on Back!
    const goldMat = createToonMaterial({ color: 0xf6c438, emissive: 0x8a5c00, emissiveIntensity: 0.28 });
    const crimsonMat = createToonMaterial({ color: 0xc91b24 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x4cf7ff });

    addMerged(
      g,
      [
        // Royal curved shoulder pauldrons
        sphere(0.095, -0.202, 0.175, 0, 1.15, 0.68, 1.05, 11, 8),
        sphere(0.095, 0.202, 0.175, 0, 1.15, 0.68, 1.05, 11, 8),
        // 8-point Golden Festival Sun Crest mounted cleanly on back!
        box(0.17, 0.17, 0.022, 0, 0.09, -0.175, 0, 0, 0),
        box(0.17, 0.17, 0.022, 0, 0.09, -0.175, 0, 0, Math.PI / 4),
      ],
      goldMat,
      0.0055
    );
    addMerged(
      g,
      [cyl(0.068, 0.068, 0.026, 0, 0.09, -0.186, Math.PI / 2, 0, 0, 14)],
      crimsonMat,
      0.004
    );
    addMerged(
      g,
      [cyl(0.036, 0.036, 0.03, 0, 0.09, -0.192, Math.PI / 2, 0, 0, 12)],
      cyanMat,
      0
    );
  }
  return g;
}

// ============================================================================
// HIPS PROPS (Attached directly to `Hips` bone — lower back / waist level!)
// ============================================================================

export function buildStreetPropHipsGear(propSet: StreetPropSetId): THREE.Group | null {
  if (propSet === 'cat_oyen') {
    // Smooth continuous curved Cat Tail rooted right at the tailbone (Hips local y=-0.02, z=-0.125)!
    const root = new THREE.Group();
    root.name = 'StreetPropHips_CatTail';
    root.position.set(0, -0.03, -0.125);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, 0.02),
      new THREE.Vector3(0, -0.06, -0.12),
      new THREE.Vector3(0, -0.02, -0.25),
      new THREE.Vector3(0, 0.11, -0.33),
      new THREE.Vector3(0, 0.24, -0.31),
      new THREE.Vector3(0, 0.31, -0.25),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.03, 10, false);
    const tailMat = createToonMaterial({ map: getCatTailTexture(), color: 0xffffff });
    const tailMesh = new THREE.Mesh(tubeGeo, tailMat);
    attachInkOutline(tailMesh, 0.006, 0x0b0c10);
    root.add(tailMesh);

    // Smooth rounded cream tail tip ball capping the end of the TubeGeometry seamlessly
    const tipMat = createToonMaterial({ color: 0xfdf5e6 });
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), tipMat);
    tip.position.set(0, 0.31, -0.25);
    attachInkOutline(tip, 0.0055, 0x0b0c10);
    root.add(tip);

    return root;
  }

  if (propSet === 'hansip_cap') {
    // Sleek compact tactical Walkie-Talkie clipped neatly to left hip belt!
    const root = new THREE.Group();
    root.name = 'StreetPropHips_HansipRadio';
    const darkMat = createToonMaterial({ color: 0x1c1f26 });
    const accMat = createToonMaterial({ color: 0xf4c438 });
    addMerged(
      root,
      [
        box(0.048, 0.115, 0.056, -0.165, 0.02, 0.01),
        cyl(0.007, 0.009, 0.14, -0.165, 0.135, 0.01, 0, 0, 0.08, 6),
      ],
      darkMat,
      0.004
    );
    addMerged(
      root,
      [box(0.052, 0.024, 0.03, -0.165, 0.052, 0.028)],
      accMat,
      0
    );
    return root;
  }

  return null;
}

// ============================================================================
// HANDHELD WEAPONS! (Attached to `Hand_R` / `Hand_L` bones — swung in combat!)
// Hand bone local space: wrist at (0,0,0), fist center at (0, 0.055, 0.02).
// Extending along local +Z points weapons cleanly UP & FORWARD from the grip!
// ============================================================================

export function buildStreetPropRightHandWeapon(_propSet: StreetPropSetId): THREE.Group | null {
  // Back-mounted unified props keep all 7 martial arts stances & boxing/kick animations 100% clean!
  return null;
}

export function buildStreetPropLeftHandWeapon(_propSet: StreetPropSetId): THREE.Group | null {
  return null;
}

export function buildStreetPropHeadGear(propSet: StreetPropSetId): THREE.Group {
  switch (propSet) {
    case 'bakso_chef':
      return buildBaksoHead();
    case 'peci_sultan':
      return buildPeciHead();
    case 'pawang_bowl':
      return buildPawangHead();
    case 'cat_oyen':
      return buildCatOyenHead();
    case 'hansip_cap':
      return buildHansipHead();
    case 'jukir_vest':
      return buildJukirHead();
    case 'warkop_barista':
      return buildWarkopHead();
    case 'pocong_street':
      return buildPocongHead();
    case 'warteg_king':
      return buildWartegHead();
    case 'sultan_festival':
      return buildSultanFestivalHead();
  }
}

export function buildStreetPropChestGear(propSet: StreetPropSetId): THREE.Group {
  return buildCleanChestProp(propSet);
}

/** Whether this prop set uses a handheld right-hand melee weapon (enables weapon-swing combat animations!). */
export function streetPropHasWeapon(_propSet?: StreetPropSetId): boolean {
  return false;
}

/** Only full mascot heads / enclosed helmets hide the fighter's hair — hats like Peci, Caping & Chef Hat keep hair! */
export function streetPropHidesHair(propSet: StreetPropSetId): boolean {
  return propSet === 'cat_oyen' || propSet === 'hansip_cap' || propSet === 'pocong_street' || propSet === 'warkop_barista';
}
