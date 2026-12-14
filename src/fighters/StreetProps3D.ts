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
 * 1. JURAGAN BAKSO KELILING — Puffy Chef Hat + Giant Centong Bakso + Mangkok Ayam Jago!
 */
function buildBaksoHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Bakso';
  const whiteMat = createToonMaterial({ color: 0xf7f3ea });
  const redMat = createToonMaterial({ color: 0xd42626 });

  // Headband ring
  addMerged(
    g,
    [cyl(0.118, 0.116, 0.055, 0, 0.19, 0.0, -0.06, 0, 0.06, 14)],
    redMat,
    0.006
  );

  // Puffy pleated chef toque crown!
  const puffs: THREE.BufferGeometry[] = [
    cyl(0.114, 0.108, 0.095, 0, 0.245, -0.005, -0.06, 0, 0.06, 12),
    sphere(0.115, 0, 0.315, -0.008, 1.12, 0.78, 1.08, 11, 8),
    sphere(0.068, -0.075, 0.31, 0.03, 1, 0.9, 1, 8, 6),
    sphere(0.068, 0.075, 0.31, 0.03, 1, 0.9, 1, 8, 6),
    sphere(0.068, 0, 0.325, 0.075, 1, 0.88, 1, 8, 6),
    sphere(0.07, 0, 0.315, -0.078, 1, 0.9, 1, 8, 6),
  ];
  addMerged(g, puffs, whiteMat, 0.0065);
  return g;
}

function buildBaksoChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropChest_Bakso';
  const steelMat = createToonMaterial({ color: 0xd4dce6 });
  const woodMat = createToonMaterial({ color: 0x9c6234 });
  const whiteMat = createToonMaterial({ color: 0xf7f4ec });
  const redMat = createToonMaterial({ color: 0xd42626 });
  const towelMat = createToonMaterial({ color: 0x3ba85c });

  // Giant Centong Bakso (giant soup ladle!) strapped diagonally across the back!
  const ladleShaft: THREE.BufferGeometry[] = [
    cyl(0.017, 0.017, 0.72, 0.03, 0.12, -0.165, 0, 0, -0.62, 8),
  ];
  addMerged(g, ladleShaft, woodMat, 0.0055);

  const ladleScoop: THREE.BufferGeometry[] = [
    // Giant shiny steel soup scoop bowl hovering behind right shoulder!
    sphere(0.115, 0.24, 0.37, -0.185, 1.0, 0.65, 1.0, 12, 8),
    cyl(0.022, 0.022, 0.1, -0.18, -0.14, -0.155, 0, 0, -0.62, 8),
  ];
  addMerged(g, ladleScoop, steelMat, 0.006);

  // Iconic Mangkok Ayam Jago strapped at lower back!
  addMerged(
    g,
    [
      cyl(0.098, 0.056, 0.09, -0.12, 0.04, -0.195, Math.PI / 2 - 0.15, 0, 0.25, 12),
    ],
    whiteMat,
    0.0055
  );
  // Red rooster stripe trim on the bowl
  addMerged(
    g,
    [
      cyl(0.1, 0.095, 0.02, -0.12, 0.04, -0.228, Math.PI / 2 - 0.15, 0, 0.25, 12),
      sphere(0.028, -0.12, 0.04, -0.242, 1.1, 0.85, 0.5, 7, 5),
    ],
    redMat,
    0.004
  );

  // Funny folded green warung towel draped over left shoulder!
  addMerged(
    g,
    [
      box(0.11, 0.032, 0.24, -0.145, 0.195, 0.0, 0.08, 0, 0.25),
      box(0.11, 0.22, 0.03, -0.15, 0.085, 0.125, -0.1, 0, 0.06),
      box(0.11, 0.18, 0.03, -0.15, 0.105, -0.125, 0.1, 0, 0.06),
    ],
    towelMat,
    0.005
  );
  return g;
}

/**
 * 2. SULTAN SARUNG & PECI — Velvet Black Peci + Shades + Heroic Selempang Sarung!
 */
function buildPeciHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Peci';
  const velvetMat = createToonMaterial({ color: 0x14151a });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const lensMat = createToonMaterial({ color: 0x1b2434 });

  // Classic Indonesian Black Peci / Songkok (tapered oval boat silhouette!)
  const peciBody: THREE.BufferGeometry[] = [
    box(0.175, 0.125, 0.245, 0, 0.225, 0.004, -0.05, 0, 0),
    // Slight boat-curve crown ridge
    box(0.158, 0.028, 0.23, 0, 0.285, 0.004, -0.05, 0, 0),
  ];
  addMerged(g, peciBody, velvetMat, 0.006);

  // Gleaming gold ornamental trim around bottom rim + front emblem
  addMerged(
    g,
    [
      box(0.182, 0.018, 0.252, 0, 0.172, 0.004, -0.05, 0, 0),
      box(0.036, 0.036, 0.016, 0, 0.225, 0.128, 0, 0, Math.PI / 4),
    ],
    goldMat,
    0.004
  );

  // Boss dark retro sunglasses!
  addMerged(
    g,
    [
      box(0.168, 0.015, 0.02, 0, 0.103, 0.114),
      box(0.064, 0.038, 0.018, -0.044, 0.095, 0.115),
      box(0.064, 0.038, 0.018, 0.044, 0.095, 0.115),
    ],
    lensMat,
    0.004
  );
  return g;
}

function buildPeciChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropChest_Peci';
  const sarungMain = createToonMaterial({ color: 0x166e46 });
  const sarungGold = createToonMaterial({ color: 0xf2c14e });
  const sarungDark = createToonMaterial({ color: 0x0e3b28 });

  // Heroic folded Sarung slung diagonally across chest & back (Selempang Ronda!)
  addMerged(
    g,
    [
      // Front diagonal sash band
      box(0.105, 0.44, 0.035, 0.0, 0.05, 0.138, 0, 0, -0.64),
      // Back diagonal sash band + flowing folded sarung tail!
      box(0.105, 0.44, 0.035, 0.0, 0.05, -0.138, 0, 0, 0.64),
      box(0.135, 0.26, 0.042, 0.13, -0.12, -0.152, 0.18, 0, 0.22),
      // Shoulder wrap pad
      box(0.12, 0.045, 0.28, -0.14, 0.195, 0, 0, 0, 0.34),
    ],
    sarungMain,
    0.0055
  );

  // Checkered plaid accent stripes on the sarung sling
  addMerged(
    g,
    [
      box(0.028, 0.43, 0.04, 0.0, 0.05, 0.142, 0, 0, -0.64),
      box(0.028, 0.43, 0.04, 0.0, 0.05, -0.142, 0, 0, 0.64),
      box(0.14, 0.036, 0.048, 0.13, -0.19, -0.165, 0.18, 0, 0.22),
    ],
    sarungGold,
    0.003
  );
  addMerged(
    g,
    [
      box(0.11, 0.028, 0.042, -0.05, 0.11, 0.143, 0, 0, -0.64),
      box(0.11, 0.028, 0.042, 0.05, -0.02, 0.143, 0, 0, -0.64),
    ],
    sarungDark,
    0
  );
  return g;
}

/**
 * 3. DUKUN PAWANG HUJAN — Giant Woven Bamboo Caping + Talisman + Golden Singing Bowl!
 */
function buildPawangHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Pawang';
  const bambooMat = createToonMaterial({ color: 0xd9a854 });
  const rimMat = createToonMaterial({ color: 0x6b421f });
  const redMat = createToonMaterial({ color: 0xc92222 });
  const talismanMat = createToonMaterial({ color: 0xffe46b });

  // Wide iconic Indonesian conical bamboo Caping hat!
  addMerged(
    g,
    [cone(0.32, 0.18, 0, 0.275, -0.008, -0.05, 0, 0, 16)],
    bambooMat,
    0.007
  );
  // Dark woven rim + crown ring
  addMerged(
    g,
    [
      cyl(0.324, 0.328, 0.018, 0, 0.188, -0.008, -0.05, 0, 0, 16),
      cyl(0.112, 0.112, 0.042, 0, 0.18, -0.005, 0, 0, 0, 12),
    ],
    rimMat,
    0.005
  );
  // Top crimson knob finial
  addMerged(
    g,
    [sphere(0.028, 0, 0.368, -0.015, 1, 1.2, 1, 8, 6)],
    redMat,
    0.0045
  );
  // Funny yellow paper talisman charm (Jimat Anti Hujan) dangling from front-right brim!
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

function buildPawangChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropChest_Pawang';
  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0x7a5200, emissiveIntensity: 0.22 });
  const woodMat = createToonMaterial({ color: 0x6e3e1e });
  const redMat = createToonMaterial({ color: 0xb82222 });

  // Gleaming Golden Singing Bowl (Mangkok Kuningan Pawang Hujan!) strapped on back!
  addMerged(
    g,
    [
      sphere(0.145, 0, 0.08, -0.17, 1.0, 1.0, 0.58, 14, 10),
      cyl(0.148, 0.148, 0.028, 0, 0.08, -0.205, Math.PI / 2, 0, 0, 14),
    ],
    goldMat,
    0.0065
  );
  // Wooden striker mallet tucked diagonally through bowl strap
  addMerged(
    g,
    [
      cyl(0.018, 0.018, 0.36, 0.02, 0.09, -0.245, 0, 0, -0.78, 8),
      sphere(0.034, 0.14, 0.21, -0.245, 1, 1, 1, 8, 6),
    ],
    woodMat,
    0.005
  );

  // Oversized mystical red-brown wooden bead necklace around chest!
  const beads: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const u = -1 + (i / 10) * 2;
    const bx = u * 0.14;
    const by = 0.18 - (1 - u * u) * 0.12;
    const bz = 0.128 + (1 - Math.abs(u)) * 0.025;
    beads.push(sphere(0.024, bx, by, bz, 1, 1, 1, 7, 6));
  }
  addMerged(g, beads, redMat, 0.004);
  return g;
}

