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

/** Creates a smoothly curved flattened cloth ribbon tail along a 3D Catmull-Rom curve. */
function makeRibbonTail(
  pts: THREE.Vector3[],
  width: number,
  thickness: number,
  mat: THREE.Material,
  outlineThickness = 0.004
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 14;
  const ringSegs = 6;
  const halfW = width * 0.5;
  const halfT = thickness * 0.5;
  const positions: number[] = [];
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const refZ = new THREE.Vector3(0, 0, -1);

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const taper = 1 - u * 0.25;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t).normalize();
    side.crossVectors(refZ, t);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    else side.normalize();
    norm.crossVectors(t, side).normalize();

    for (let j = 0; j <= ringSegs; j++) {
      const a = (j / ringSegs) * Math.PI * 2;
      const cs = Math.cos(a) * halfW * taper;
      const sn = Math.sin(a) * halfT;
      positions.push(
        p.x + side.x * cs + norm.x * sn,
        p.y + side.y * cs + norm.y * sn,
        p.z + side.z * cs + norm.z * sn
      );
    }
  }
  const stride = ringSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  if (outlineThickness > 0) attachInkOutline(mesh, outlineThickness, 0x0b0c10);
  return mesh;
}

/** Adds sleek fitted street sunglasses with proper side temple arms hugging the temples. */
function addFittedShades(
  g: THREE.Group,
  frameMat: THREE.Material,
  lensMat: THREE.Material
): void {
  addMerged(
    g,
    [
      box(0.162, 0.013, 0.016, 0, 0.102, 0.113),
      box(0.011, 0.011, 0.102, -0.091, 0.098, 0.062),
      box(0.011, 0.011, 0.102, 0.091, 0.098, 0.062),
    ],
    frameMat,
    0.0032
  );
  addMerged(
    g,
    [
      box(0.059, 0.035, 0.015, -0.043, 0.094, 0.115),
      box(0.059, 0.035, 0.015, 0.043, 0.094, 0.115),
    ],
    lensMat,
    0.0032
  );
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

/** 1. JURAGAN BAKSO — Snug fitted oval Chef Toque Hat (hugs forehead/temples cleanly, zero overhang!) */
function buildBaksoHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Bakso';
  const whiteMat = createToonMaterial({ color: 0xf7f3ea });
  const redMat = createToonMaterial({ color: 0xd42626 });

  // Snug oval crimson chef headband hugging forehead/temples cleanly
  const band = normGeo(new THREE.CylinderGeometry(0.112, 0.11, 0.044, 18));
  band.scale(0.98, 1.0, 1.07);
  band.rotateX(-0.04);
  band.rotateZ(0.025);
  band.translate(0, 0.164, 0.0);
  addMerged(g, [band], redMat, 0.005);

  // Puffy pleated chef crown sitting flush right on top of the band
  const neck = normGeo(new THREE.CylinderGeometry(0.112, 0.106, 0.064, 16));
  neck.scale(0.98, 1.0, 1.06);
  neck.rotateX(-0.04);
  neck.rotateZ(0.025);
  neck.translate(0, 0.21, -0.004);

  const puffs: THREE.BufferGeometry[] = [
    neck,
    sphere(0.104, 0, 0.264, -0.006, 1.08, 0.68, 1.06, 12, 8),
    sphere(0.058, -0.064, 0.26, 0.025, 1, 0.85, 1, 8, 6),
    sphere(0.058, 0.064, 0.26, 0.025, 1, 0.85, 1, 8, 6),
    sphere(0.058, 0, 0.27, 0.064, 1, 0.82, 1, 8, 6),
    sphere(0.06, 0, 0.262, -0.068, 1, 0.85, 1, 8, 6),
  ];
  addMerged(g, puffs, whiteMat, 0.0055);
  return g;
}

/** 2. SULTAN SARUNG & PECI — Authentic Sculpted Oval Velvet Black Peci (Songkok) + Fitted Shades! */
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
  const goldPin = box(0.025, 0.025, 0.012, 0, 0.192, 0.122, 0, 0, Math.PI / 4);
  addMerged(g, [goldRim, goldPin], goldMat, 0.0035);

  // Cool dark retro sunglasses sitting flush over eyes with snug temple arms
  addFittedShades(g, frameMat, lensMat);
  return g;
}

