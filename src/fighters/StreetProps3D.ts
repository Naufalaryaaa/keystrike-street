import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from '../world/toon';

export type StreetPropSetId =
  | 'bakso_chef'
  | 'peci_sultan'
  | 'pawang_bowl'
  | 'cat_oyen'
  | 'hansip_cap';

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

// ============================================================================
// CLEAN CHEST ACCENTS (Zero messy floating back clutter!)
// ============================================================================

function buildCleanChestProp(propSet: StreetPropSetId): THREE.Group {
  const g = new THREE.Group();
  g.name = `StreetPropChest_${propSet}`;

  if (propSet === 'pawang_bowl') {
    // Sleek wooden ritual bead necklace hugging front collar (clean back so mystic sigil shines!)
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
  } else if (propSet === 'cat_oyen') {
    // Cute red collar + gleaming golden jingle bell around neck (tail lives down on Hips!)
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
    // Clean commander gold epaulettes + chest whistle (clean back showing HANSIP SIAGA 24 JAM!)
    const goldMat = createToonMaterial({ color: 0xf4c438 });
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
  }
  // bakso_chef & peci_sultan keep their backs 100% sleek & clean (their signature items are wielded in-hand!)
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

export function buildStreetPropRightHandWeapon(propSet: StreetPropSetId): THREE.Group | null {
  const g = new THREE.Group();
  g.name = `StreetWeaponR_${propSet}`;
  // Calibrated to fighter_base.glb Hand_R local axes:
  // +Y = along forearm/knuckles (up-forward), -Z = forward toward opponent.
  // rotation.x = -1.62 maps our +Z weapon shaft cleanly almost straight along +Y (slightly forward)
  // and slight -Z roll tilts it gracefully outward away from the face/left hand!
  g.position.set(0.0, 0.055, -0.006);
  g.rotation.set(-1.62, 0, -0.14);

  if (propSet === 'hansip_cap') {
    // Legendary Hansip Wooden Pentungan (Baton) held firmly in Right Hand!
    const woodMat = createToonMaterial({ color: 0x8a5228 });
    const gripMat = createToonMaterial({ color: 0x181b22 });
    const brassMat = createToonMaterial({ color: 0xf4c438 });

    addMerged(
      g,
      [cyl(0.02, 0.017, 0.34, 0, 0, 0.21, Math.PI / 2, 0, 0, 10)],
      woodMat,
      0.005
    );
    addMerged(
      g,
      [
        cyl(0.019, 0.019, 0.12, 0, 0, -0.01, Math.PI / 2, 0, 0, 10),
        sphere(0.021, 0, 0, -0.075, 1, 1, 1, 8, 6),
      ],
      gripMat,
      0.004
    );
    addMerged(
      g,
      [
        cyl(0.024, 0.024, 0.02, 0, 0, 0.052, Math.PI / 2, 0, 0, 10),
        sphere(0.021, 0, 0, 0.38, 1, 1, 0.85, 8, 6),
      ],
      brassMat,
      0.0038
    );
    return g;
  }

  if (propSet === 'bakso_chef') {
    // Sleek proportionate Stainless Centong Bakso (Soup Ladle) with concave inner hollow!
    const woodMat = createToonMaterial({ color: 0x9c6234 });
    const steelMat = createToonMaterial({ color: 0xdce4ee });
    const hollowMat = createToonMaterial({ color: 0x6c7684 });
    const redMat = createToonMaterial({ color: 0xd42626 });

    // Wooden handle grip inside fist + slim stainless neck
    addMerged(
      g,
      [cyl(0.016, 0.015, 0.15, 0, 0, 0.01, Math.PI / 2, 0, 0, 9)],
      woodMat,
      0.004
    );
    addMerged(
      g,
      [
        cyl(0.011, 0.012, 0.25, 0, 0, 0.2, Math.PI / 2, 0, 0, 9),
        // Proper proportionate ladle cup (open hemisphere instead of oversized round ball!)
        cyl(0.062, 0.044, 0.042, 0, 0.016, 0.355, 0, 0, 0, 14),
        sphere(0.048, 0, 0.036, 0.355, 1.0, 0.52, 1.0, 12, 7),
      ],
      steelMat,
      0.0048
    );
    // Dark shaded concave interior of ladle so it reads immediately as a real soup ladle!
    addMerged(
      g,
      [cyl(0.052, 0.048, 0.008, 0, -0.004, 0.355, 0, 0, 0, 12)],
      hollowMat,
      0
    );
    addMerged(
      g,
      [cyl(0.018, 0.018, 0.022, 0, 0, -0.072, Math.PI / 2, 0, 0, 9)],
      redMat,
      0.0035
    );
    return g;
  }

  if (propSet === 'peci_sultan') {
    // Sleek Indonesian "Sarung Gulung" (Knotted Perang Sarung Whip!) held neatly in Right Hand!
    const sarungMat = createToonMaterial({ map: getSarungWhipTexture(), color: 0xffffff });
    const goldMat = createToonMaterial({ color: 0xf4c438 });

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.05),
      new THREE.Vector3(0, 0.005, 0.08),
      new THREE.Vector3(0.01, 0.01, 0.2),
      new THREE.Vector3(0.008, -0.008, 0.33),
      new THREE.Vector3(-0.005, -0.02, 0.42),
    ]);
    const whipTube = new THREE.TubeGeometry(curve, 16, 0.022, 9, false);
    const whipMesh = new THREE.Mesh(whipTube, sarungMat);
    attachInkOutline(whipMesh, 0.005, 0x0b0c10);
    g.add(whipMesh);

    const knotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), sarungMat);
    knotMesh.scale.set(1.05, 0.92, 1.12);
    knotMesh.position.set(-0.005, -0.02, 0.44);
    attachInkOutline(knotMesh, 0.0052, 0x0b0c10);
    g.add(knotMesh);

    addMerged(
      g,
      [cyl(0.027, 0.027, 0.02, -0.002, -0.014, 0.39, Math.PI / 2, 0, 0, 10)],
      goldMat,
      0.0035
    );
    return g;
  }

  if (propSet === 'pawang_bowl') {
    // Sleek Ritual Pawang Baton-Staff with Golden Singing-Bell Ring & Crimson Talisman Band!
    const woodMat = createToonMaterial({ color: 0x5c3419 });
    const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0x8a5c00, emissiveIntensity: 0.25 });
    const redMat = createToonMaterial({ color: 0xc92222 });

    addMerged(
      g,
      [cyl(0.016, 0.014, 0.36, 0, 0, 0.16, Math.PI / 2, 0, 0, 9)],
      woodMat,
      0.0045
    );
    // Ornate golden ring finial & rattling ritual bell at the tip!
    const ringGeo = normGeo(new THREE.TorusGeometry(0.048, 0.011, 7, 16));
    ringGeo.translate(0, 0, 0.385);
    addMerged(
      g,
      [
        ringGeo,
        sphere(0.02, 0, 0, 0.385, 1, 1, 1, 8, 6),
        cyl(0.022, 0.022, 0.024, 0, 0, 0.33, Math.PI / 2, 0, 0, 9),
      ],
      goldMat,
      0.004
    );
    // Crimson ribbon wrap below golden ring
    addMerged(
      g,
      [
        cyl(0.019, 0.019, 0.045, 0, 0, 0.295, Math.PI / 2, 0, 0, 9),
        box(0.016, 0.09, 0.008, 0.022, -0.04, 0.295, 0.12, 0, -0.25),
      ],
      redMat,
      0.0035
    );
    return g;
  }

  return null;
}

export function buildStreetPropLeftHandWeapon(_propSet: StreetPropSetId): THREE.Group | null {
  // Left hand stays clean for crisp boxing/guard silhouettes (no sideways bowls glued to fists!)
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
  }
}

export function buildStreetPropChestGear(propSet: StreetPropSetId): THREE.Group {
  return buildCleanChestProp(propSet);
}

/** Whether this prop set uses a handheld right-hand melee weapon (enables weapon-swing combat animations!). */
export function streetPropHasWeapon(propSet?: StreetPropSetId): boolean {
  return (
    propSet === 'bakso_chef' ||
    propSet === 'peci_sultan' ||
    propSet === 'pawang_bowl' ||
    propSet === 'hansip_cap'
  );
}

/** Only full mascot heads / enclosed helmets hide the fighter's hair — hats like Peci, Caping & Chef Hat keep hair! */
export function streetPropHidesHair(propSet: StreetPropSetId): boolean {
  return propSet === 'cat_oyen' || propSet === 'hansip_cap';
}
