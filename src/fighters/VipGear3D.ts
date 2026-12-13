import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from '../world/toon';

export type VipGearSetId = 'barongsai' | 'gatotkaca' | 'oni_shogun' | 'gold_sovereign';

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
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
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
  seg = 8
): THREE.BufferGeometry {
  const g = normGeo(new THREE.ConeGeometry(r, h, seg));
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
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
  seg = 10
): THREE.BufferGeometry {
  const g = normGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function addMerged(
  parent: THREE.Group,
  parts: THREE.BufferGeometry[],
  mat: THREE.Material,
  outlineThickness = 0.007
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
 * ============================================================================
 * 1. BARONGSAI RAJA — Iconic 3D Sculpted Lion Dance Head + Cloud Mantle!
 * Calibrated to Head bone local space (center y=0.115, crown y=0.227, face +Z).
 * ============================================================================
 */
function buildBarongsaiHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_Barongsai';

  const redMat = createToonMaterial({ color: 0xc81b22 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const furMat = createToonMaterial({ color: 0xf7f2e6 });
  const darkMat = createToonMaterial({ color: 0x16161b });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });

  // Main sculpted lion cranium, wide snout, jaw, and tall upright ears (Crimson Red)
  const redParts: THREE.BufferGeometry[] = [
    // Bold broad lion cranium enveloping the fighter's head
    sphere(0.165, 0, 0.145, 0.015, 1.15, 1.0, 1.12, 14, 10),
    // Iconic bulbous wide lion snout projecting forward
    sphere(0.125, 0, 0.088, 0.162, 1.24, 0.72, 0.85, 12, 9),
    // Lower jaw & chin lip
    box(0.22, 0.048, 0.14, 0, 0.018, 0.148, 0.12, 0, 0),
    // Cheek flare plates
    sphere(0.082, -0.145, 0.092, 0.085, 0.75, 0.95, 1.05, 9, 7),
    sphere(0.082, 0.145, 0.092, 0.085, 0.75, 0.95, 1.05, 9, 7),
    // Big upright scalloped Barongsai ears
    sphere(0.072, -0.175, 0.258, -0.005, 0.72, 1.25, 0.42, 9, 7),
    sphere(0.072, 0.175, 0.258, -0.005, 0.72, 1.25, 0.42, 9, 7),
    // Back crimson drape cap
    sphere(0.155, 0, 0.11, -0.075, 1.08, 1.02, 0.82, 11, 8),
  ];
  addMerged(g, redParts, redMat, 0.0085);

  // 24K Gold ornaments: unicorn horn, forehead mirror rim, brow ridges, nose bridge, ear trims & pom-pom caps
  const goldParts: THREE.BufferGeometry[] = [
    // Iconic curved Barongsai forehead unicorn horn!
    cone(0.036, 0.145, 0, 0.355, 0.115, 0.34, 0, 0, 9),
    // Horn base lotus collar
    cyl(0.048, 0.056, 0.032, 0, 0.285, 0.095, 0.32, 0, 0, 10),
    // Central forehead mirror bezel (Cermin Penolak Bala)
    cyl(0.044, 0.044, 0.018, 0, 0.228, 0.178, Math.PI / 2 - 0.28, 0, 0, 12),
    // Ornate golden nose & nostril bridge
    sphere(0.046, 0, 0.115, 0.242, 1.35, 0.78, 0.75, 10, 8),
    // Bold golden eyebrow arches
    box(0.105, 0.028, 0.042, -0.088, 0.205, 0.175, 0, 0.28, 0.24),
    box(0.105, 0.028, 0.042, 0.088, 0.205, 0.175, 0, -0.28, -0.24),
    // Golden ear inner rings
    sphere(0.046, -0.175, 0.258, 0.016, 0.65, 1.1, 0.32, 8, 6),
    sphere(0.046, 0.175, 0.258, 0.016, 0.65, 1.1, 0.32, 8, 6),
    // Golden crown crest fin along top spine
    box(0.026, 0.075, 0.175, 0, 0.305, -0.025, -0.18, 0, 0),
    // Hanging golden forehead pom-pom stem + ball
    sphere(0.028, 0, 0.265, 0.225, 1, 1, 1, 8, 6),
  ];
  addMerged(g, goldParts, goldMat, 0.0065);

  // Fluffy cream-white lion fur ruff / mane + thick eyebrows + beard + upper fangs!
  const furParts: THREE.BufferGeometry[] = [];
  // Full fluffy mane ring around jaw, cheeks & crown back
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const fx = Math.sin(a) * 0.188;
    const fz = Math.cos(a) * 0.145 - 0.01;
    const fy = i === 0 ? -0.012 : 0.03 + Math.abs(Math.sin(a)) * 0.055;
    furParts.push(sphere(0.054, fx, fy, fz, 1.05, 0.92, 1.0, 7, 6));
  }
  // Fluffy white eyebrow tufts above both eyes
  for (const sgn of [-1, 1]) {
    furParts.push(sphere(0.036, sgn * 0.085, 0.222, 0.178, 1.45, 0.72, 0.85, 7, 6));
    furParts.push(sphere(0.034, sgn * 0.132, 0.205, 0.155, 1.15, 0.82, 0.85, 7, 6));
    // Lion whiskers / cheek fur puffs
    furParts.push(sphere(0.044, sgn * 0.158, 0.068, 0.155, 1.15, 0.85, 0.9, 7, 6));
    // Sharp white lion fangs!
    furParts.push(cone(0.014, 0.042, sgn * 0.065, 0.046, 0.215, Math.PI, 0, 0, 6));
  }
  // White chin goatee beard
  furParts.push(cone(0.045, 0.115, 0, -0.045, 0.175, Math.PI - 0.18, 0, 0, 7));
  addMerged(g, furParts, furMat, 0.0055);

  // Huge expressive Barongsai sclera + mirror center
  const eyeParts: THREE.BufferGeometry[] = [
    sphere(0.046, -0.088, 0.158, 0.175, 1.12, 0.92, 0.62, 10, 8),
    sphere(0.046, 0.088, 0.158, 0.175, 1.12, 0.92, 0.62, 10, 8),
    // Reflective forehead mirror glass
    cyl(0.032, 0.032, 0.022, 0, 0.229, 0.182, Math.PI / 2 - 0.28, 0, 0, 12),
  ];
  addMerged(g, eyeParts, eyeGlowMat, 0.005);

  // Big glossy black pupils + dark mouth cavity
  const darkParts: THREE.BufferGeometry[] = [
    sphere(0.026, -0.088, 0.156, 0.202, 1.0, 1.0, 0.55, 8, 6),
    sphere(0.026, 0.088, 0.156, 0.202, 1.0, 1.0, 0.55, 8, 6),
    // Dark inner open mouth gap
    box(0.175, 0.036, 0.06, 0, 0.048, 0.188),
  ];
  addMerged(g, darkParts, darkMat, 0);

  return g;
}

function buildBarongsaiChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_Barongsai';

  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const redMat = createToonMaterial({ color: 0xc81b22 });
  const furMat = createToonMaterial({ color: 0xf7f2e6 });

  // Ornate layered Barongsai cloud-collar shoulder mantle (Yun Jian) + back dragon spine fin
  const redParts: THREE.BufferGeometry[] = [
    // Left & right sculpted shoulder cloud cape flaps
    box(0.145, 0.024, 0.19, -0.185, 0.175, 0.0, 0, 0, 0.36),
    box(0.145, 0.024, 0.19, 0.185, 0.175, 0.0, 0, 0, -0.36),
    // Back lion spine mane capelet
    box(0.24, 0.32, 0.035, 0, 0.02, -0.148, 0.16, 0, 0),
  ];
  addMerged(g, redParts, redMat, 0.006);

  const goldParts: THREE.BufferGeometry[] = [
    // Front & back imperial medallion bosses
    cyl(0.064, 0.064, 0.018, 0, 0.095, 0.142, Math.PI / 2, 0, 0, 12),
    cyl(0.072, 0.072, 0.018, 0, 0.085, -0.168, Math.PI / 2, 0, 0, 12),
    // Gold shoulder trim ridges
    box(0.152, 0.012, 0.198, -0.185, 0.184, 0.0, 0, 0, 0.36),
    box(0.152, 0.012, 0.198, 0.185, 0.184, 0.0, 0, 0, -0.36),
  ];
  addMerged(g, goldParts, goldMat, 0.005);

  // Fluffy white collar ruff around shoulders
  const furParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    furParts.push(sphere(0.038, Math.sin(a) * 0.145, 0.2, Math.cos(a) * 0.115, 1.1, 0.82, 1.0, 7, 5));
  }
  addMerged(g, furParts, furMat, 0.0045);

  return g;
}