/** 3. DUKUN PAWANG HUJAN — Wide Woven Bamboo Caping + Cleanly Hung Yellow Talisman! */
function buildPawangHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Pawang';
  const bambooMat = createToonMaterial({ color: 0xd9a854 });
  const rimMat = createToonMaterial({ color: 0x6b421f });
  const redMat = createToonMaterial({ color: 0xc92222 });
  const talismanMat = createToonMaterial({ color: 0xffe46b });

  addMerged(
    g,
    [cone(0.315, 0.175, 0, 0.266, -0.008, -0.05, 0, 0, 18)],
    bambooMat,
    0.0065
  );
  addMerged(
    g,
    [
      cyl(0.318, 0.322, 0.016, 0, 0.18, -0.008, -0.05, 0, 0, 18),
      // Snug woven inner headband hugging crown cleanly
      cyl(0.11, 0.11, 0.036, 0, 0.172, -0.004, 0, 0, 0, 14),
    ],
    rimMat,
    0.005
  );
  addMerged(
    g,
    [sphere(0.026, 0, 0.356, -0.015, 1, 1.15, 1, 8, 6)],
    redMat,
    0.0045
  );
  // Yellow paper talisman suspended cleanly below brim with thin red cord (zero poking through top!)
  addMerged(
    g,
    [box(0.048, 0.102, 0.007, 0.122, 0.118, 0.252, 0.08, -0.24, -0.06)],
    talismanMat,
    0.0038
  );
  addMerged(
    g,
    [
      cyl(0.004, 0.004, 0.022, 0.122, 0.172, 0.252, 0, 0, 0, 6),
      box(0.014, 0.068, 0.01, 0.122, 0.118, 0.255, 0.08, -0.24, -0.06),
      box(0.032, 0.012, 0.01, 0.122, 0.142, 0.255, 0.08, -0.24, -0.06),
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
      // Plush orange mascot neck sleeve sealing seamlessly down into red collar (zero human neck!)
      cyl(0.098, 0.106, 0.105, 0, -0.025, 0.0, 0.04, 0, 0, 14),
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

/** 5. KOMANDAN HANSIP 3000 — Sculpted Olive Hansip Helmet with Curved Peak Visor & Gold Commander Star! */
function buildHansipHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Hansip';
  const hansipGreen = createToonMaterial({ color: 0x3b6e3c });
  const darkGreen = createToonMaterial({ color: 0x224224 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });

  const dome = normGeo(new THREE.SphereGeometry(0.124, 16, 10));
  dome.scale(1.0, 0.88, 1.07);
  dome.translate(0, 0.164, -0.004);
  const rim = normGeo(new THREE.CylinderGeometry(0.124, 0.13, 0.032, 18));
  rim.scale(1.0, 1.0, 1.07);
  rim.rotateX(0.04);
  rim.translate(0, 0.146, -0.004);
  addMerged(g, [dome, rim], hansipGreen, 0.006);

  // Curved fitted helmet band + rounded cap peak visor (no blocky side overhangs!)
  const band = normGeo(new THREE.CylinderGeometry(0.126, 0.129, 0.016, 18));
  band.scale(1.0, 1.0, 1.075);
  band.rotateX(0.04);
  band.translate(0, 0.154, -0.004);

  const visor = normGeo(new THREE.CylinderGeometry(0.104, 0.108, 0.013, 16));
  visor.scale(0.95, 1.0, 0.78);
  visor.rotateX(0.16);
  visor.translate(0, 0.142, 0.095);
  addMerged(g, [band, visor], darkGreen, 0.0045);

  // Gold commander star badge sitting flush on brow
  addMerged(
    g,
    [
      box(0.04, 0.04, 0.014, 0, 0.194, 0.124, -0.18, 0, 0),
      box(0.04, 0.04, 0.014, 0, 0.194, 0.124, -0.18, 0, Math.PI / 4),
    ],
    goldMat,
    0.0038
  );
  return g;
}

/** 6. JUKIR SAKTI — Cleanly Seated Outdoor Bucket Hat (Topi Rimba Parkir) + Fitted Shades! */
function buildJukirHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Jukir';
  const hatMat = createToonMaterial({ color: 0x263244 });
  const orangeMat = createToonMaterial({ color: 0xff6b1a });
  const frameMat = createToonMaterial({ color: 0x141820 });
  const lensMat = createToonMaterial({ color: 0x1c2536 });

  // Cleanly raised bucket hat dome + soft rounded top cap + sleek sloped brim clearing eyebrows
  const dome = normGeo(new THREE.CylinderGeometry(0.102, 0.114, 0.078, 18));
  dome.scale(0.98, 1.0, 1.06);
  dome.rotateX(-0.04);
  dome.translate(0, 0.208, -0.003);

  const topCap = normGeo(new THREE.SphereGeometry(0.102, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  topCap.scale(0.98, 0.22, 1.06);
  topCap.rotateX(-0.04);
  topCap.translate(0, 0.246, -0.005);

  const brim = normGeo(new THREE.CylinderGeometry(0.114, 0.176, 0.034, 20));
  brim.scale(0.98, 1.0, 1.06);
  brim.rotateX(-0.04);
  brim.translate(0, 0.16, 0.0);

  addMerged(g, [dome, topCap, brim], hatMat, 0.0052);

  // Reflective neon-orange safety band hugging bucket hat cleanly
  const band = normGeo(new THREE.CylinderGeometry(0.113, 0.116, 0.017, 18));
  band.scale(0.99, 1.0, 1.07);
  band.rotateX(-0.04);
  band.translate(0, 0.178, -0.002);
  addMerged(g, [band], orangeMat, 0.003);

  // Fitted street shades WITH proper side temple arms!
  addFittedShades(g, frameMat, lensMat);
  return g;
}

/** 7. BARISTA WARKOP — Snug Ribbed Fisherman Beanie (Kupluk) + Round Gold Hipster Glasses with Temple Arms! */
function buildWarkopHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Warkop';
  const beanieMat = createToonMaterial({ color: 0x5c3620 });
  const cuffMat = createToonMaterial({ color: 0x3b2214 });
  const frameMat = createToonMaterial({ color: 0xd9a84e });

  // Snug oval ribbed fisherman beanie hugging crown smoothly + small stitched crown button
  const dome = normGeo(new THREE.SphereGeometry(0.116, 16, 10));
  dome.scale(0.98, 0.94, 1.06);
  dome.rotateX(-0.06);
  dome.translate(0, 0.16, -0.005);

  const crownBtn = normGeo(new THREE.SphereGeometry(0.02, 8, 6));
  crownBtn.scale(1.0, 0.65, 1.0);
  crownBtn.translate(0, 0.264, -0.016);
  addMerged(g, [dome, crownBtn], beanieMat, 0.0055);

  const cuff = normGeo(new THREE.CylinderGeometry(0.118, 0.12, 0.04, 18));
  cuff.scale(0.99, 1.0, 1.07);
  cuff.rotateX(-0.06);
  cuff.translate(0, 0.156, -0.004);
  addMerged(g, [cuff], cuffMat, 0.0042);

  // Hipster round gold-rimmed spectacles WITH proper bridge & thin temple arms back to the ears!
  const lRing = normGeo(new THREE.TorusGeometry(0.025, 0.0045, 6, 14));
  lRing.translate(-0.041, 0.096, 0.115);
  const rRing = normGeo(new THREE.TorusGeometry(0.025, 0.0045, 6, 14));
  rRing.translate(0.041, 0.096, 0.115);
  addMerged(
    g,
    [
      lRing,
      rRing,
      box(0.032, 0.006, 0.007, 0, 0.098, 0.115),
      box(0.007, 0.007, 0.098, -0.088, 0.098, 0.066),
      box(0.007, 0.007, 0.098, 0.088, 0.098, 0.066),
      box(0.024, 0.006, 0.007, -0.076, 0.098, 0.113),
      box(0.024, 0.006, 0.007, 0.076, 0.098, 0.113),
    ],
    frameMat,
    0.0022
  );
  return g;
}

/** 8. HYPEBEAST POCONG — Ultra-Clean Snug Cream Kafan Hood + Cute Jambul Top-Knot + Shades (ZERO floating chin ring!) */
function buildPocongHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Pocong';
  const clothMat = createToonMaterial({ color: 0xf4eee0 });
  const ropeMat = createToonMaterial({ color: 0xd92c2c });
  const frameMat = createToonMaterial({ color: 0x111318 });
  const lensMat = createToonMaterial({ color: 0x1b2130 });

  // Snug wrapped kafan cloth hood enveloping crown, ears & nape cleanly into neck + iconic Jambul top-knot!
  const hoodCrown = normGeo(new THREE.SphereGeometry(0.119, 16, 12));
  hoodCrown.scale(1.02, 1.03, 1.06);
  hoodCrown.translate(0, 0.134, -0.01);

  // Smooth tapered cloth nape wrap covering the back/sides seamlessly down toward the collar
  const napeWrap = normGeo(new THREE.CylinderGeometry(0.102, 0.082, 0.072, 16));
  napeWrap.scale(1.0, 1.0, 0.96);
  napeWrap.rotateX(0.12);
  napeWrap.translate(0, 0.068, -0.026);

  // Cute sculpted Jambul Pocong top-knot bun standing neatly on the crown!
  const jambulNeck = cyl(0.027, 0.044, 0.056, 0, 0.252, -0.008, -0.06, 0, 0, 12);
  const jambulPuff = sphere(0.052, 0, 0.312, -0.012, 0.95, 1.18, 0.95, 12, 9);
  const tuftL = sphere(0.028, -0.026, 0.33, -0.012, 0.95, 1.25, 0.85, 8, 6);
  const tuftR = sphere(0.028, 0.026, 0.33, -0.012, 0.95, 1.25, 0.85, 8, 6);

  addMerged(g, [hoodCrown, napeWrap, jambulNeck, jambulPuff, tuftL, tuftR], clothMat, 0.006);

  // Crisp crimson street-hypebeast tie cord cinching the Jambul top-knot + neat tiny back knot bow
  addMerged(
    g,
    [
      cyl(0.036, 0.038, 0.018, 0, 0.27, -0.01, -0.06, 0, 0, 14),
      sphere(0.016, 0, 0.27, -0.046, 1.1, 0.9, 0.8, 8, 6),
      box(0.013, 0.044, 0.007, -0.014, 0.25, -0.055, 0.24, 0, 0.3),
      box(0.013, 0.044, 0.007, 0.014, 0.25, -0.055, 0.24, 0, -0.3),
    ],
    ropeMat,
    0.0035
  );

  // Cool hypebeast dark shades with proper temple arms!
  addFittedShades(g, frameMat, lensMat);
  return g;
}

