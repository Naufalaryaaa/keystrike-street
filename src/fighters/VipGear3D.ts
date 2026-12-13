import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from '../world/toon';

export type VipGearSetId =
  | 'barongsai'
  | 'gatotkaca'
  | 'oni_shogun'
  | 'gold_sovereign'
  | 'iron_striker'
  | 'street_arachnid'
  | 'captain_sentinel';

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

  const redMat = createToonMaterial({ color: 0xc81b22, emissive: 0xa61510, emissiveIntensity: 0.4 });
  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe09600, emissiveIntensity: 0.5 });
  const furMat = createToonMaterial({ color: 0xf7f2e6, emissive: 0x522e14, emissiveIntensity: 0.2 });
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

  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe09600, emissiveIntensity: 0.5 });
  const redMat = createToonMaterial({ color: 0xc81b22, emissive: 0xa61510, emissiveIntensity: 0.38 });
  const furMat = createToonMaterial({ color: 0xf7f2e6, emissive: 0x522e14, emissiveIntensity: 0.18 });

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

  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe6a100, emissiveIntensity: 0.52 });
  const darkIronMat = createToonMaterial({ color: 0x1b1e26, emissive: 0x0b6c8f, emissiveIntensity: 0.4 });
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

  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe6a100, emissiveIntensity: 0.54 });
  const ironMat = createToonMaterial({ color: 0x1b1e26, emissive: 0x0d7fa8, emissiveIntensity: 0.44 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x4ef2ff });

  // 3D Sculpted 8-Point Golden Bintang Kotang Antakusuma + Shoulder Pauldrons + Heroic Garuda Back Wings!
  const goldParts: THREE.BufferGeometry[] = [
    // 8-point Kotang Antakusuma star emblem on chest
    box(0.125, 0.125, 0.022, 0, 0.088, 0.145, 0, 0, 0),
    box(0.125, 0.125, 0.022, 0, 0.088, 0.145, 0, 0, Math.PI / 4),
    // Armored golden shoulder pauldron rims
    sphere(0.092, -0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    sphere(0.092, 0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    // Sculpted diamond golden trim frame around the obsidian spine core (replaces boxy yellow block!)
    box(0.115, 0.115, 0.026, 0, 0.11, -0.148, 0, 0, Math.PI / 4),
    // Upper spine collar crest
    box(0.14, 0.032, 0.042, 0, 0.21, -0.132, 0.22, 0, 0),
    // Lower spine V-fin stabilizer
    cone(0.045, 0.12, 0, -0.03, -0.142, Math.PI, 0, 0, 6),
  ];

  // Sleek tapered obsidian-iron spine pack housing (sits flush against the back!)
  const ironParts: THREE.BufferGeometry[] = [
    box(0.155, 0.21, 0.048, 0, 0.105, -0.132),
    box(0.11, 0.12, 0.04, 0, -0.02, -0.124, -0.16, 0, 0),
  ];

  // Glowing cyan energy core in center of Kotang Antakusuma star + back thruster + wing accents!
  const glowParts: THREE.BufferGeometry[] = [
    cyl(0.036, 0.036, 0.028, 0, 0.088, 0.152, Math.PI / 2, 0, 0, 12),
    cyl(0.038, 0.038, 0.024, 0, 0.11, -0.164, Math.PI / 2, 0, 0, 10),
  ];

  // Heroic Swept-Back & Upward-Flaring Mechanical Wayang/Garuda Wings (5 stepped pointed feathers per side!)
  // Helper: places a geometry cleanly anchored from the wing root hinge (x0, y0, z0) outward along local +X*sgn!
  const addWingBlade = (
    target: THREE.BufferGeometry[],
    sgn: 1 | -1,
    rootX: number,
    rootY: number,
    rootZ: number,
    len: number,
    wid: number,
    thick: number,
    elevAngle: number,
    sweepBackAngle: number,
    pointed = true
  ) => {
    const seg = normGeo(new THREE.BoxGeometry(len, wid, thick));
    seg.translate(sgn * (len * 0.5), 0, 0);
    seg.rotateZ(sgn * elevAngle);
    seg.rotateY(sgn * sweepBackAngle);
    seg.translate(rootX, rootY, rootZ);
    target.push(seg);

    if (pointed) {
      const tipLen = wid * 1.45;
      const tip = normGeo(new THREE.ConeGeometry(wid * 0.52, tipLen, 4));
      tip.scale(1, 1, thick / Math.max(0.01, wid));
      tip.rotateZ(sgn * (-Math.PI / 2));
      tip.translate(sgn * (len + tipLen * 0.45), 0, 0);
      tip.rotateZ(sgn * elevAngle);
      tip.rotateY(sgn * sweepBackAngle);
      tip.translate(rootX, rootY, rootZ);
      target.push(tip);
    }
  };

  for (const sgn of [-1, 1] as const) {
    const rx = sgn * 0.078;
    const ry = 0.155;
    const rz = -0.145;

    // Armored golden wing shoulder hinge & soaring upper Garuda leading arch
    goldParts.push(sphere(0.048, rx, ry, rz, 1.0, 1.1, 0.85, 8, 6));
    addWingBlade(goldParts, sgn, rx, ry + 0.024, rz - 0.004, 0.58, 0.032, 0.028, 0.56, 0.34, true);

    // 5 majestic stepped obsidian-iron feathers fanning gracefully upward-outward & swept back!
    const feathers: [number, number, number, number, number][] = [
      // [length, width, yOffsetFromRoot, elevAngle(+up), sweepBack(+back)]
      [0.56, 0.068, 0.014, 0.48, 0.35],
      [0.5, 0.064, -0.008, 0.3, 0.34],
      [0.43, 0.058, -0.032, 0.12, 0.32],
      [0.35, 0.052, -0.056, -0.08, 0.3],
      [0.27, 0.046, -0.08, -0.28, 0.28],
    ];
    feathers.forEach(([len, wid, yOff, elev, sweep], idx) => {
      addWingBlade(ironParts, sgn, rx, ry + yOff, rz, len, wid, 0.02, elev, sweep, true);
      // Thin golden ornamental spine rib along each feather
      addWingBlade(
        goldParts,
        sgn,
        rx,
        ry + yOff + 0.012,
        rz - 0.006,
        len * 0.84,
        wid * 0.28,
        0.024,
        elev,
        sweep,
        false
      );
      // Glowing cyan energy plasma filament on the top 3 primary feathers!
      if (idx < 3) {
        addWingBlade(
          glowParts,
          sgn,
          rx,
          ry + yOff - 0.014,
          rz - 0.005,
          len * 0.72,
          0.012,
          0.014,
          elev,
          sweep,
          false
        );
      }
    });
  }

  addMerged(g, ironParts, ironMat, 0.006);
  addMerged(g, goldParts, goldMat, 0.0055);
  addMerged(g, glowParts, cyanGlowMat, 0.003);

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

  const armorMat = createToonMaterial({ color: 0x161820, emissive: 0x123e54, emissiveIntensity: 0.38 });
  const crimsonMat = createToonMaterial({ color: 0xb81a24, emissive: 0xc41236, emissiveIntensity: 0.48 });
  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe69f00, emissiveIntensity: 0.52 });
  const fangMat = createToonMaterial({ color: 0xf5efe2, emissive: 0x452028, emissiveIntensity: 0.22 });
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

  const armorMat = createToonMaterial({ color: 0x161820, emissive: 0x0e4259, emissiveIntensity: 0.4 });
  const crimsonMat = createToonMaterial({ color: 0xb81a24, emissive: 0xc41236, emissiveIntensity: 0.48 });
  const goldMat = createToonMaterial({ color: 0xf4c438, emissive: 0xe69f00, emissiveIntensity: 0.52 });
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

  const gold24k = createToonMaterial({ color: 0xf7c942, emissive: 0xeba100, emissiveIntensity: 0.56 });
  const goldBright = createToonMaterial({ color: 0xffe885, emissive: 0xffcb38, emissiveIntensity: 0.68 });
  const goldDeep = createToonMaterial({ color: 0xd19412, emissive: 0xa66e00, emissiveIntensity: 0.44 });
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

  const gold24k = createToonMaterial({ color: 0xf7c942, emissive: 0xeba100, emissiveIntensity: 0.56 });
  const goldBright = createToonMaterial({ color: 0xffe885, emissive: 0xffcb38, emissiveIntensity: 0.72 });
  const radiantGlow = new THREE.MeshBasicMaterial({ color: 0xfffce0 });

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