/**
 * ============================================================================
 * 2. GATOTKACA BESI — Golden Javanese Mahkota Crown + Sumping + Kotang Star + Wings!
 * ============================================================================
 */
function buildGatotkacaHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_Gatotkaca';

  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const darkIronMat = createToonMaterial({ color: 0x1b1e26 });
  const rubyGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2b38 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x52f2ff });

  // Tiered 24K Gold Javanese Mahkota / Gelung Crown + Sumping ear wings!
  const goldParts: THREE.BufferGeometry[] = [
    // Brow diadem headband with center V-peak
    cyl(0.122, 0.118, 0.044, 0, 0.168, 0.002, 0, 0, 0, 14),
    cone(0.056, 0.105, 0, 0.228, 0.102, -0.12, 0, 0, 4),
    // Stepped Wayang Mahkota tiers curving gracefully up & back
    cyl(0.105, 0.122, 0.068, 0, 0.224, -0.008, -0.08, 0, 0, 12),
    cyl(0.072, 0.098, 0.075, 0, 0.288, -0.022, -0.16, 0, 0, 10),
    cone(0.052, 0.125, 0, 0.372, -0.042, -0.24, 0, 0, 8),
    // Iconic Gatotkaca curling back-crest (Gelung Supit Urang!)
    sphere(0.068, 0, 0.245, -0.115, 0.72, 1.25, 1.05, 9, 7),
    // Sculpted Golden Sumping ear wings flaring dynamically behind both ears!
    cone(0.032, 0.165, -0.142, 0.175, -0.028, -0.52, 0, 0.62, 6),
    cone(0.032, 0.165, 0.142, 0.175, -0.028, -0.52, 0, -0.62, 6),
    cone(0.024, 0.115, -0.148, 0.125, -0.045, -0.35, 0, 0.85, 6),
    cone(0.024, 0.115, 0.148, 0.125, -0.045, -0.35, 0, -0.85, 6),
    // Sleek heroic golden half-visor brow rim
    box(0.175, 0.024, 0.032, 0, 0.132, 0.112, 0.1, 0, 0),
  ];
  addMerged(g, goldParts, goldMat, 0.0065);

  // Dark iron crown backing cap
  const ironParts: THREE.BufferGeometry[] = [
    sphere(0.118, 0, 0.155, -0.008, 0.98, 0.9, 1.02, 12, 8),
    // Sleek dark hero visor strip
    box(0.168, 0.038, 0.026, 0, 0.105, 0.112),
  ];
  addMerged(g, ironParts, darkIronMat, 0.005);

  // Glowing forehead ruby gem
  const rubyParts: THREE.BufferGeometry[] = [
    sphere(0.024, 0, 0.195, 0.125, 0.85, 1.25, 0.65, 8, 6),
  ];
  addMerged(g, rubyParts, rubyGlowMat, 0.004);

  // Glowing electric-cyan hero visor eyes
  const eyeParts: THREE.BufferGeometry[] = [
    box(0.044, 0.015, 0.014, -0.042, 0.106, 0.124, 0, 0.16, -0.08),
    box(0.044, 0.015, 0.014, 0.042, 0.106, 0.124, 0, -0.16, 0.08),
  ];
  addMerged(g, eyeParts, cyanGlowMat, 0);

  return g;
}

function buildGatotkacaChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_Gatotkaca';

  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const ironMat = createToonMaterial({ color: 0x1b1e26 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x4ef2ff });

  // 3D Sculpted 8-Point Golden Bintang Kotang Antakusuma + Shoulder Pauldrons + Wing Trim!
  const goldParts: THREE.BufferGeometry[] = [
    // 8-point Kotang Antakusuma star emblem on chest
    box(0.125, 0.125, 0.022, 0, 0.088, 0.145, 0, 0, 0),
    box(0.125, 0.125, 0.022, 0, 0.088, 0.145, 0, 0, Math.PI / 4),
    // Armored golden shoulder pauldron rims
    sphere(0.092, -0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    sphere(0.092, 0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    // Back wing mount jet-core frame
    box(0.18, 0.18, 0.055, 0, 0.105, -0.152),
  ];

  // Dramatic Sculpted Mechanical Wayang Wings (5 sharp layered golden-edged blades per side!)
  const ironParts: THREE.BufferGeometry[] = [];
  for (const sgn of [-1, 1]) {
    // Upper soaring wing feathers
    const feathers: [number, number, number, number, number, number][] = [
      // [len, width, yOff, zOff, rotY, rotZ]
      [0.54, 0.078, 0.25, -0.19, sgn * -0.28, sgn * -0.52],
      [0.48, 0.072, 0.17, -0.185, sgn * -0.24, sgn * -0.78],
      [0.41, 0.066, 0.09, -0.18, sgn * -0.2, sgn * -1.04],
      [0.33, 0.06, 0.01, -0.175, sgn * -0.16, sgn * -1.32],
      [0.24, 0.052, -0.07, -0.17, sgn * -0.12, sgn * -1.58],
    ];
    for (const [len, wid, yOff, zOff, ry, rz] of feathers) {
      // Obsidian blade body
      const px = sgn * (0.12 + len * 0.44);
      ironParts.push(box(len, wid, 0.018, px, yOff, zOff, 0, ry, rz));
      // Golden leading-edge energy trim on each feather
      goldParts.push(box(len * 0.94, wid * 0.34, 0.024, px, yOff + 0.018, zOff - 0.004, 0, ry, rz));
    }
  }

  addMerged(g, ironParts, ironMat, 0.0065);
  addMerged(g, goldParts, goldMat, 0.0065);

  // Glowing cyan energy core in center of Kotang Antakusuma star + back thruster core!
  const glowParts: THREE.BufferGeometry[] = [
    cyl(0.036, 0.036, 0.028, 0, 0.088, 0.152, Math.PI / 2, 0, 0, 12),
    cyl(0.042, 0.042, 0.025, 0, 0.105, -0.175, Math.PI / 2, 0, 0, 10),
  ];
  addMerged(g, glowParts, cyanGlowMat, 0.004);

  return g;
}

/**
 * ============================================================================
 * 3. CYBER ONI SHOGUN — Demon Oni Mask + Curved Horns + Kabuto Crescent + Twin Katanas!
 * ============================================================================
 */
function buildOniShogunHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_OniShogun';

  const armorMat = createToonMaterial({ color: 0x161820 });
  const crimsonMat = createToonMaterial({ color: 0xb81a24 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const fangMat = createToonMaterial({ color: 0xf5efe2 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x3ef5ff });

  // Samurai Kabuto helmet dome + layered Shikoro neck plates (Matte Obsidian Steel)
  const armorParts: THREE.BufferGeometry[] = [
    // Wide armored Kabuto dome
    sphere(0.136, 0, 0.168, -0.005, 1.06, 0.95, 1.08, 14, 10),
    // Flared samurai Shikoro neck guard flaring around sides & back
    cyl(0.138, 0.172, 0.095, 0, 0.082, -0.028, 0.12, 0, 0, 12),
    // Brow visor brim
    box(0.21, 0.02, 0.085, 0, 0.148, 0.11, 0.24, 0, 0),
  ];
  addMerged(g, armorParts, armorMat, 0.007);

  // Fierce Sculpted Crimson Demon Oni Mask covering the lower face & nose!
  const crimsonParts: THREE.BufferGeometry[] = [
    // Sculpted Oni cheekbones & jaw plate
    sphere(0.112, 0, 0.072, 0.052, 1.02, 0.85, 0.92, 12, 9),
    // Prominent Oni nose bridge & snarling mouth ridge
    box(0.042, 0.048, 0.055, 0, 0.098, 0.132, -0.15, 0, 0),
    box(0.135, 0.036, 0.048, 0, 0.048, 0.128),
    // Fierce furrowed crimson demon brows
    box(0.068, 0.022, 0.03, -0.046, 0.132, 0.132, 0, 0.22, -0.28),
    box(0.068, 0.022, 0.03, 0.046, 0.132, 0.132, 0, -0.22, 0.28),
  ];
  addMerged(g, crimsonParts, crimsonMat, 0.0065);

  // Giant Sweeping Golden Samurai Crescent Crest (Maedate) + Twin Curved Oni Horns!
  const goldParts: THREE.BufferGeometry[] = [
    // Center Kabuto boss
    cyl(0.034, 0.034, 0.022, 0, 0.215, 0.128, Math.PI / 2 - 0.2, 0, 0, 10),
    // Giant sweeping golden crescent horns (V-crest Maedate)
    box(0.028, 0.22, 0.016, -0.095, 0.305, 0.122, -0.16, 0.18, 0.54),
    box(0.028, 0.22, 0.016, 0.095, 0.305, 0.122, -0.16, -0.18, -0.54),
    cone(0.019, 0.12, -0.175, 0.415, 0.115, -0.12, 0, 0.24, 6),
    cone(0.019, 0.12, 0.175, 0.415, 0.115, -0.12, 0, -0.24, 6),
    // Twin sharp curved Oni forehead horns jutting forward-up!
    cone(0.024, 0.14, -0.056, 0.258, 0.122, 0.42, 0, 0.28, 7),
    cone(0.024, 0.14, 0.056, 0.258, 0.122, 0.42, 0, -0.28, 7),
  ];
  addMerged(g, goldParts, goldMat, 0.006);

  // Curved white-ivory Oni tusks/fangs jutting upward from jaw!
  const fangParts: THREE.BufferGeometry[] = [
    cone(0.013, 0.054, -0.048, 0.058, 0.156, 0.24, 0, 0.18, 6),
    cone(0.013, 0.054, 0.048, 0.058, 0.156, 0.24, 0, -0.18, 6),
    cone(0.009, 0.028, -0.02, 0.045, 0.152, Math.PI, 0, 0, 5),
    cone(0.009, 0.028, 0.02, 0.045, 0.152, Math.PI, 0, 0, 5),
  ];
  addMerged(g, fangParts, fangMat, 0.004);

  // Glowing electric-cyan demon slit eyes!
  const eyeParts: THREE.BufferGeometry[] = [
    box(0.044, 0.015, 0.016, -0.044, 0.112, 0.136, 0, 0.2, -0.24),
    box(0.044, 0.015, 0.016, 0.044, 0.112, 0.136, 0, -0.2, 0.24),
  ];
  addMerged(g, eyeParts, cyanGlowMat, 0);

  return g;
}

function buildOniShogunChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_OniShogun';

  const armorMat = createToonMaterial({ color: 0x161820 });
  const crimsonMat = createToonMaterial({ color: 0xb81a24 });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x3ef5ff });

  // Layered Samurai Sode shoulder plates + Twin Crossed Katana Scabbards on Back!
  const armorParts: THREE.BufferGeometry[] = [
    // Layered Sode armored shoulder plates (left & right)
    box(0.14, 0.032, 0.185, -0.22, 0.175, 0, 0, 0, 0.48),
    box(0.145, 0.028, 0.18, -0.245, 0.122, 0, 0, 0, 0.62),
    box(0.14, 0.032, 0.185, 0.22, 0.175, 0, 0, 0, -0.48),
    box(0.145, 0.028, 0.18, 0.245, 0.122, 0, 0, 0, -0.62),
    // Twin Crossed Katana Scabbards (Saya) across back in X silhouette!
    box(0.032, 0.78, 0.022, 0.0, 0.06, -0.165, 0, 0, 0.56),
    box(0.032, 0.78, 0.022, 0.0, 0.06, -0.185, 0, 0, -0.56),
  ];
  addMerged(g, armorParts, armorMat, 0.0065);

  // Crimson silk katana hilts (Tsuka) protruding above both shoulders + lacing
  const crimsonParts: THREE.BufferGeometry[] = [
    box(0.036, 0.22, 0.026, -0.235, 0.435, -0.165, 0, 0, 0.56),
    box(0.036, 0.22, 0.026, 0.235, 0.435, -0.185, 0, 0, -0.56),
  ];
  addMerged(g, crimsonParts, crimsonMat, 0.005);

  // Golden Katana handguards (Tsuba) + pommels
  const goldParts: THREE.BufferGeometry[] = [
    cyl(0.036, 0.036, 0.012, -0.172, 0.335, -0.165, 0, 0, 0.56, 10),
    cyl(0.036, 0.036, 0.012, 0.172, 0.335, -0.185, 0, 0, -0.56, 10),
    box(0.04, 0.022, 0.03, -0.292, 0.525, -0.165, 0, 0, 0.56),
    box(0.04, 0.022, 0.03, 0.292, 0.525, -0.185, 0, 0, -0.56),
  ];
  addMerged(g, goldParts, goldMat, 0.005);

  // Electric cyan cyber trim along Sode armor & katana edge
  const glowParts: THREE.BufferGeometry[] = [
    box(0.145, 0.01, 0.19, -0.22, 0.186, 0, 0, 0, 0.48),
    box(0.145, 0.01, 0.19, 0.22, 0.186, 0, 0, 0, -0.48),
    box(0.012, 0.56, 0.026, 0.05, -0.02, -0.165, 0, 0, 0.56),
    box(0.012, 0.56, 0.026, -0.05, -0.02, -0.185, 0, 0, -0.56),
  ];
  addMerged(g, glowParts, cyanGlowMat, 0);

  return g;
}

function buildGoldSovereignHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_GoldSovereign';

  const gold24k = createToonMaterial({ color: 0xf7c942 });
  const goldBright = createToonMaterial({ color: 0xffe885 });
  const goldDeep = createToonMaterial({ color: 0xd19412 });
  const radiantGlow = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });

  // Solid 24K Gold Royal Crown + Sculpted Sovereign Visor!
  const goldParts: THREE.BufferGeometry[] = [
    // Ornate crown band snugly encircling head
    cyl(0.122, 0.118, 0.052, 0, 0.172, 0.0, 0, 0, 0, 14),
    // 5 Regal spiked crown spires around forehead & sides
    cone(0.028, 0.135, 0, 0.262, 0.105, 0.12, 0, 0, 6),
    cone(0.022, 0.105, -0.078, 0.244, 0.074, 0.08, 0, 0.24, 6),
    cone(0.022, 0.105, 0.078, 0.244, 0.074, 0.08, 0, -0.24, 6),
    cone(0.02, 0.09, -0.112, 0.232, -0.01, 0, 0, 0.34, 6),
    cone(0.02, 0.09, 0.112, 0.232, -0.01, 0, 0, -0.34, 6),
    // Golden crown dome cap
    sphere(0.114, 0, 0.165, -0.005, 0.98, 0.85, 1.02, 12, 8),
  ];
  addMerged(g, goldParts, gold24k, 0.0065);

  // Gleaming white-gold floating Halo Ring tilted behind the crown!
  const haloRaw = normGeo(new THREE.TorusGeometry(0.195, 0.015, 8, 28));
  haloRaw.rotateX(0.32);
  haloRaw.translate(0, 0.275, -0.135);
  const brightParts: THREE.BufferGeometry[] = [
    haloRaw,
    // Glowing diamond emblem on crown center
    cone(0.02, 0.042, 0, 0.195, 0.125, 0, 0, 0, 4),
  ];
  addMerged(g, brightParts, goldBright, 0.005);

  // Deep burnished gold sovereign visor bar
  const deepParts: THREE.BufferGeometry[] = [
    box(0.172, 0.04, 0.028, 0, 0.102, 0.112),
  ];
  addMerged(g, deepParts, goldDeep, 0.0045);

  // Radiant luminous white-gold eyes
  const eyeParts: THREE.BufferGeometry[] = [
    box(0.046, 0.016, 0.016, -0.042, 0.103, 0.125, 0, 0.16, -0.08),
    box(0.046, 0.016, 0.016, 0.042, 0.103, 0.125, 0, -0.16, 0.08),
  ];
  addMerged(g, eyeParts, radiantGlow, 0);

  return g;
}

function buildGoldSovereignChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_GoldSovereign';

  const gold24k = createToonMaterial({ color: 0xf7c942 });
  const goldBright = createToonMaterial({ color: 0xffe885 });
  const radiantGlow = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });

  // Sculpted 24K Solid Gold Shoulder Pauldrons + Chest Crest
  const goldParts: THREE.BufferGeometry[] = [
    sphere(0.095, -0.205, 0.172, 0, 1.18, 0.72, 1.05, 10, 8),
    sphere(0.095, 0.205, 0.172, 0, 1.18, 0.72, 1.05, 10, 8),
    // Layered imperial chest crest medallion
    cyl(0.068, 0.068, 0.02, 0, 0.095, 0.144, Math.PI / 2, 0, 0, 8),
  ];
  addMerged(g, goldParts, gold24k, 0.006);

  // Floating Radiant Sunburst Ring & 8 Golden Rays behind the back!
  const backRing = normGeo(new THREE.TorusGeometry(0.28, 0.016, 8, 28));
  backRing.translate(0, 0.135, -0.185);
  const brightParts: THREE.BufferGeometry[] = [backRing];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rx = Math.cos(a) * 0.36;
    const ry = 0.135 + Math.sin(a) * 0.36;
    brightParts.push(cone(0.022, 0.17, rx, ry, -0.188, 0, 0, a - Math.PI / 2, 5));
  }
  addMerged(g, brightParts, goldBright, 0.005);

  const glowParts: THREE.BufferGeometry[] = [
    cyl(0.036, 0.036, 0.024, 0, 0.095, 0.152, Math.PI / 2, 0, 0, 10),
  ];
  addMerged(g, glowParts, radiantGlow, 0.003);

  return g;
}

export function buildVipHeadGear(setId: VipGearSetId): THREE.Group {
  if (setId === 'barongsai') return buildBarongsaiHead();
  if (setId === 'gatotkaca') return buildGatotkacaHead();
  if (setId === 'gold_sovereign') return buildGoldSovereignHead();
  return buildOniShogunHead();
}

export function buildVipChestGear(setId: VipGearSetId): THREE.Group {
  if (setId === 'barongsai') return buildBarongsaiChest();
  if (setId === 'gatotkaca') return buildGatotkacaChest();
  if (setId === 'gold_sovereign') return buildGoldSovereignChest();
  return buildOniShogunChest();
}