/** 9. RAJA WARTEG — Snug Oval Street Chef Headband (Ikat Kepala) with Flowing Curved Cloth Tails! */
function buildWartegHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Warteg';
  const blueMat = createToonMaterial({ color: 0x1b65b8 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });

  const band = normGeo(new THREE.CylinderGeometry(0.112, 0.111, 0.042, 18));
  band.scale(0.98, 1.0, 1.06);
  band.translate(0, 0.156, 0.002);

  addMerged(
    g,
    [band, sphere(0.024, 0, 0.154, -0.122, 1.1, 0.9, 0.85, 8, 6)],
    blueMat,
    0.0048
  );

  // Flowing curved cloth headband tails draping organically right out of the back knot!
  g.add(
    makeRibbonTail(
      [
        new THREE.Vector3(-0.006, 0.152, -0.122),
        new THREE.Vector3(-0.028, 0.118, -0.148),
        new THREE.Vector3(-0.046, 0.062, -0.166),
        new THREE.Vector3(-0.052, 0.012, -0.162),
      ],
      0.024,
      0.009,
      blueMat,
      0.0038
    )
  );
  g.add(
    makeRibbonTail(
      [
        new THREE.Vector3(0.006, 0.152, -0.122),
        new THREE.Vector3(0.028, 0.122, -0.146),
        new THREE.Vector3(0.048, 0.072, -0.164),
        new THREE.Vector3(0.058, 0.028, -0.158),
      ],
      0.024,
      0.009,
      blueMat,
      0.0038
    )
  );

  // Bold gold forehead stripe & Warteg medallion hugging the headband cleanly
  const stripe = normGeo(new THREE.CylinderGeometry(0.114, 0.114, 0.011, 18));
  stripe.scale(0.985, 1.0, 1.065);
  stripe.translate(0, 0.156, 0.002);
  addMerged(
    g,
    [stripe, cyl(0.026, 0.026, 0.012, 0, 0.157, 0.118, Math.PI / 2, 0, 0, 12)],
    goldMat,
    0.0032
  );
  return g;
}