/**
 * ============================================================================
 * SUPERHERO MASK / HELMET SCULPTING & CANVAS TEXTURE HELPERS
 * Calibrated directly to fighter_base.glb's Head bone local space:
 * - Head center: (0, 0.115, 0.004), radius ~0.105
 * - Fighter eyes: y = 0.094, x = ±0.044, z = 0.112
 * - Crown top: y = 0.227
 * ============================================================================
 */
function createSculptedHeadShell(
  rx: number,
  ry: number,
  rz: number,
  cy: number,
  cz: number,
  jawTaper = 0.15
): THREE.BufferGeometry {
  // phiStart = -PI/2 puts u = 0.5 dead center on +Z (front face) and hides the UV seam cleanly at -Z (back)!
  const geo = new THREE.SphereGeometry(1, 32, 24, -Math.PI / 2, Math.PI * 2, 0, Math.PI);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const taper = vy < 0 ? 1 - jawTaper * Math.pow(-vy, 1.35) : 1;
    pos.setXYZ(i, vx * rx * taper, cy + vy * ry, cz + vz * rz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Projects a 2D angular polygon ([ax, ay] in radians around front +Z) directly onto the sculpted head ellipsoid.
 * Guarantees outward-facing triangle winding & zero flat box-corner clipping!
 */
function createCurvedHeadPatch(
  contour: [number, number][],
  rx: number,
  ry: number,
  rz: number,
  cy: number,
  cz: number,
  jawTaper: number,
  radialOffset: number
): THREE.BufferGeometry {
  const toWorld = (ax: number, ay: number): THREE.Vector3 => {
    const vx = Math.sin(ax) * Math.cos(ay);
    const vy = Math.sin(ay);
    const vz = Math.cos(ax) * Math.cos(ay);
    const taper = vy < 0 ? 1 - jawTaper * Math.pow(-vy, 1.35) : 1;
    return new THREE.Vector3(
      vx * (rx + radialOffset) * taper,
      cy + vy * (ry + radialOffset),
      cz + vz * (rz + radialOffset)
    );
  };

  let cAx = 0;
  let cAy = 0;
  for (const [ax, ay] of contour) {
    cAx += ax;
    cAy += ay;
  }
  cAx /= contour.length;
  cAy /= contour.length;

  const centerPt = toWorld(cAx, cAy);
  const outward = new THREE.Vector3(
    Math.sin(cAx) * Math.cos(cAy),
    Math.sin(cAy),
    Math.cos(cAx) * Math.cos(cAy)
  ).normalize();

  const ringPts = contour.map(([ax, ay]) => toWorld(ax, ay));
  const positions: number[] = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let i = 0; i < ringPts.length; i++) {
    const p1 = ringPts[i];
    const p2 = ringPts[(i + 1) % ringPts.length];
    e1.subVectors(p1, centerPt);
    e2.subVectors(p2, centerPt);
    cross.crossVectors(e1, e2);
    if (cross.dot(outward) >= 0) {
      positions.push(centerPt.x, centerPt.y, centerPt.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    } else {
      positions.push(centerPt.x, centerPt.y, centerPt.z, p2.x, p2.y, p2.z, p1.x, p1.y, p1.z);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

let ironMaskTexCache: THREE.CanvasTexture | null = null;
let spiderMaskTexCache: THREE.CanvasTexture | null = null;
let sentinelHelmetTexCache: THREE.CanvasTexture | null = null;

function getIronMaskTexture(): THREE.CanvasTexture {
  if (ironMaskTexCache) return ironMaskTexCache;
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Rich metallic crimson helmet base
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#c81b24');
  bg.addColorStop(0.5, '#b0141c');
  bg.addColorStop(1, '#820c14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5; // u = 0.5 is dead front (+Z)!

  // Subtle crimson mechanical seam lines on sides & crown
  ctx.strokeStyle = '#33060a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 88, 120); ctx.lineTo(cx - 122, 240); ctx.lineTo(cx - 96, 370);
  ctx.moveTo(cx + 88, 120); ctx.lineTo(cx + 122, 240); ctx.lineTo(cx + 96, 370);
  ctx.stroke();

  // Iconic 24K Metallic Gold Faceplate with signature center crimson widow's peak!
  const goldGrad = ctx.createLinearGradient(cx - 72, 135, cx + 72, 395);
  goldGrad.addColorStop(0, '#ffe37a');
  goldGrad.addColorStop(0.45, '#f5c030');
  goldGrad.addColorStop(1, '#d49312');

  ctx.beginPath();
  // Start at top of crimson center widow's-peak dip on forehead
  ctx.moveTo(cx, 198);
  // Right forehead gold arch up & over brow
  ctx.lineTo(cx + 18, 148);
  ctx.lineTo(cx + 56, 152);
  ctx.lineTo(cx + 76, 206);
  // Sleek tapered cheek & jaw silhouette
  ctx.lineTo(cx + 74, 274);
  ctx.lineTo(cx + 52, 336);
  ctx.lineTo(cx + 32, 382);
  // Flat heroic chin base
  ctx.lineTo(cx - 32, 382);
  // Mirror left cheek & forehead arch
  ctx.lineTo(cx - 52, 336);
  ctx.lineTo(cx - 74, 274);
  ctx.lineTo(cx - 76, 206);
  ctx.lineTo(cx - 56, 152);
  ctx.lineTo(cx - 18, 148);
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#111216';
  ctx.stroke();

  // Crimson center jaw-vent accent strip along bottom edge
  ctx.fillStyle = '#9e1018';
  ctx.beginPath();
  ctx.moveTo(cx - 24, 384);
  ctx.lineTo(cx + 24, 384);
  ctx.lineTo(cx + 18, 412);
  ctx.lineTo(cx - 18, 412);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#111216';
  ctx.stroke();

  // Sculpted armor brow & cheekbone contour panel lines inside gold faceplate
  ctx.strokeStyle = '#5c3c06';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  // Brow furrow crease
  ctx.moveTo(cx - 56, 246); ctx.lineTo(cx - 11, 256); ctx.lineTo(cx, 252);
  ctx.lineTo(cx + 11, 256); ctx.lineTo(cx + 56, 246);
  // Cheekbone diagonal armor seams
  ctx.moveTo(cx - 68, 286); ctx.lineTo(cx - 34, 318); ctx.lineTo(cx - 22, 380);
  ctx.moveTo(cx + 68, 286); ctx.lineTo(cx + 34, 318); ctx.lineTo(cx + 22, 380);
  ctx.stroke();

  // Iconic horizontal dark mouth slit
  ctx.fillStyle = '#15171d';
  ctx.beginPath();
  ctx.moveTo(cx - 21, 342);
  ctx.lineTo(cx + 21, 342);
  ctx.lineTo(cx + 16, 351);
  ctx.lineTo(cx - 16, 351);
  ctx.closePath();
  ctx.fill();

  // Recessed dark eye visor sockets aligned exactly behind 3D cyan slits (dx = 11..42px, y = 256..288px)
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = '#0e131b';
    ctx.beginPath();
    ctx.moveTo(cx + sgn * 11, 270);
    ctx.lineTo(cx + sgn * 39, 258);
    ctx.lineTo(cx + sgn * 42, 276);
    ctx.lineTo(cx + sgn * 14, 286);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  ironMaskTexCache = tex;
  return tex;
}

function getSpiderMaskTexture(): THREE.CanvasTexture {
  if (spiderMaskTexCache) return spiderMaskTexCache;
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Vibrant classic comic crimson spider mask base
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, 310);
  bg.addColorStop(0, '#e32028');
  bg.addColorStop(0.65, '#cc1820');
  bg.addColorStop(1, '#9e1018');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Spiderweb center right on the nose bridge (u = 0.5, slightly below equator)
  const cx = W * 0.5;
  const cy = H * 0.54;
  ctx.strokeStyle = '#101218';
  ctx.lineWidth = 3.2;

  const numSpokes = 16;
  const maxR = 340;
  // Radial web spokes
  for (let i = 0; i < numSpokes; i++) {
    const a = (i / numSpokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    ctx.stroke();
  }

  // Concentric scalloped spiderweb rings (authentic comic catenary sag!)
  const rings = [24, 52, 84, 120, 160, 204, 252, 304];
  ctx.lineWidth = 2.6;
  for (const r of rings) {
    ctx.beginPath();
    for (let i = 0; i < numSpokes; i++) {
      const a0 = (i / numSpokes) * Math.PI * 2;
      const a1 = ((i + 1) / numSpokes) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const x0 = cx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const xm = cx + Math.cos(am) * (r * 0.88);
      const ym = cy + Math.sin(am) * (r * 0.88);
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      if (i === 0) ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(xm, ym, x1, y1);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  spiderMaskTexCache = tex;
  return tex;
}

function getSentinelHelmetTexture(): THREE.CanvasTexture {
  if (sentinelHelmetTexCache) return sentinelHelmetTexCache;
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Deep tactical cobalt-navy helmet finish
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1c4ba3');
  bg.addColorStop(0.55, '#133880');
  bg.addColorStop(1, '#0d265c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Crisp tactical armor seam lines & brow trim along bottom edge
  ctx.strokeStyle = '#091633';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, H - 8); ctx.lineTo(W, H - 8);
  ctx.moveTo(W * 0.34, 40); ctx.lineTo(W * 0.34, H);
  ctx.moveTo(W * 0.66, 40); ctx.lineTo(W * 0.66, H);
  ctx.stroke();

  // Subtle silver tactical stitching along side ridges
  ctx.strokeStyle = 'rgba(215, 234, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(W * 0.355, 50); ctx.lineTo(W * 0.355, H - 14);
  ctx.moveTo(W * 0.645, 50); ctx.lineTo(W * 0.645, H - 14);
  ctx.stroke();
  ctx.setLineDash([]);

  // Iconic Bold Metallic-White Forehead 'A' Emblem dead center on front (+Z -> u = 0.5)
  const cx = W * 0.5;
  ctx.font = '900 88px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#0a1428';
  ctx.strokeText('A', cx, H * 0.72);
  ctx.fillStyle = '#f5f8ff';
  ctx.fillText('A', cx, H * 0.72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sentinelHelmetTexCache = tex;
  return tex;
}

/**
 * ============================================================================
 * 5. CRIMSON ARMOR MK-88 (Iron Striker) — Sculpted Armored Helmet, Arc Reactor & Twin Jet Thrusters!
 * ============================================================================
 */
function buildIronStrikerHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_IronStriker';

  const helmetMat = createToonMaterial({
    color: 0xffffff,
    map: getIronMaskTexture(),
    emissive: 0x5c110d,
    emissiveIntensity: 0.24,
  });
  const crimsonArmor = createToonMaterial({ color: 0xb8161f, emissive: 0x8f0d14, emissiveIntensity: 0.36 });
  const goldPlate = createToonMaterial({ color: 0xf4c438, emissive: 0xd99000, emissiveIntensity: 0.48 });
  const arcGlow = new THREE.MeshBasicMaterial({ color: 0x9cf8ff });

  const RX = 0.124;
  const RY = 0.13;
  const RZ = 0.131;
  const CY = 0.116;
  const CZ = 0.004;
  const TAPER = 0.16;

  // 1. Sleek sculpted anatomical helmet shell with razor-sharp gold faceplate texture!
  const shellGeo = createSculptedHeadShell(RX, RY, RZ, CY, CZ, TAPER);
  const shellMesh = new THREE.Mesh(shellGeo, helmetMat);
  attachInkOutline(shellMesh, 0.0065, 0x0b0c10);
  g.add(shellMesh);

  // 2. Low-profile aerodynamic center crown ridge & circular side ear actuator pods
  const crimsonParts: THREE.BufferGeometry[] = [
    box(0.036, 0.018, 0.165, 0, 0.242, -0.012, -0.08, 0, 0),
    cyl(0.032, 0.032, 0.022, -0.123, 0.104, -0.004, 0, 0, Math.PI / 2, 12),
    cyl(0.032, 0.032, 0.022, 0.123, 0.104, -0.004, 0, 0, Math.PI / 2, 12),
  ];
  addMerged(g, crimsonParts, crimsonArmor, 0.005);

  const goldParts: THREE.BufferGeometry[] = [
    cyl(0.02, 0.02, 0.028, -0.126, 0.104, -0.004, 0, 0, Math.PI / 2, 12),
    cyl(0.02, 0.02, 0.028, 0.126, 0.104, -0.004, 0, 0, Math.PI / 2, 12),
  ];
  addMerged(g, goldParts, goldPlate, 0.004);

  // 3. Curved 3D glowing electric cyan-white visor eye slits hugging the exact helmet curvature!
  const eyeGeos: THREE.BufferGeometry[] = [];
  for (const sgn of [-1, 1] as const) {
    const slit: [number, number][] = [
      [sgn * 0.17, -0.105],
      [sgn * 0.44, -0.045],
      [sgn * 0.47, -0.105],
      [sgn * 0.2, -0.155],
    ];
    eyeGeos.push(createCurvedHeadPatch(slit, RX, RY, RZ, CY, CZ, TAPER, 0.0045));
  }
  addMerged(g, eyeGeos, arcGlow, 0);

  return g;
}

function buildIronStrikerChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_IronStriker';

  const crimsonArmor = createToonMaterial({ color: 0xb8161f, emissive: 0x8f0d14, emissiveIntensity: 0.42 });
  const goldPlate = createToonMaterial({ color: 0xf4c438, emissive: 0xd99000, emissiveIntensity: 0.52 });
  const darkMetal = createToonMaterial({ color: 0x1c202a, emissive: 0x0e6e8f, emissiveIntensity: 0.35 });
  const arcGlow = new THREE.MeshBasicMaterial({ color: 0x8ef7ff });

  // Sculpted Crimson Armored Shoulder Pauldrons + Chest Plates + Back Jet Housing
  const crimsonParts: THREE.BufferGeometry[] = [
    sphere(0.094, -0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    sphere(0.094, 0.205, 0.168, 0.0, 1.15, 0.72, 1.05, 10, 8),
    // Angled crimson pec armor plates framing the Arc Reactor
    box(0.095, 0.105, 0.032, -0.082, 0.108, 0.132, 0, -0.22, -0.08),
    box(0.095, 0.105, 0.032, 0.082, 0.108, 0.132, 0, 0.22, 0.08),
    // Sleek sculpted back spine flight pack
    box(0.16, 0.22, 0.052, 0, 0.11, -0.138, 0.06, 0, 0),
    // Twin angled wing-flap stabilizers on back pack
    box(0.11, 0.16, 0.02, -0.125, 0.155, -0.162, 0.14, -0.32, 0.38),
    box(0.11, 0.16, 0.02, 0.125, 0.155, -0.162, 0.14, 0.32, -0.38),
  ];
  addMerged(g, crimsonParts, crimsonArmor, 0.006);

  // Gold Reactor Rim + Collar Trim + Shoulder Accent Strips
  const goldParts: THREE.BufferGeometry[] = [
    cyl(0.056, 0.056, 0.024, 0, 0.105, 0.144, Math.PI / 2, 0, 0, 12),
    box(0.165, 0.028, 0.044, 0, 0.212, -0.118, 0.24, 0, 0),
    box(0.055, 0.022, 0.082, -0.205, 0.218, 0, 0, 0, 0.25),
    box(0.055, 0.022, 0.082, 0.205, 0.218, 0, 0, 0, -0.25),
    // Twin back thruster housings
    cyl(0.036, 0.048, 0.12, -0.062, 0.052, -0.168, 0.36, 0, 0.12, 10),
    cyl(0.036, 0.048, 0.12, 0.062, 0.052, -0.168, 0.36, 0, -0.12, 10),
  ];
  addMerged(g, goldParts, goldPlate, 0.0055);

  const darkParts: THREE.BufferGeometry[] = [
    cyl(0.044, 0.044, 0.026, 0, 0.105, 0.147, Math.PI / 2, 0, 0, 12),
  ];
  addMerged(g, darkParts, darkMetal, 0.003);

  // Blazing Cyan-White Arc Reactor Core + Back Twin Plasma Thruster Nozzles!
  const glowParts: THREE.BufferGeometry[] = [
    cyl(0.035, 0.035, 0.03, 0, 0.105, 0.152, Math.PI / 2, 0, 0, 12),
    // Back thruster exhaust cones
    cone(0.032, 0.12, -0.068, -0.038, -0.195, Math.PI + 0.36, 0, 0.12, 8),
    cone(0.032, 0.12, 0.068, -0.038, -0.195, Math.PI + 0.36, 0, -0.12, 8),
  ];
  addMerged(g, glowParts, arcGlow, 0.003);

  return g;
}

/**
 * ============================================================================
 * 6. STREET ARACHNID — Seamless Webbed Mask + Curved Comic White Spider Lenses!
 * ============================================================================
 */
function buildStreetArachnidHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_StreetArachnid';

  const maskMat = createToonMaterial({
    color: 0xffffff,
    map: getSpiderMaskTexture(),
    emissive: 0x6b0b12,
    emissiveIntensity: 0.24,
  });
  const inkBlack = new THREE.MeshBasicMaterial({ color: 0x0b0c10 });
  const lensWhite = new THREE.MeshBasicMaterial({ color: 0xfafdff });

  const RX = 0.122;
  const RY = 0.128;
  const RZ = 0.129;
  const CY = 0.116;
  const CZ = 0.004;
  const TAPER = 0.16;

  // 1. Sleek full-head crimson spiderweb mask (smoothly contoured jawline, zero clipping!)
  const maskGeo = createSculptedHeadShell(RX, RY, RZ, CY, CZ, TAPER);
  const maskMesh = new THREE.Mesh(maskGeo, maskMat);
  attachInkOutline(maskMesh, 0.0065, 0x0b0c10);
  g.add(maskMesh);

  // 2. Iconic expressive curved Spider-Man lenses projected smoothly onto the mask ellipsoid!
  const outerFrames: THREE.BufferGeometry[] = [];
  const innerLenses: THREE.BufferGeometry[] = [];

  // Smooth expressive comic teardrop-wing eye silhouette in angular radians [ax, ay]
  const baseLens: [number, number][] = [
    [0.095, -0.165], // sharp inner corner by nose bridge
    [0.19, -0.225],  // rounded lower inner cheek
    [0.34, -0.22],   // lower outer curve
    [0.48, -0.135],  // outer cheek sweep
    [0.59, 0.035],   // rising outer edge
    [0.61, 0.125],   // sharp heroic upper-outer wingtip!
    [0.47, 0.105],   // upper brow arch
    [0.32, 0.035],   // fierce angled upper brow
    [0.19, -0.055],  // curving down to nose bridge
  ];

  // Compute centroid for clean inner-lens inset
  let cX = 0;
  let cY = 0;
  for (const [ax, ay] of baseLens) {
    cX += ax;
    cY += ay;
  }
  cX /= baseLens.length;
  cY /= baseLens.length;

  const innerBase: [number, number][] = baseLens.map(([ax, ay]) => [
    cX + (ax - cX) * 0.72,
    cY + (ay - cY) * 0.7,
  ]);

  for (const sgn of [-1, 1] as const) {
    const outerPts: [number, number][] = baseLens.map(([ax, ay]) => [sgn * ax, ay]);
    const innerPts: [number, number][] = innerBase.map(([ax, ay]) => [sgn * ax, ay]);
    outerFrames.push(createCurvedHeadPatch(outerPts, RX, RY, RZ, CY, CZ, TAPER, 0.0032));
    innerLenses.push(createCurvedHeadPatch(innerPts, RX, RY, RZ, CY, CZ, TAPER, 0.0058));
  }

  addMerged(g, outerFrames, inkBlack, 0);
  addMerged(g, innerLenses, lensWhite, 0);

  return g;
}

function buildStreetArachnidChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_StreetArachnid';

  const inkBlack = createToonMaterial({ color: 0x111218, emissive: 0x0c347a, emissiveIntensity: 0.3 });
  const webCrimson = createToonMaterial({ color: 0xe61e28, emissive: 0xba121a, emissiveIntensity: 0.48 });

  // 3D Sculpted Front Black Spider Emblem + 8 sharp angled spider legs
  const frontSpider: THREE.BufferGeometry[] = [
    sphere(0.024, 0, 0.118, 0.144, 0.85, 1.1, 0.55, 8, 6),
    sphere(0.032, 0, 0.072, 0.142, 0.9, 1.25, 0.55, 8, 6),
  ];
  for (const sgn of [-1, 1]) {
    // 4 sharp sculpted spider legs per side on chest
    frontSpider.push(
      box(0.072, 0.012, 0.014, sgn * 0.045, 0.145, 0.136, 0, -sgn * 0.25, sgn * 0.55),
      box(0.082, 0.012, 0.014, sgn * 0.052, 0.115, 0.135, 0, -sgn * 0.28, sgn * 0.18),
      box(0.082, 0.012, 0.014, sgn * 0.052, 0.082, 0.134, 0, -sgn * 0.28, -sgn * 0.22),
      box(0.074, 0.012, 0.014, sgn * 0.044, 0.048, 0.132, 0, -sgn * 0.24, -sgn * 0.58)
    );
  }
  addMerged(g, frontSpider, inkBlack, 0.003);

  // Oversized Iconic Crimson 3D Back Spider Crest!
  const backSpider: THREE.BufferGeometry[] = [
    sphere(0.036, 0, 0.135, -0.14, 0.9, 1.1, 0.5, 8, 6),
    sphere(0.05, 0, 0.068, -0.138, 1.0, 1.22, 0.5, 8, 6),
  ];
  for (const sgn of [-1, 1]) {
    backSpider.push(
      box(0.115, 0.018, 0.018, sgn * 0.072, 0.168, -0.134, 0, sgn * 0.22, sgn * 0.52),
      box(0.125, 0.018, 0.018, sgn * 0.082, 0.125, -0.132, 0, sgn * 0.26, sgn * 0.16),
      box(0.125, 0.018, 0.018, sgn * 0.082, 0.075, -0.132, 0, sgn * 0.26, -sgn * 0.24),
      box(0.11, 0.018, 0.018, sgn * 0.068, 0.025, -0.13, 0, sgn * 0.22, -sgn * 0.62)
    );
  }
  addMerged(g, backSpider, webCrimson, 0.004);

  return g;
}

/**
 * ============================================================================
 * 7. CAPTAIN SENTINEL — Open-Face Winged Tactical Helmet (Eyes & Jaw Cleanly Visible!) + 3D Shield!
 * ============================================================================
 */
function buildCaptainSentinelHead(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipHead_CaptainSentinel';

  const domeMat = createToonMaterial({
    color: 0xffffff,
    map: getSentinelHelmetTexture(),
    emissive: 0x0a2260,
    emissiveIntensity: 0.26,
    side: THREE.DoubleSide,
  });
  const cowlBlue = createToonMaterial({
    color: 0x133880,
    emissive: 0x0a2468,
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide,
  });
  const silverWhite = createToonMaterial({ color: 0xf5f8ff, emissive: 0x8cc8ff, emissiveIntensity: 0.42 });
  const leatherStrap = createToonMaterial({ color: 0x452716 });

  // 1. Smooth hemispherical upper helmet dome sitting cleanly ABOVE the eyes (rim at y = 0.122, eyes at y = 0.094!)
  const domeGeo = new THREE.SphereGeometry(1, 32, 16, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.49);
  domeGeo.scale(0.123, 0.124, 0.129);
  domeGeo.translate(0, 0.122, 0.002);
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  attachInkOutline(domeMesh, 0.0055, 0x0b0c10);
  g.add(domeMesh);

  // 2. Smooth back & ear-guard tactical shell (leaves front face ±50° 100% OPEN so eyes, nose & mouth show cleanly!)
  const cowlGeo = new THREE.SphereGeometry(
    1,
    24,
    12,
    Math.PI * 0.78,
    Math.PI * 1.44,
    Math.PI * 0.46,
    Math.PI * 0.4
  );
  cowlGeo.scale(0.122, 0.124, 0.128);
  cowlGeo.translate(0, 0.122, 0.002);
  const cowlMesh = new THREE.Mesh(cowlGeo, cowlBlue);
  attachInkOutline(cowlMesh, 0.005, 0x0b0c10);
  g.add(cowlMesh);

  // 3. Sleek sculpted 3D swept-back silver-white temple wings (real feathered wing Shape!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.072, 0.038);
  wingShape.lineTo(0.056, 0.012);
  wingShape.lineTo(0.076, 0.006);
  wingShape.lineTo(0.048, -0.012);
  wingShape.lineTo(0.06, -0.024);
  wingShape.lineTo(0.004, -0.022);
  wingShape.closePath();

  const wingParts: THREE.BufferGeometry[] = [];
  for (const sgn of [-1, 1] as const) {
    const wGeo = normGeo(
      new THREE.ExtrudeGeometry(wingShape, { depth: 0.008, bevelEnabled: false, curveSegments: 4 })
    );
    wGeo.translate(0, 0, -0.004);
    // Orient wing so +X of shape sweeps BACKWARD along -Z and flares cleanly OUTWARD away from helmet!
    wGeo.rotateY(Math.PI / 2);
    wGeo.rotateY(-sgn * 0.16);
    wGeo.rotateZ(sgn * 0.1);
    wGeo.translate(sgn * 0.123, 0.15, 0.022);
    wingParts.push(wGeo);
  }
  addMerged(g, wingParts, silverWhite, 0.0035);

  // 4. Neat thin curved tactical leather chin-strap hugging the jawline (no chunky blocks!)
  const strapArc = normGeo(new THREE.TorusGeometry(0.105, 0.0075, 6, 20, Math.PI));
  strapArc.rotateZ(Math.PI); // arch curves downward under the chin
  strapArc.rotateX(-0.48);   // angle forward under jawline
  strapArc.translate(0, 0.102, 0.012);
  addMerged(g, [strapArc], leatherStrap, 0.0025);

  return g;
}

function buildCaptainSentinelChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'VipChest_CaptainSentinel';

  const heroBlue = createToonMaterial({ color: 0x133880, emissive: 0x0b2e88, emissiveIntensity: 0.44 });
  const shieldRed = createToonMaterial({ color: 0xd11b24, emissive: 0x9e0f18, emissiveIntensity: 0.44 });
  const silverWhite = createToonMaterial({ color: 0xf7f9ff, emissive: 0x8cc8ff, emissiveIntensity: 0.48 });
  const leatherStrap = createToonMaterial({ color: 0x52311d });

  // Helper: 5-point sculpted 3D star geometry array centered at (cx, cy, cz) facing +Z or -Z
  const pushStar5 = (
    target: THREE.BufferGeometry[],
    cx: number,
    cy: number,
    cz: number,
    outerR: number,
    thick: number
  ) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const ray = normGeo(new THREE.ConeGeometry(outerR * 0.34, outerR, 4));
      ray.scale(1, 1, thick / Math.max(0.01, outerR * 0.68));
      ray.translate(0, outerR * 0.42, 0);
      ray.rotateZ(a);
      ray.translate(cx, cy, cz);
      target.push(ray);
    }
  };

  // Tactical Navy Shoulder Pads + Center Blue Shield Disc on Back
  const blueParts: THREE.BufferGeometry[] = [
    sphere(0.088, -0.202, 0.165, 0, 1.12, 0.68, 1.0, 10, 8),
    sphere(0.088, 0.202, 0.165, 0, 1.12, 0.68, 1.0, 10, 8),
    // Iconic Vibranium Shield: Center Cobalt-Blue Disc (back z = -0.175)
    cyl(0.105, 0.11, 0.026, 0, 0.095, -0.176, Math.PI / 2, 0, 0, 20),
  ];
  addMerged(g, blueParts, heroBlue, 0.0055);

  // Iconic Vibranium Shield: Outer & Inner Crimson-Red Rings!
  const redParts: THREE.BufferGeometry[] = [
    // Outer wide crimson ring (radius 0.275)
    cyl(0.275, 0.278, 0.016, 0, 0.095, -0.16, Math.PI / 2, 0, 0, 28),
    // Inner crimson ring (radius 0.165)
    cyl(0.165, 0.168, 0.022, 0, 0.095, -0.17, Math.PI / 2, 0, 0, 24),
  ];
  addMerged(g, redParts, shieldRed, 0.0065);

  // Pure Metallic White Shield Ring + Raised 5-Point Chest Star + Shield Center Star!
  const whiteParts: THREE.BufferGeometry[] = [
    // Middle pure-white ring (radius 0.22)
    cyl(0.22, 0.223, 0.019, 0, 0.095, -0.165, Math.PI / 2, 0, 0, 26),
  ];
  // 5-Point Chest Star Emblem (front)
  pushStar5(whiteParts, 0, 0.105, 0.146, 0.068, 0.02);
  // 5-Point Vibranium Shield Center Star (back)
  pushStar5(whiteParts, 0, 0.095, -0.194, 0.088, 0.022);
  addMerged(g, whiteParts, silverWhite, 0.0045);

  // Brown tactical leather shoulder harness straps holding the shield
  const strapParts: THREE.BufferGeometry[] = [
    box(0.036, 0.24, 0.024, -0.095, 0.11, 0.132, 0, -0.16, -0.12),
    box(0.036, 0.24, 0.024, 0.095, 0.11, 0.132, 0, 0.16, 0.12),
    box(0.038, 0.24, 0.024, -0.095, 0.11, -0.134, 0, 0.16, 0.12),
    box(0.038, 0.24, 0.024, 0.095, 0.11, -0.134, 0, -0.16, -0.12),
  ];
  addMerged(g, strapParts, leatherStrap, 0.0035);

  return g;
}

export function buildVipHeadGear(setId: VipGearSetId): THREE.Group {
  if (setId === 'barongsai') return buildBarongsaiHead();
  if (setId === 'gatotkaca') return buildGatotkacaHead();
  if (setId === 'gold_sovereign') return buildGoldSovereignHead();
  if (setId === 'iron_striker') return buildIronStrikerHead();
  if (setId === 'street_arachnid') return buildStreetArachnidHead();
  if (setId === 'captain_sentinel') return buildCaptainSentinelHead();
  return buildOniShogunHead();
}

export function buildVipChestGear(setId: VipGearSetId): THREE.Group {
  if (setId === 'barongsai') return buildBarongsaiChest();
  if (setId === 'gatotkaca') return buildGatotkacaChest();
  if (setId === 'gold_sovereign') return buildGoldSovereignChest();
  if (setId === 'iron_striker') return buildIronStrikerChest();
  if (setId === 'street_arachnid') return buildStreetArachnidChest();
  if (setId === 'captain_sentinel') return buildCaptainSentinelChest();
  return buildOniShogunChest();
}

// ============================================================================
// BODY-HUGGING SKINNED AURA SHADER + 4 UNIQUE BONE-ATTACHED COSTUME EFFECTS
// (Zero floor rings! Hugs torso, arms, fists, legs & head through every move!)
// ============================================================================

export interface BodyAuraBones {
  chest: THREE.Object3D;
  head: THREE.Object3D;
  handL?: THREE.Object3D;
  handR?: THREE.Object3D;
}

interface SkinnedAuraConfig {
  styleIndex: number; // 0=gold, 1=fire, 2=lightning, 3=cyber_oni
  colorA: number;
  colorB: number;
  coreColor: number;
  thickness: number;
  speed: number;
}

const SKINNED_AURA_CONFIGS: Record<VipGearSetId, SkinnedAuraConfig> = {
  gold_sovereign: {
    styleIndex: 0,
    colorA: 0xffb703,
    colorB: 0xffe97d,
    coreColor: 0xffffff,
    thickness: 0.036,
    speed: 2.6,
  },
  barongsai: {
    styleIndex: 1,
    colorA: 0xe61924,
    colorB: 0xffb703,
    coreColor: 0xfff3b0,
    thickness: 0.04,
    speed: 4.0,
  },
  gatotkaca: {
    styleIndex: 2,
    colorA: 0x00d9ff,
    colorB: 0xffd54f,
    coreColor: 0xe8fdff,
    thickness: 0.034,
    speed: 5.5,
  },
  oni_shogun: {
    styleIndex: 3,
    colorA: 0xff1744,
    colorB: 0x00f0ff,
    coreColor: 0xffe0f0,
    thickness: 0.036,
    speed: 3.4,
  },
  iron_striker: {
    styleIndex: 0,
    colorA: 0xe61c24,
    colorB: 0xffc83d,
    coreColor: 0x9ef8ff,
    thickness: 0.036,
    speed: 3.2,
  },
  street_arachnid: {
    styleIndex: 2,
    colorA: 0x1e6bff,
    colorB: 0xff1e38,
    coreColor: 0xeef6ff,
    thickness: 0.034,
    speed: 5.2,
  },
  captain_sentinel: {
    styleIndex: 0,
    colorA: 0x1a5cff,
    colorB: 0xff2b3a,
    coreColor: 0xffffff,
    thickness: 0.035,
    speed: 2.8,
  },
};

export function createSkinnedBodyAuraMaterial(setId: VipGearSetId): THREE.ShaderMaterial {
  const cfg = SKINNED_AURA_CONFIGS[setId];
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uThickness: { value: cfg.thickness },
      uSpeed: { value: cfg.speed },
      uStyle: { value: cfg.styleIndex },
      uColorA: { value: new THREE.Color(cfg.colorA) },
      uColorB: { value: new THREE.Color(cfg.colorB) },
      uCore: { value: new THREE.Color(cfg.coreColor) },
    },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uTime;
      uniform float uThickness;
      uniform float uSpeed;
      uniform float uStyle;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>

        float t = uTime * uSpeed;
        float ripple = 0.0;
        if (uStyle < 0.5) {
          // 0: Liquid 24K Gold — smooth upward shimmer waves
          ripple = sin(position.y * 14.0 - t * 2.2 + position.x * 7.0) * 0.32
                 + cos(position.z * 11.0 - t * 1.7) * 0.22;
        } else if (uStyle < 1.5) {
          // 1: Barongsai Dragon Fire — tall licking flame spikes
          float f1 = sin(position.y * 18.0 - t * 3.1 + position.x * 13.0);
          float f2 = sin(position.z * 16.0 - t * 2.4 + position.y * 9.0);
          ripple = (f1 * 0.55 + f2 * 0.45) * 0.58;
        } else if (uStyle < 2.5) {
          // 2: Gatotkaca Lightning — crisp high-frequency electric crackle
          float q = floor(t * 7.0);
          float j = sin(position.y * 28.0 + q * 3.7 + position.x * 21.0);
          ripple = sign(j) * pow(abs(j), 1.8) * 0.55;
        } else {
          // 3: Cyber Oni — horizontal glitch bands & pulsing demon wave
          float band = step(0.65, fract(position.y * 7.5 - t * 0.9));
          ripple = sin(position.y * 15.0 - t * 2.4) * 0.28 + band * 0.42;
        }

        float extrude = uThickness * (0.72 + max(-0.25, ripple));
        transformed += normalize(objectNormal) * extrude;

        #include <skinning_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vViewNormal = normalize(normalMatrix * objectNormal);
        #include <project_vertex>
        vViewDir = normalize(-mvPosition.xyz);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSpeed;
      uniform float uStyle;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uCore;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewDir))), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 1.45);
        float t = uTime * uSpeed;
        float w = 0.0;
        float alpha = 0.0;
        vec3 col = uColorA;

        if (uStyle < 0.5) {
          // 0: 24K Gold Shimmer — warm liquid gold rim + sparkling flecks
          float wave = 0.5 + 0.5 * sin(vWorldPos.y * 12.0 - t * 2.1 + vWorldPos.x * 8.0);
          float cell = hash21(floor(vWorldPos.xy * 26.0 + vec2(0.0, -floor(t * 2.5))));
          float sparkle = step(0.92, cell) * (0.5 + 0.5 * sin(t * 9.0 + cell * 20.0));
          col = mix(uColorA, uColorB, wave);
          col = mix(col, uCore, clamp(pow(rim, 2.2) * 0.75 + sparkle, 0.0, 1.0));
          alpha = clamp(rim * (0.68 + wave * 0.34) + sparkle * 0.55, 0.0, 0.94);
        } else if (uStyle < 1.5) {
          // 1: Barongsai Dragon Fire — roaring upward flame streaks
          float f = 0.5 + 0.5 * sin(vWorldPos.y * 16.0 - t * 3.4 + sin(vWorldPos.x * 14.0 + vWorldPos.z * 12.0) * 1.8);
          float tip = smoothstep(0.22, 0.85, f);
          col = mix(uColorA, uColorB, tip);
          col = mix(col, uCore, smoothstep(0.68, 0.98, rim * f));
          alpha = clamp(rim * (0.45 + tip * 0.68), 0.0, 0.95);
        } else if (uStyle < 2.5) {
          // 2: Gatotkaca Electric Lightning — crisp crackling cyan/gold arcs on limbs
          float stepT = floor(t * 5.0);
          float arc = abs(sin(vWorldPos.y * 24.0 + sin(vWorldPos.x * 18.0 + stepT * 2.3) * 2.6 - t * 2.0));
          float bolt = smoothstep(0.86, 0.99, 1.0 - arc);
          float goldMix = step(0.7, fract(vWorldPos.y * 4.0 + stepT * 0.37));
          col = mix(uColorA, uColorB, goldMix * 0.65);
          col = mix(col, uCore, clamp(bolt + pow(rim, 2.6) * 0.6, 0.0, 1.0));
          alpha = clamp(rim * 0.65 + bolt * 0.82, 0.0, 0.96);
        } else {
          // 3: Cyber Oni Shogun — neon crimson/cyan dual-tone glitch mist
          float scan = 0.5 + 0.5 * sin(vWorldPos.y * 34.0 - t * 4.5);
          float sideWave = 0.5 + 0.5 * sin(vWorldPos.y * 6.5 - t * 1.8 + vWorldPos.z * 7.0);
          col = mix(uColorA, uColorB, smoothstep(0.35, 0.65, sideWave));
          col = mix(col, uCore, pow(rim, 2.5) * 0.55);
          alpha = clamp(rim * (0.58 + scan * 0.38), 0.0, 0.94);
        }

        alpha *= clamp(uIntensity, 0.0, 1.25);
        if (alpha < 0.03) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