/**
 * 4. MASKOT KUCING OYEN — Chaotic Cute Sculpted 3D Orange Tabby Cat Head + Collar Bell + Tail!
 */
function buildCatOyenHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_CatOyen';
  const orangeMat = createToonMaterial({ color: 0xf28524 });
  const stripeMat = createToonMaterial({ color: 0xb84812 });
  const creamMat = createToonMaterial({ color: 0xfdf5e6 });
  const pinkMat = createToonMaterial({ color: 0xff7da0 });
  const darkMat = createToonMaterial({ color: 0x15161b });
  const eyeYellowMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });

  // Big chunky cute-chaotic orange cat mascot head!
  addMerged(
    g,
    [
      sphere(0.165, 0, 0.132, 0.008, 1.12, 0.96, 1.05, 14, 10),
      // Big pointy triangular cat ears!
      cone(0.068, 0.145, -0.118, 0.285, 0.01, 0.05, 0, 0.34, 6),
      cone(0.068, 0.145, 0.118, 0.285, 0.01, 0.05, 0, -0.34, 6),
    ],
    orangeMat,
    0.0075
  );

  // Cute pink inner ear triangles + tiny pink cat nose!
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

  // Chubby white cat muzzle puffs + white chin!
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

  // Iconic orange tabby forehead stripes ("M" bars) & cheek stripes!
  addMerged(
    g,
    [
      box(0.022, 0.068, 0.025, 0, 0.228, 0.145, -0.42, 0, 0),
      box(0.02, 0.06, 0.025, -0.046, 0.22, 0.14, -0.38, 0, 0.22),
      box(0.02, 0.06, 0.025, 0.046, 0.22, 0.14, -0.38, 0, -0.22),
      // Side cheek stripes
      box(0.052, 0.016, 0.02, -0.158, 0.115, 0.078, 0, 0.85, 0.15),
      box(0.052, 0.016, 0.02, 0.158, 0.115, 0.078, 0, -0.85, -0.15),
    ],
    stripeMat,
    0
  );

  // Chaotic smug yellow cat eyes!
  addMerged(
    g,
    [
      sphere(0.036, -0.068, 0.145, 0.152, 1.15, 0.88, 0.55, 9, 7),
      sphere(0.036, 0.068, 0.145, 0.152, 1.15, 0.88, 0.55, 9, 7),
    ],
    eyeYellowMat,
    0.004
  );

  // Slit pupils, smug eyebrows & cat whiskers!
  addMerged(
    g,
    [
      // Vertical cat slit pupils
      box(0.014, 0.044, 0.014, -0.068, 0.145, 0.172),
      box(0.014, 0.044, 0.014, 0.068, 0.145, 0.172),
      // Smug slanted eyelids ("si oyen barbar" energy!)
      box(0.068, 0.018, 0.022, -0.068, 0.172, 0.162, 0, 0.18, -0.22),
      box(0.068, 0.018, 0.022, 0.068, 0.172, 0.162, 0, -0.18, 0.22),
      // Whiskers sticking out both cheeks!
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

function buildCatOyenChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropChest_CatOyen';
  const redMat = createToonMaterial({ color: 0xd92626 });
  const goldMat = createToonMaterial({ color: 0xf7c93e });
  const orangeMat = createToonMaterial({ color: 0xf28524 });
  const stripeMat = createToonMaterial({ color: 0xb84812 });

  // Cute red cat collar + giant golden jingle bell!
  addMerged(
    g,
    [cyl(0.105, 0.112, 0.032, 0, 0.205, 0.008, 0.08, 0, 0, 14)],
    redMat,
    0.005
  );
  addMerged(
    g,
    [sphere(0.038, 0, 0.178, 0.132, 1, 1, 1, 9, 7)],
    goldMat,
    0.005
  );

  // Curved perky striped Orange Cat Tail sticking up behind back!
  addMerged(
    g,
    [
      cyl(0.032, 0.036, 0.18, 0, -0.16, -0.19, 1.15, 0, 0, 8),
      cyl(0.03, 0.032, 0.18, 0, -0.1, -0.33, 0.45, 0, 0, 8),
      cyl(0.028, 0.03, 0.16, 0, 0.04, -0.37, -0.25, 0, 0, 8),
      sphere(0.032, 0, 0.12, -0.35, 1, 1, 1, 8, 6),
    ],
    orangeMat,
    0.0055
  );
  addMerged(
    g,
    [
      cyl(0.035, 0.035, 0.03, 0, -0.13, -0.26, 0.85, 0, 0, 8),
      cyl(0.033, 0.033, 0.03, 0, -0.02, -0.36, 0.05, 0, 0, 8),
    ],
    stripeMat,
    0
  );
  return g;
}

/**
 * 5. KOMANDAN HANSIP 3000 — Legendary Olive Hansip Helmet + TOA Megaphone + Pentungan!
 */
function buildHansipHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropHead_Hansip';
  const hansipGreen = createToonMaterial({ color: 0x3b6e3c });
  const darkGreen = createToonMaterial({ color: 0x224224 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });

  // Classic round tactical Linmas / Hansip helmet + front visor brim!
  addMerged(
    g,
    [
      sphere(0.126, 0, 0.162, -0.004, 1.02, 0.88, 1.08, 14, 10),
      cyl(0.128, 0.136, 0.035, 0, 0.145, -0.004, 0.05, 0, 0, 14),
    ],
    hansipGreen,
    0.0065
  );
  // Crisp front sun visor + strap
  addMerged(
    g,
    [
      box(0.185, 0.016, 0.095, 0, 0.145, 0.128, 0.16, 0, 0),
      box(0.24, 0.018, 0.022, 0, 0.165, 0.095),
    ],
    darkGreen,
    0.005
  );
  // Gleaming Gold Commander Star Emblem on helmet front!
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

function buildHansipChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'StreetPropChest_Hansip';
  const creamMat = createToonMaterial({ color: 0xf2eee4 });
  const redMat = createToonMaterial({ color: 0xc92524 });
  const woodMat = createToonMaterial({ color: 0x7c4c26 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const darkMat = createToonMaterial({ color: 0x1b1e24 });

  // Iconic White-Red TOA Megaphone strapped on the right back!
  addMerged(
    g,
    [
      // Flared speaker horn cone
      cone(0.125, 0.24, 0.14, 0.21, -0.22, -Math.PI / 2 - 0.35, 0, -0.32, 12),
      // Rear acoustic cap
      cyl(0.052, 0.045, 0.12, 0.07, 0.12, -0.17, -Math.PI / 2 - 0.35, 0, -0.32, 10),
    ],
    creamMat,
    0.006
  );
  // Red megaphone bell rim + handle grip
  addMerged(
    g,
    [
      cyl(0.128, 0.122, 0.032, 0.175, 0.255, -0.285, -Math.PI / 2 - 0.35, 0, -0.32, 12),
      box(0.032, 0.11, 0.042, 0.08, 0.04, -0.19, 0.2, 0, -0.32),
    ],
    redMat,
    0.005
  );

  // Legendary Tactical Bamboo Pentungan (Nightstick) strapped diagonally across back!
  addMerged(
    g,
    [
      cyl(0.024, 0.02, 0.56, -0.05, 0.06, -0.165, 0, 0, 0.65, 9),
    ],
    woodMat,
    0.0055
  );
  addMerged(
    g,
    [
      cyl(0.027, 0.027, 0.09, -0.18, -0.08, -0.165, 0, 0, 0.65, 9),
    ],
    darkMat,
    0.004
  );

  // Gold shoulder epaulettes + commander whistle lanyard on front chest!
  addMerged(
    g,
    [
      box(0.11, 0.022, 0.055, -0.165, 0.198, 0, 0, 0, 0.28),
      box(0.11, 0.022, 0.055, 0.165, 0.198, 0, 0, 0, -0.28),
      // Chest whistle + lanyard cord
      cyl(0.016, 0.014, 0.055, -0.065, 0.09, 0.145, 0, 0, Math.PI / 2, 8),
    ],
    goldMat,
    0.004
  );
  return g;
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
  switch (propSet) {
    case 'bakso_chef':
      return buildBaksoChest();
    case 'peci_sultan':
      return buildPeciChest();
    case 'pawang_bowl':
      return buildPawangChest();
    case 'cat_oyen':
      return buildCatOyenChest();
    case 'hansip_cap':
      return buildHansipChest();
  }
}

/** Whether this prop set fully covers the fighter's hair (e.g., full cat mascot hood / helmet / caping). */
export function streetPropHidesHair(propSet: StreetPropSetId): boolean {
  return propSet === 'cat_oyen' || propSet === 'hansip_cap' || propSet === 'pawang_bowl';
}