/** 10. SULTAN FESTIVAL (STAGE 20 GRAND BOSS) — Ornate 360° Golden Nusantara Festival Crown! */
function buildSultanFestivalHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_SultanFestival';
  const goldMat = createToonMaterial({ color: 0xf6c438, emissive: 0x8a5c00, emissiveIntensity: 0.26 });
  const crimsonMat = createToonMaterial({ color: 0xc91b24 });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0x4cf7ff });

  // Fitted velvet crimson inner crown cap sitting cleanly inside the gold diadem
  const cap = normGeo(new THREE.SphereGeometry(0.109, 16, 10));
  cap.scale(0.98, 0.85, 1.04);
  cap.translate(0, 0.176, -0.002);
  addMerged(g, [cap], crimsonMat, 0.005);

  const diadem = normGeo(new THREE.CylinderGeometry(0.115, 0.113, 0.04, 18));
  diadem.scale(0.985, 1.0, 1.045);
  diadem.translate(0, 0.168, -0.001);

  const goldParts: THREE.BufferGeometry[] = [
    diadem,
    // 6 symmetric royal crown spikes seated squarely on the diadem ring (front, sides & back!)
    cone(0.032, 0.104, 0, 0.236, 0.108, -0.1, 0, 0, 5),
    cone(0.027, 0.086, -0.088, 0.226, 0.064, -0.06, 0, 0.22, 5),
    cone(0.027, 0.086, 0.088, 0.226, 0.064, -0.06, 0, -0.22, 5),
    cone(0.024, 0.076, -0.096, 0.22, -0.052, 0.08, 0, 0.24, 5),
    cone(0.024, 0.076, 0.096, 0.22, -0.052, 0.08, 0, -0.24, 5),
    cone(0.026, 0.082, 0, 0.224, -0.108, 0.1, 0, 0, 5),
    // Connected royal finial stem + gleaming top orb on velvet cap
    cyl(0.01, 0.022, 0.026, 0, 0.268, -0.002, 0, 0, 0, 10),
    sphere(0.024, 0, 0.292, -0.002, 1, 1, 1, 10, 8),
  ];
  addMerged(g, goldParts, goldMat, 0.0048);

  // Glowing cyan festival jewel seated cleanly on front brow diadem!
  addMerged(
    g,
    [sphere(0.02, 0, 0.184, 0.12, 0.85, 1.18, 0.62, 8, 6)],
    gemMat,
    0.0032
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
    // Sleek Centong Bakso strapped diagonally flush across the back with leather strap clasp!
    const ladle = new THREE.Group();
    ladle.position.set(0, 0.055, -0.166);
    ladle.rotation.set(0, 0, -0.52);

    const woodMat = createToonMaterial({ color: 0x9c6234 });
    const steelMat = createToonMaterial({ color: 0xdce4ee });
    const strapMat = createToonMaterial({ color: 0x22262e });
    const redMat = createToonMaterial({ color: 0xd42626 });

    // Wooden handle + crimson hanging end-cap
    addMerged(
      ladle,
      [cyl(0.016, 0.014, 0.21, 0, -0.21, 0, 0, 0, 0, 10)],
      woodMat,
      0.0042
    );
    addMerged(
      ladle,
      [cyl(0.018, 0.018, 0.026, 0, -0.325, 0, 0, 0, 0, 10)],
      redMat,
      0.0038
    );
    // Small dark strap clip securing shaft cleanly to the back
    addMerged(
      ladle,
      [box(0.038, 0.026, 0.026, 0, 0.0, 0.012)],
      strapMat,
      0.003
    );
    // Stainless steel shaft + sculpted convex ladle scoop dome facing outward (-Z, zero z-fighting!)
    const scoopDome = normGeo(
      new THREE.SphereGeometry(0.072, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)
    );
    scoopDome.rotateX(-Math.PI / 2);
    scoopDome.scale(1.0, 1.0, 0.68);
    scoopDome.translate(0, 0.285, -0.004);

    addMerged(
      ladle,
      [
        cyl(0.011, 0.013, 0.35, 0, 0.055, 0, 0, 0, 0, 10),
        cyl(0.074, 0.074, 0.012, 0, 0.285, -0.004, Math.PI / 2, 0, 0, 18),
        scoopDome,
      ],
      steelMat,
      0.005
    );
    g.add(ladle);
  } else if (propSet === 'peci_sultan') {
    // Authentic body-hugging Indonesian Selempang Sarung — sleek flat folded cloth loop clearing front & back cleanly!
    const sarungMat = createToonMaterial({ map: getSarungWhipTexture(), color: 0xffffff });
    const goldMat = createToonMaterial({ color: 0xf4c438 });

    const loopPts = [
      new THREE.Vector3(-0.136, 0.226, 0.0),     // Left shoulder top
      new THREE.Vector3(-0.085, 0.162, 0.176),   // Front left upper chest
      new THREE.Vector3(0.02, 0.056, 0.184),     // Front center chest (guaranteed clear of convex chest!)
      new THREE.Vector3(0.13, -0.044, 0.168),    // Front right rib
      new THREE.Vector3(0.186, -0.108, 0.005),   // Right waist wrap
      new THREE.Vector3(0.13, -0.044, -0.172),   // Back right rib
      new THREE.Vector3(0.02, 0.06, -0.184),     // Back center (flush & clear of back torso!)
      new THREE.Vector3(-0.085, 0.165, -0.172),  // Back left shoulder blade
    ];
    const curve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal');

    const segs = 48;
    const ringSegs = 8;
    const halfW = 0.05;
    const halfT = 0.011;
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
    attachInkOutline(sashMesh, 0.005, 0x0b0c10);
    g.add(sashMesh);

    // Snug tied sarung knot & soft draped cloth flap locked right onto right waist!
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), sarungMat);
    knot.scale.set(0.82, 1.02, 1.12);
    knot.position.set(0.188, -0.108, 0.012);
    attachInkOutline(knot, 0.0045, 0x0b0c10);
    g.add(knot);

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.014, -0.064, -0.004),
      new THREE.Vector3(0.018, -0.132, -0.014),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 10, 0.024, 8, false);
    tailGeo.scale(0.58, 1.0, 1.35);
    tailGeo.translate(0.188, -0.112, 0.012);
    const tailMesh = new THREE.Mesh(tailGeo, sarungMat);
    attachInkOutline(tailMesh, 0.0042, 0x0b0c10);
    g.add(tailMesh);

    addMerged(
      g,
      [cyl(0.035, 0.035, 0.014, 0.188, -0.108, 0.012, 0, 0, Math.PI / 2, 12)],
      goldMat,
      0.003
    );
  } else if (propSet === 'pawang_bowl') {
    // Wooden ritual prayer bead necklace pushed cleanly forward outside convex chest!
    const redMat = createToonMaterial({ color: 0xb82222 });
    const beads: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const u = -1 + (i / 8) * 2;
      const bx = u * 0.118;
      const by = 0.184 - (1 - u * u) * 0.082;
      const bz = 0.132 + (1 - Math.abs(u)) * 0.036;
      beads.push(sphere(0.018, bx, by, bz, 1, 1, 1, 7, 6));
    }
    addMerged(g, beads, redMat, 0.0035);

    // Flush-mounted Golden Singing Bowl (Mangkok Kuningan) properly flared outward (-Z) + tucked mallet!
    const bowlSet = new THREE.Group();
    bowlSet.position.set(0, 0.072, -0.162);

    const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0x7a5200, emissiveIntensity: 0.22 });
    const bronzeMat = createToonMaterial({ color: 0x9e6c16 });
    const woodMat = createToonMaterial({ color: 0x6b3c1d });
    const strapMat = createToonMaterial({ color: 0x241a14 });

    // Narrow base flush on back (+Z), flaring gracefully outward to an open sculpted golden torus rim (-Z)!
    const bowlRim = normGeo(new THREE.TorusGeometry(0.13, 0.0085, 8, 22));
    bowlRim.translate(0, 0, -0.039);
    addMerged(
      bowlSet,
      [
        cyl(0.13, 0.092, 0.042, 0, 0, -0.017, -Math.PI / 2, 0, 0, 18),
        bowlRim,
      ],
      goldMat,
      0.005
    );
    // Recessed bronze interior cleanly visible inside the open golden torus rim!
    addMerged(
      bowlSet,
      [cyl(0.118, 0.118, 0.004, 0, 0, -0.04, -Math.PI / 2, 0, 0, 18)],
      bronzeMat,
      0
    );
    // Small mounting strap behind bowl
    addMerged(bowlSet, [box(0.034, 0.09, 0.016, 0, 0, 0.006)], strapMat, 0);

    // Unified striker mallet tucked cleanly across the rim!
    const mallet = new THREE.Group();
    mallet.position.set(0, 0, -0.05);
    mallet.rotation.set(0, 0, -0.58);
    addMerged(
      mallet,
      [cyl(0.013, 0.012, 0.32, 0, 0, 0, 0, 0, 0, 9)],
      woodMat,
      0.0038
    );
    addMerged(
      mallet,
      [sphere(0.03, 0, 0.165, 0, 1, 1.08, 1, 9, 7)],
      redMat,
      0.0042
    );
    bowlSet.add(mallet);
    g.add(bowlSet);
  } else if (propSet === 'cat_oyen') {
    // Plush orange fur collar seal + cute red collar + gleaming golden jingle bell (zero bare neck!)
    const orangeMat = createToonMaterial({ color: 0xf28524 });
    const redMat = createToonMaterial({ color: 0xd92626 });
    const goldMat = createToonMaterial({ color: 0xf7c93e });
    addMerged(
      g,
      [cyl(0.096, 0.114, 0.072, 0, 0.218, 0.004, 0.06, 0, 0, 14)],
      orangeMat,
      0.0048
    );
    addMerged(
      g,
      [cyl(0.106, 0.112, 0.032, 0, 0.205, 0.008, 0.08, 0, 0, 14)],
      redMat,
      0.0048
    );
    addMerged(
      g,
      [sphere(0.034, 0, 0.18, 0.142, 1, 1, 1, 9, 7)],
      goldMat,
      0.0045
    );
  } else if (propSet === 'hansip_cap') {
    // Clean commander gold epaulettes + chest whistle (cleared outside front chest!)
    const goldMat = createToonMaterial({ color: 0xf4c438 });
    const woodMat = createToonMaterial({ color: 0x8a5228 });
    const gripMat = createToonMaterial({ color: 0x181b22 });

    addMerged(
      g,
      [
        box(0.098, 0.018, 0.048, -0.152, 0.194, 0, 0, 0, 0.28),
        box(0.098, 0.018, 0.048, 0.152, 0.194, 0, 0, 0, -0.28),
        cyl(0.014, 0.012, 0.048, -0.058, 0.102, 0.16, 0, 0, Math.PI / 2, 8),
      ],
      goldMat,
      0.0036
    );

    // Single unified Wooden Pentungan strapped flush across the back with leather clip!
    const baton = new THREE.Group();
    baton.position.set(0, 0.055, -0.164);
    baton.rotation.set(0, 0, 0.56);

    addMerged(
      baton,
      [cyl(0.02, 0.018, 0.4, 0, 0.075, 0, 0, 0, 0, 10)],
      woodMat,
      0.0048
    );
    addMerged(
      baton,
      [
        cyl(0.019, 0.019, 0.135, 0, -0.19, 0, 0, 0, 0, 10),
        sphere(0.021, 0, -0.26, 0, 1, 1, 1, 8, 6),
        box(0.042, 0.028, 0.028, 0, 0.0, 0.012),
      ],
      gripMat,
      0.0042
    );
    addMerged(
      baton,
      [
        cyl(0.024, 0.024, 0.02, 0, -0.12, 0, 0, 0, 0, 10),
        sphere(0.021, 0, 0.28, 0, 1, 0.85, 1, 8, 6),
      ],
      goldMat,
      0.0038
    );
    g.add(baton);
  } else if (propSet === 'jukir_vest') {
    // Glowing Red-Orange Traffic Light Baton strapped flush on back with clip + silver chest whistle!
    const baton = new THREE.Group();
    baton.position.set(0, 0.06, -0.164);
    baton.rotation.set(0, 0, -0.54);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
    const gripMat = createToonMaterial({ color: 0x1a1d24 });
    const silverMat = createToonMaterial({ color: 0xe2e8f0 });

    addMerged(baton, [cyl(0.019, 0.019, 0.34, 0, 0.095, 0, 0, 0, 0, 10)], glowMat, 0.0042);
    addMerged(
      baton,
      [
        cyl(0.021, 0.019, 0.15, 0, -0.15, 0, 0, 0, 0, 10),
        cyl(0.023, 0.023, 0.02, 0, 0.27, 0, 0, 0, 0, 10),
        box(0.04, 0.026, 0.026, 0, -0.02, 0.012),
      ],
      gripMat,
      0.0038
    );
    g.add(baton);
    // Silver parking whistle cleared cleanly outside front chest!
    addMerged(
      g,
      [cyl(0.014, 0.012, 0.046, 0.056, 0.112, 0.162, 0, 0, Math.PI / 2, 8)],
      silverMat,
      0.0032
    );
  } else if (propSet === 'warkop_barista') {
    // Compact Vintage Termos Warkop strapped flush on back with hollow C-handle & dark strap bands!
    const thermos = new THREE.Group();
    thermos.position.set(0, 0.055, -0.194);
    thermos.rotation.set(0, 0, 0.44);
    const bodyMat = createToonMaterial({ color: 0xe64838 });
    const creamMat = createToonMaterial({ color: 0xf7efe0 });
    const lidMat = createToonMaterial({ color: 0x242833 });

    addMerged(
      thermos,
      [
        cyl(0.05, 0.05, 0.27, 0, 0, 0, 0, 0, 0, 14),
        // Authentic hollow C-shaped side handle (top lug + bottom lug + vertical grip!)
        box(0.036, 0.016, 0.02, 0.062, 0.062, 0),
        box(0.036, 0.016, 0.02, 0.062, -0.052, 0),
        box(0.016, 0.13, 0.022, 0.078, 0.005, 0),
      ],
      bodyMat,
      0.0048
    );
    // Cream retro stripe band + glossy cup lid on top
    addMerged(
      thermos,
      [
        cyl(0.0525, 0.0525, 0.06, 0, 0.015, 0, 0, 0, 0, 14),
        cyl(0.042, 0.049, 0.062, 0, 0.164, 0, 0, 0, 0, 12),
      ],
      creamMat,
      0.0036
    );
    // Base cap + twin dark carry-strap rings wrapping cleanly around thermos
    addMerged(
      thermos,
      [
        cyl(0.052, 0.052, 0.02, 0, -0.142, 0, 0, 0, 0, 14),
        cyl(0.054, 0.054, 0.016, 0, 0.088, 0, 0, 0, 0, 14),
        cyl(0.054, 0.054, 0.016, 0, -0.078, 0, 0, 0, 0, 14),
      ],
      lidMat,
      0.0032
    );
    g.add(thermos);
  } else if (propSet === 'pocong_street') {
    // Snug crimson kafan collar cord sitting cleanly on shirt neck opening (leaves back lettering 100% visible!)
    const redMat = createToonMaterial({ color: 0xd92c2c });
    addMerged(
      g,
      [
        cyl(0.095, 0.104, 0.022, 0, 0.205, 0.004, 0.08, 0, 0, 16),
        sphere(0.018, 0, 0.194, 0.108, 1.1, 0.9, 0.8, 8, 6),
      ],
      redMat,
      0.0038
    );
  } else if (propSet === 'warteg_king') {
    // Sleek Heroic Steel Wajan (Wok Shield) flush on back between shoulder blades + curved U-loop ear handles!
    const wok = new THREE.Group();
    wok.position.set(0, 0.068, -0.158);
    const steelMat = createToonMaterial({ color: 0x3b404a });
    const rimMat = createToonMaterial({ color: 0x9aa4b2 });
    const handleMat = createToonMaterial({ color: 0x16181e });

    // Convex steel wok shell bulging cleanly outward (-Z) with zero torso/arm clipping!
    const dome = normGeo(
      new THREE.SphereGeometry(0.152, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)
    );
    dome.rotateX(-Math.PI / 2);
    dome.scale(1.0, 1.0, 0.36);
    dome.translate(0, 0, -0.006);

    addMerged(
      wok,
      [
        dome,
        cyl(0.155, 0.152, 0.014, 0, 0, -0.004, Math.PI / 2, 0, 0, 20),
      ],
      steelMat,
      0.0052
    );
    // Polished steel outer lip ring + subtle concentric wok sheen ring hugging the curved dome!
    const outerLip = normGeo(new THREE.TorusGeometry(0.153, 0.006, 6, 22));
    outerLip.translate(0, 0, -0.008);
    const sheenRing = normGeo(new THREE.TorusGeometry(0.088, 0.0038, 6, 18));
    sheenRing.translate(0, 0, -0.05);
    addMerged(wok, [outerLip, sheenRing], rimMat, 0);
    // Authentic curved U-loop wok ear handles hugging left & right rim cleanly!
    const earL = normGeo(new THREE.TorusGeometry(0.026, 0.008, 6, 12, Math.PI));
    earL.rotateZ(Math.PI / 2);
    earL.translate(-0.152, 0, -0.006);
    const earR = normGeo(new THREE.TorusGeometry(0.026, 0.008, 6, 12, Math.PI));
    earR.rotateZ(-Math.PI / 2);
    earR.translate(0.152, 0, -0.006);
    addMerged(wok, [earL, earR], handleMat, 0.0038);
    g.add(wok);
  } else if (propSet === 'sultan_festival') {
    // Stage 20 Grand Boss: Tailored Royal Shoulder Pauldrons hugging shoulder ridge + Slim Golden Surya Back Crest!
    const goldMat = createToonMaterial({ color: 0xf6c438, emissive: 0x8a5c00, emissiveIntensity: 0.28 });
    const crimsonMat = createToonMaterial({ color: 0xc91b24 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x4cf7ff });

    const pL = normGeo(new THREE.SphereGeometry(0.072, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58));
    pL.scale(1.12, 0.56, 1.02);
    pL.rotateZ(0.28);
    pL.translate(-0.168, 0.184, 0.0);

    const pR = normGeo(new THREE.SphereGeometry(0.072, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58));
    pR.scale(1.12, 0.56, 1.02);
    pR.rotateZ(-0.28);
    pR.translate(0.168, 0.184, 0.0);

    const bezel = normGeo(new THREE.TorusGeometry(0.068, 0.01, 6, 18));
    bezel.translate(0, 0.082, -0.172);

    addMerged(
      g,
      [
        pL,
        pR,
        // Slim 8-point Golden Nusantara Surya Sun Crest mounted flush on back!
        box(0.152, 0.152, 0.014, 0, 0.082, -0.164, 0, 0, 0),
        box(0.152, 0.152, 0.014, 0, 0.082, -0.164, 0, 0, Math.PI / 4),
        bezel,
      ],
      goldMat,
      0.0048
    );
    addMerged(
      g,
      [
        // Crimson enamel core disc + subtle pauldron trim bands
        cyl(0.062, 0.062, 0.016, 0, 0.082, -0.17, Math.PI / 2, 0, 0, 16),
      ],
      crimsonMat,
      0.0035
    );
    addMerged(
      g,
      [sphere(0.032, 0, 0.082, -0.176, 1.0, 1.0, 0.55, 10, 8)],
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

  if (propSet === 'pocong_street') {
    // Clean crimson kafan waist-tie knot + graceful curved cloth ribbons aligned right on the red waist stripe!
    const root = new THREE.Group();
    root.name = 'StreetPropHips_PocongBow';
    const redMat = createToonMaterial({ color: 0xd92c2c });

    addMerged(
      root,
      [
        sphere(0.026, 0, 0.058, -0.132, 1.15, 0.9, 0.72, 10, 8),
        // Subtle twin bow loops hugging the red waist stripe
        sphere(0.028, -0.034, 0.062, -0.134, 1.25, 0.62, 0.45, 8, 6),
        sphere(0.028, 0.034, 0.062, -0.134, 1.25, 0.62, 0.45, 8, 6),
      ],
      redMat,
      0.004
    );

    // Soft curved cloth ribbon tails draping naturally down the lower back (zero stiff planks!)
    root.add(
      makeRibbonTail(
        [
          new THREE.Vector3(-0.008, 0.052, -0.134),
          new THREE.Vector3(-0.028, -0.005, -0.146),
          new THREE.Vector3(-0.044, -0.068, -0.152),
          new THREE.Vector3(-0.05, -0.12, -0.146),
        ],
        0.025,
        0.009,
        redMat,
        0.0038
      )
    );
    root.add(
      makeRibbonTail(
        [
          new THREE.Vector3(0.008, 0.052, -0.134),
          new THREE.Vector3(0.028, -0.002, -0.146),
          new THREE.Vector3(0.046, -0.062, -0.152),
          new THREE.Vector3(0.054, -0.112, -0.146),
        ],
        0.025,
        0.009,
        redMat,
        0.0038
      )
    );

    return root;
  }

  if (propSet === 'hansip_cap') {
    // Sleek compact tactical Walkie-Talkie clipped snugly to left hip belt!
    const root = new THREE.Group();
    root.name = 'StreetPropHips_HansipRadio';
    const darkMat = createToonMaterial({ color: 0x1c1f26 });
    const accMat = createToonMaterial({ color: 0xf4c438 });
    addMerged(
      root,
      [
        box(0.046, 0.11, 0.054, -0.156, 0.02, 0.01),
        cyl(0.006, 0.008, 0.135, -0.156, 0.132, 0.01, 0, 0, 0.06, 6),
      ],
      darkMat,
      0.0038
    );
    addMerged(
      root,
      [box(0.049, 0.022, 0.028, -0.156, 0.05, 0.026)],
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

/** Full mascot heads / enclosed hats, hoods & crowns hide hair so spiky hairstyles never clip through! */
export function streetPropHidesHair(propSet: StreetPropSetId): boolean {
  return (
    propSet === 'cat_oyen' ||
    propSet === 'hansip_cap' ||
    propSet === 'pocong_street' ||
    propSet === 'warkop_barista' ||
    propSet === 'jukir_vest' ||
    propSet === 'sultan_festival' ||
    propSet === 'bakso_chef'
  );
}