let auraSparkTexCache: THREE.CanvasTexture | null = null;
let auraOrbTexCache: THREE.CanvasTexture | null = null;

function getAuraSparkTexture(): THREE.CanvasTexture {
  if (auraSparkTexCache) return auraSparkTexCache;
  const size = 64;
  const h = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rg = ctx.createRadialGradient(h, h, 2, h, h, h - 2);
  rg.addColorStop(0.0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.38, 'rgba(255,255,255,0.72)');
  rg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(h, 3);
  ctx.lineTo(h + 5, h - 5);
  ctx.lineTo(size - 3, h);
  ctx.lineTo(h + 5, h + 5);
  ctx.lineTo(h, size - 3);
  ctx.lineTo(h - 5, h + 5);
  ctx.lineTo(3, h);
  ctx.lineTo(h - 5, h - 5);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  auraSparkTexCache = tex;
  return tex;
}

function getAuraOrbTexture(): THREE.CanvasTexture {
  if (auraOrbTexCache) return auraOrbTexCache;
  const size = 64;
  const h = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rg = ctx.createRadialGradient(h, h, 2, h, h, h - 2);
  rg.addColorStop(0.0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  rg.addColorStop(0.7, 'rgba(255,255,255,0.28)');
  rg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  auraOrbTexCache = tex;
  return tex;
}

/**
 * Bone-attached unique body effects for each VIP / 24K costume:
 * - gold_sovereign: Radiant rising 24K golden stardust off chest/shoulders + golden fist rings
 * - barongsai: Blazing 3D dragon flame tongues wrapped directly on BOTH fists + rising fire embers off shoulders
 * - gatotkaca: Dynamically crackling 3D jagged lightning bolts arcing across chest, wings & both hands
 * - oni_shogun: 3 orbiting anime Oni spirit fire orbs (Hitodama) around back/shoulders + neon fist slash wisps
 */
export class VipAuraRig {
  private readonly setId: VipGearSetId;
  private readonly skinnedMat: THREE.ShaderMaterial;
  private readonly attachments: { parent: THREE.Object3D; node: THREE.Object3D }[] = [];

  private clock = Math.random() * 10;
  private boltClock = 0;

  // Shared body-attached rising motes (attached to Chest bone!)
  private motes: THREE.Points | null = null;
  private motePositions: Float32Array | null = null;
  private moteSeeds: { x: number; y: number; z: number; vy: number; phase: number; spread: number }[] = [];

  // Costume-specific animated nodes
  private fistFX: THREE.Group[] = [];
  private lightningLines: { line: THREE.LineSegments; anchorRadius: number; heightSpan: number }[] = [];
  private spiritOrbs: { group: THREE.Group; phase: number; radius: number; yBase: number }[] = [];
  private glowLight: THREE.PointLight | null = null;
  private baseLightIntensity = 2.6;

  constructor(setId: VipGearSetId, bones: BodyAuraBones, skinnedMat: THREE.ShaderMaterial) {
    this.setId = setId;
    this.skinnedMat = skinnedMat;

    const attach = (parent: THREE.Object3D | undefined, node: THREE.Object3D) => {
      if (!parent) return;
      parent.add(node);
      this.attachments.push({ parent, node });
    };

    // Dynamic radiant PointLight attached to Chest bone so VIP & 24K costumes visibly GLOW!
    const lightCfg: Record<VipGearSetId, { color: number; intensity: number }> = {
      gold_sovereign: { color: 0xffd24a, intensity: 3.4 },
      barongsai: { color: 0xff4526, intensity: 2.8 },
      gatotkaca: { color: 0x26e8ff, intensity: 3.0 },
      oni_shogun: { color: 0xff1e56, intensity: 2.9 },
      iron_striker: { color: 0x4ef2ff, intensity: 3.1 },
      street_arachnid: { color: 0x2c78ff, intensity: 2.9 },
      captain_sentinel: { color: 0x4592ff, intensity: 3.0 },
    };
    const lc = lightCfg[setId];
    this.baseLightIntensity = lc.intensity;
    this.glowLight = new THREE.PointLight(lc.color, lc.intensity, 3.8, 1.65);
    this.glowLight.position.set(0, 0.14, 0.24);
    attach(bones.chest, this.glowLight);

    if (setId === 'gold_sovereign') {
      // 1. Radiant 24K Golden Stardust drifting directly off Chest, Shoulders & Head
      this.buildBodyMotes(bones.chest, 34, 0xfff0a8, 0.145, 0.32, 0.72, 0.34);

      // 2. Glowing golden royal rings hugging both fists
      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const fg = new THREE.Group();
        fg.position.set(0, 0.04, 0);
        const r1 = new THREE.Mesh(
          new THREE.TorusGeometry(0.088, 0.0085, 6, 20),
          new THREE.MeshBasicMaterial({
            color: 0xffe47a,
            transparent: true,
            opacity: 0.86,
            depthWrite: false,
            blending: THREE.NormalBlending,
          })
        );
        const r2 = new THREE.Mesh(
          new THREE.TorusGeometry(0.068, 0.006, 6, 16),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        r2.rotation.x = Math.PI / 2;
        fg.add(r1, r2);
        attach(hand, fg);
        this.fistFX.push(fg);
      }
    } else if (setId === 'barongsai') {
      // 1. Rising crimson-gold dragon embers directly off the shoulders & chest
      this.buildBodyMotes(bones.chest, 28, 0xffb703, 0.135, 0.3, 0.65, 0.52);

      // 2. Blazing 3D Dragon Fire Fists wrapped around Hand_L & Hand_R!
      const outerFlameMat = new THREE.MeshBasicMaterial({
        color: 0xff2b2b,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const innerFlameMat = new THREE.MeshBasicMaterial({
        color: 0xffd54f,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const fg = new THREE.Group();
        fg.position.set(0, 0.05, 0);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const coneOuter = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.18, 5), outerFlameMat);
          coneOuter.position.set(Math.cos(a) * 0.048, 0.05, Math.sin(a) * 0.048);
          coneOuter.rotation.z = -Math.cos(a) * 0.28;
          coneOuter.rotation.x = Math.sin(a) * 0.28;
          fg.add(coneOuter);

          const coneInner = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.13, 5), innerFlameMat);
          coneInner.position.set(Math.cos(a) * 0.032, 0.04, Math.sin(a) * 0.032);
          fg.add(coneInner);
        }
        attach(hand, fg);
        this.fistFX.push(fg);
      }
    } else if (setId === 'gatotkaca') {
      // 1. Electric cyan sparks popping off the chest & shoulders
      this.buildBodyMotes(bones.chest, 24, 0x8ef7ff, 0.125, 0.34, 0.6, 0.45);

      // 2. Dynamic 3D jagged lightning bolts crackling directly across Chest/Wings & BOTH Fists!
      const chestBolt = this.createLightningGroup(0x4cf4ff, 6, 5);
      chestBolt.position.set(0, 0.08, 0);
      attach(bones.chest, chestBolt);
      this.lightningLines.push({ line: chestBolt, anchorRadius: 0.34, heightSpan: 0.44 });

      const goldBolt = this.createLightningGroup(0xffe066, 4, 4);
      goldBolt.position.set(0, 0.08, 0);
      attach(bones.chest, goldBolt);
      this.lightningLines.push({ line: goldBolt, anchorRadius: 0.3, heightSpan: 0.38 });

      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const hBolt = this.createLightningGroup(0x52f2ff, 3, 4);
        hBolt.position.set(0, 0.04, 0);
        attach(hand, hBolt);
        this.lightningLines.push({ line: hBolt, anchorRadius: 0.11, heightSpan: 0.16 });
      }
      this.regenerateLightningBolts();
    } else if (setId === 'oni_shogun') {
      // oni_shogun: 3 Floating Anime Oni Spirit Fire Orbs (Hitodama) orbiting shoulders/back + neon fist blades!
      this.buildBodyMotes(bones.chest, 24, 0x4ef7ff, 0.12, 0.32, 0.62, 0.4);

      const orbColors = [0xff1e4d, 0x00f0ff, 0xff2b55];
      const orbTex = getAuraOrbTexture();
      for (let i = 0; i < 3; i++) {
        const og = new THREE.Group();
        const col = orbColors[i];

        // Glowing core sphere
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        // Translucent flame halo shell
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.082, 10, 8),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            blending: THREE.NormalBlending,
          })
        );
        // Upward flame wisp tail
        const tail = new THREE.Mesh(
          new THREE.ConeGeometry(0.056, 0.18, 6),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.68,
            depthWrite: false,
          })
        );
        tail.position.y = 0.095;

        // Soft glow sprite
        const glowSpr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: orbTex,
            color: col,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        glowSpr.scale.set(0.32, 0.32, 1);

        og.add(core, halo, tail, glowSpr);
        attach(bones.chest, og);
        this.spiritOrbs.push({
          group: og,
          phase: (i / 3) * Math.PI * 2,
          radius: 0.38,
          yBase: 0.22 + (i % 2) * 0.08,
        });
      }

      // Neon cyber slash rings on both hands
      for (let i = 0; i < 2; i++) {
        const hand = i === 0 ? bones.handL : bones.handR;
        if (!hand) continue;
        const fg = new THREE.Group();
        fg.position.set(0, 0.045, 0);
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.085, 0.009, 5, 18, Math.PI * 1.35),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xff1e4d : 0x00f0ff,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
          })
        );
        fg.add(arc);
        attach(hand, fg);
        this.fistFX.push(fg);
      }
    }

    if (setId === 'iron_striker') {
      // 1. Rising gold-cyan repulsor plasma sparks off armor
      this.buildBodyMotes(bones.chest, 30, 0x8ef7ff, 0.135, 0.34, 0.68, 0.42);
      // 2. Glowing Repulsor Emitter Rings on BOTH palms/fists!
      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const fg = new THREE.Group();
        fg.position.set(0, 0.045, 0);
        const coreRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.01, 6, 18),
          new THREE.MeshBasicMaterial({
            color: 0x7ef6ff,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
          })
        );
        const goldRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.098, 0.007, 6, 18),
          new THREE.MeshBasicMaterial({
            color: 0xffcf40,
            transparent: true,
            opacity: 0.82,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        goldRing.rotation.x = Math.PI / 2;
        fg.add(coreRing, goldRing);
        attach(hand, fg);
        this.fistFX.push(fg);
      }
    } else if (setId === 'street_arachnid') {
      // 1. Electric cobalt-blue spider-sense sparks
      this.buildBodyMotes(bones.chest, 26, 0x74b9ff, 0.125, 0.32, 0.62, 0.46);
      // 2. Bio-Electric Blue & Crimson Lightning Arcs crackling across wrists & shoulders!
      const blueBolt = this.createLightningGroup(0x3b9eff, 5, 5);
      blueBolt.position.set(0, 0.08, 0);
      attach(bones.chest, blueBolt);
      this.lightningLines.push({ line: blueBolt, anchorRadius: 0.32, heightSpan: 0.42 });

      const redBolt = this.createLightningGroup(0xff2a44, 4, 4);
      redBolt.position.set(0, 0.08, 0);
      attach(bones.chest, redBolt);
      this.lightningLines.push({ line: redBolt, anchorRadius: 0.28, heightSpan: 0.36 });

      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const hBolt = this.createLightningGroup(0x66b8ff, 3, 4);
        hBolt.position.set(0, 0.04, 0);
        attach(hand, hBolt);
        this.lightningLines.push({ line: hBolt, anchorRadius: 0.105, heightSpan: 0.15 });
      }
      this.regenerateLightningBolts();
    } else if (setId === 'captain_sentinel') {
      // 1. Rising heroic white-blue starlight motes
      this.buildBodyMotes(bones.chest, 30, 0xd8ecff, 0.14, 0.34, 0.68, 0.36);
      // 2. Heroic Patriot Shield-Energy Rings (Cobalt Blue + Crimson Red) around both fists!
      for (const hand of [bones.handL, bones.handR]) {
        if (!hand) continue;
        const fg = new THREE.Group();
        fg.position.set(0, 0.045, 0);
        const blueRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.086, 0.009, 6, 20),
          new THREE.MeshBasicMaterial({
            color: 0x3b82f6,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
          })
        );
        const redRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.068, 0.007, 6, 18),
          new THREE.MeshBasicMaterial({
            color: 0xff3b47,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
          })
        );
        redRing.rotation.x = Math.PI / 2;
        fg.add(blueRing, redRing);
        attach(hand, fg);
        this.fistFX.push(fg);
      }
    }
  }

  private buildBodyMotes(
    parent: THREE.Object3D,
    count: number,
    colorHex: number,
    size: number,
    radius: number,
    heightSpan: number,
    speed: number
  ): void {
    this.motePositions = new Float32Array(count * 3);
    this.moteSeeds = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.45 + Math.random() * 0.65);
      const sd = {
        x: Math.cos(a) * r,
        y: -0.25 + Math.random() * heightSpan,
        z: Math.sin(a) * r * 0.78,
        vy: speed * (0.65 + Math.random() * 0.7),
        phase: Math.random() * Math.PI * 2,
        spread: radius,
      };
      this.moteSeeds.push(sd);
      this.motePositions[i * 3] = sd.x;
      this.motePositions[i * 3 + 1] = sd.y;
      this.motePositions[i * 3 + 2] = sd.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.motePositions, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: colorHex,
        map: getAuraSparkTexture(),
        size,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    parent.add(pts);
    this.attachments.push({ parent, node: pts });
    this.motes = pts;
  }

  private createLightningGroup(colorHex: number, boltCount: number, segsPerBolt: number): THREE.LineSegments {
    const vertexCount = boltCount * segsPerBolt * 2;
    const positions = new Float32Array(vertexCount * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.userData = { boltCount, segsPerBolt };
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    return new THREE.LineSegments(geo, mat);
  }

  private regenerateLightningBolts(): void {
    for (const item of this.lightningLines) {
      const geo = item.line.geometry;
      const { boltCount, segsPerBolt } = geo.userData as { boltCount: number; segsPerBolt: number };
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      let idx = 0;

      for (let b = 0; b < boltCount; b++) {
        const a0 = Math.random() * Math.PI * 2;
        const a1 = a0 + (Math.random() - 0.5) * 2.1;
        const r0 = item.anchorRadius * (0.65 + Math.random() * 0.4);
        const r1 = item.anchorRadius * (0.65 + Math.random() * 0.4);
        const sx = Math.cos(a0) * r0;
        const sy = (Math.random() - 0.45) * item.heightSpan;
        const sz = Math.sin(a0) * r0 * 0.85;
        const ex = Math.cos(a1) * r1;
        const ey = sy + (Math.random() - 0.3) * item.heightSpan * 0.85;
        const ez = Math.sin(a1) * r1 * 0.85;

        let px = sx;
        let py = sy;
        let pz = sz;
        for (let s = 1; s <= segsPerBolt; s++) {
          const f = s / segsPerBolt;
          const jitter = s === segsPerBolt ? 0 : item.anchorRadius * 0.28;
          const nx = sx + (ex - sx) * f + (Math.random() - 0.5) * jitter;
          const ny = sy + (ey - sy) * f + (Math.random() - 0.5) * jitter;
          const nz = sz + (ez - sz) * f + (Math.random() - 0.5) * jitter;
          arr[idx++] = px;
          arr[idx++] = py;
          arr[idx++] = pz;
          arr[idx++] = nx;
          arr[idx++] = ny;
          arr[idx++] = nz;
          px = nx;
          py = ny;
          pz = nz;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  public update(dt: number, intensity = 1.0): void {
    this.clock += dt;
    const t = this.clock;
    const clamped = Math.max(0, Math.min(1.4, intensity));
    const vis = clamped > 0.05;

    // Update skinned body-hugging shader uniforms
    this.skinnedMat.uniforms.uTime.value = t;
    this.skinnedMat.uniforms.uIntensity.value = clamped;

    if (this.glowLight) {
      const pulse = 0.88 + Math.sin(t * 4.8) * 0.16;
      this.glowLight.intensity = this.baseLightIntensity * pulse * clamped;
    }

    for (const att of this.attachments) {
      att.node.visible = vis;
    }
    if (!vis) return;

    // Animate chest-hugging rising motes (stardust / embers / sparks)
    if (this.motes && this.motePositions) {
      const posAttr = this.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.moteSeeds.length; i++) {
        const sd = this.moteSeeds[i];
        sd.y += dt * sd.vy * (0.85 + clamped * 0.35);
        if (sd.y > 0.52) {
          const a = Math.random() * Math.PI * 2;
          const r = sd.spread * (0.45 + Math.random() * 0.6);
          sd.x = Math.cos(a) * r;
          sd.z = Math.sin(a) * r * 0.78;
          sd.y = -0.28;
        }
        this.motePositions[i * 3] = sd.x + Math.sin(t * 3.4 + sd.phase) * 0.035;
        this.motePositions[i * 3 + 1] = sd.y;
        this.motePositions[i * 3 + 2] = sd.z + Math.cos(t * 3.0 + sd.phase) * 0.035;
      }
      posAttr.needsUpdate = true;
    }

    // Animate costume-specific bone-attached effects
    if (this.setId === 'gold_sovereign') {
      for (let i = 0; i < this.fistFX.length; i++) {
        const fg = this.fistFX[i];
        fg.rotation.y = t * (i === 0 ? 3.2 : -3.2);
        fg.rotation.x = Math.sin(t * 2.5 + i) * 0.45;
        fg.scale.setScalar(0.95 + Math.sin(t * 5.0 + i) * 0.12 * clamped);
      }
    } else if (this.setId === 'barongsai') {
      for (let i = 0; i < this.fistFX.length; i++) {
        const fg = this.fistFX[i];
        fg.rotation.y = t * (i === 0 ? 7.5 : -7.5);
        const flicker = (0.88 + Math.sin(t * 18.0 + i * 2.1) * 0.18) * (0.85 + clamped * 0.28);
        fg.scale.set(flicker, flicker * 1.15, flicker);
      }
    } else if (this.setId === 'gatotkaca' || this.setId === 'street_arachnid') {
      this.boltClock += dt;
      if (this.boltClock >= 0.065) {
        this.boltClock = 0;
        this.regenerateLightningBolts();
      }
    } else if (this.setId === 'iron_striker' || this.setId === 'captain_sentinel') {
      for (let i = 0; i < this.fistFX.length; i++) {
        const fg = this.fistFX[i];
        fg.rotation.y = t * (i === 0 ? 4.2 : -4.2);
        fg.rotation.x = Math.sin(t * 3.0 + i) * 0.55;
        fg.scale.setScalar(0.94 + Math.sin(t * 6.0 + i) * 0.14 * clamped);
      }
    } else if (this.setId === 'oni_shogun') {
      for (let i = 0; i < this.spiritOrbs.length; i++) {
        const orb = this.spiritOrbs[i];
        const a = t * 1.65 + orb.phase;
        orb.group.position.set(
          Math.cos(a) * orb.radius,
          orb.yBase + Math.sin(t * 3.2 + orb.phase) * 0.065,
          -0.14 + Math.sin(a) * 0.18
        );
        const s = 0.92 + Math.sin(t * 7.5 + orb.phase) * 0.12;
        orb.group.scale.setScalar(s);
      }
      for (let i = 0; i < this.fistFX.length; i++) {
        const fg = this.fistFX[i];
        fg.rotation.z = t * (i === 0 ? 6.0 : -6.0);
        fg.rotation.x = Math.cos(t * 4.0 + i) * 0.5;
      }
    }
  }

  public dispose(): void {
    for (const att of this.attachments) {
      att.parent.remove(att.node);
      att.node.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          for (const m of mat) m.dispose();
        } else if (mat) {
          mat.dispose();
        }
      });
    }
    this.attachments.length = 0;
    this.skinnedMat.dispose();
  }
}
