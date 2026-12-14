import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachInkOutline, createToonMaterial } from './toon';

export interface AnimatedVehicleHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  dir: 1 | -1;
  laneZ: number;
  speed: number;
  x: number;
  phase: number;
  wheelRadius: number;
  bounceAmp: number;
}

function prep(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function bx(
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
  const g = prep(new THREE.BoxGeometry(w, h, d));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function cy(
  rt: number,
  rb: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.BufferGeometry {
  const g = prep(new THREE.CylinderGeometry(rt, rb, h, seg));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function sp(
  r: number,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  ws = 10,
  hs = 8
): THREE.BufferGeometry {
  const g = prep(new THREE.SphereGeometry(r, ws, hs));
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function addMergedPart(
  parent: THREE.Group,
  geos: THREE.BufferGeometry[],
  mat: THREE.Material,
  outline = 0.012
): void {
  if (geos.length === 0) return;
  const m = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!m) return;
  const mesh = new THREE.Mesh(m, mat);
  if (outline > 0) attachInkOutline(mesh, outline, 0x0d0e12);
  parent.add(mesh);
}

/** Creates a spinning cel-shaded wheel assembly (dark rubber tire + metallic alloy rim + 5 spokes!). */
function createSpinningWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material
): THREE.Group {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 14),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  attachInkOutline(tire, 0.01, 0x0d0e12);
  w.add(tire);

  const rimParts: THREE.BufferGeometry[] = [
    cy(radius * 0.58, radius * 0.58, width + 0.015, 10, 0, 0, 0, 0, 0, Math.PI / 2),
  ];
  // Spokes visible on outer rim faces so wheel rotation reads clearly in motion!
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    rimParts.push(bx(width + 0.025, radius * 1.04, 0.036, 0, 0, 0, a, 0, 0));
  }
  addMergedPart(w, rimParts, rimMat, 0);
  return w;
}

export interface MotorMaticOptions {
  bodyColor: number;
  accentColor?: number;
  jacketColor: number;
  helmetColor: number;
  isOjol?: boolean;
  headlightMat: THREE.Material;
  taillightMat: THREE.Material;
}

/**
 * Polished Indonesian Motor Matic (Vario / Beat / Ojol style) with spinning alloy wheels,
 * sculpted fairing, mirrors, exhaust muffler, license plate, glowing lights & articulated rider!
 * Forward axis = +Z.
 */
export function createMotorMatic(opts: MotorMaticOptions): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const g = new THREE.Group();
  const bodyMat = createToonMaterial({ color: opts.bodyColor });
  const accentMat = createToonMaterial({ color: opts.accentColor ?? 0xebe6da });
  const darkMat = createToonMaterial({ color: 0x1a1d24 });
  const chromeMat = createToonMaterial({ color: 0xc2ccd8 });
  const jacketMat = createToonMaterial({ color: opts.jacketColor });
  const helmetMat = createToonMaterial({ color: opts.helmetColor });
  const skinMat = createToonMaterial({ color: 0xc99672 });
  const pantsMat = createToonMaterial({ color: 0x222938 });
  const visorMat = new THREE.MeshBasicMaterial({ color: 0x141b26 });

  // 2 Spinning wheels (front z = +0.62, rear z = -0.58, r = 0.25)
  const wheelR = 0.25;
  const wFront = createSpinningWheel(wheelR, 0.11, darkMat, chromeMat);
  wFront.position.set(0, wheelR, 0.62);
  const wRear = createSpinningWheel(wheelR, 0.13, darkMat, chromeMat);
  wRear.position.set(0, wheelR, -0.58);
  g.add(wFront, wRear);

  // Sculpted sporty motor matic body fairing (sloped front nose, leg shield, tapered side-rear panels, front mudguard!)
  addMergedPart(
    g,
    [
      // Front angled fairing nose & leg shield
      bx(0.42, 0.56, 0.22, 0, 0.64, 0.44, -0.26, 0, 0),
      bx(0.36, 0.24, 0.26, 0, 0.9, 0.36, -0.18, 0, 0),
      // Front fender curving over front tire
      bx(0.18, 0.08, 0.36, 0, 0.5, 0.64, 0.2, 0, 0),
      // Tapered rear body cowling & side panels
      bx(0.42, 0.36, 0.78, 0, 0.58, -0.34, 0.08, 0, 0),
      bx(0.32, 0.18, 0.32, 0, 0.66, -0.78, 0.18, 0, 0),
      // Lower engine/footboard side skirts
      bx(0.44, 0.13, 0.64, 0, 0.3, 0.06),
    ],
    bodyMat,
    0.012
  );

  // Contrast side stripes & rear grab rail + chrome exhaust muffler & forks!
  addMergedPart(
    g,
    [
      bx(0.44, 0.08, 0.56, 0, 0.62, -0.32, 0.08, 0, 0),
      bx(0.34, 0.1, 0.16, 0, 0.78, 0.48, -0.26, 0, 0),
    ],
    accentMat,
    0.006
  );
  addMergedPart(
    g,
    [
      // Front telescopic fork tubes
      cy(0.025, 0.025, 0.52, 8, -0.09, 0.48, 0.56, -0.22),
      cy(0.025, 0.025, 0.52, 8, 0.09, 0.48, 0.56, -0.22),
      // Angled chrome exhaust muffler on right side (+X)
      cy(0.055, 0.045, 0.56, 9, 0.24, 0.34, -0.52, Math.PI / 2 - 0.18),
      // Rear silver grab handle bar
      bx(0.38, 0.04, 0.2, 0, 0.84, -0.76),
      // Twin mirror stalks
      cy(0.012, 0.012, 0.18, 6, -0.26, 1.12, 0.36, 0, 0, 0.32),
      cy(0.012, 0.012, 0.18, 6, 0.26, 1.12, 0.36, 0, 0, -0.32),
    ],
    chromeMat,
    0.008
  );

  // Dark matte parts: footboard, contoured leather seat, handlebars, grips, mirrors, rear mudflap & license plates
  addMergedPart(
    g,
    [
      bx(0.38, 0.08, 0.52, 0, 0.34, 0.08),
      // Contoured stepped scooter saddle
      bx(0.34, 0.12, 0.68, 0, 0.8, -0.28, 0.04, 0, 0),
      // Handlebars + grips + dash pod
      bx(0.68, 0.05, 0.06, 0, 1.0, 0.36),
      bx(0.24, 0.09, 0.12, 0, 1.02, 0.38),
      // Mirror heads
      bx(0.11, 0.07, 0.03, -0.31, 1.2, 0.35),
      bx(0.11, 0.07, 0.03, 0.31, 1.2, 0.35),
      // Rear mudguard & Indonesian black license plates (front & back!)
      bx(0.16, 0.26, 0.05, 0, 0.44, -0.86, 0.38, 0, 0),
      bx(0.22, 0.08, 0.025, 0, 0.64, 0.56, -0.25, 0, 0),
      bx(0.22, 0.08, 0.025, 0, 0.48, -0.89, 0.36, 0, 0),
    ],
    darkMat,
    0.01
  );

  // Optional iconic Green Ojol Delivery Thermal Box strapped neatly on rear pillion!
  if (opts.isOjol) {
    addMergedPart(
      g,
      [bx(0.38, 0.36, 0.36, 0, 1.04, -0.62)],
      createToonMaterial({ color: 0x00a828 }),
      0.012
    );
    addMergedPart(g, [bx(0.4, 0.07, 0.38, 0, 1.12, -0.62)], accentMat, 0);
  }

  // Glowing Headlight & Red Taillight!
  addMergedPart(g, [bx(0.22, 0.11, 0.07, 0, 0.9, 0.5, -0.2, 0, 0)], opts.headlightMat, 0);
  addMergedPart(g, [bx(0.24, 0.09, 0.06, 0, 0.68, -0.92)], opts.taillightMat, 0);

  // Articulated Natural Rider sitting on saddle with bent knees, hands on grips & helmet!
  addMergedPart(
    g,
    [
      // Seated thighs + lower shins resting cleanly on footboard!
      bx(0.15, 0.15, 0.38, -0.13, 0.86, -0.02, 0.16, 0, 0),
      bx(0.15, 0.15, 0.38, 0.13, 0.86, -0.02, 0.16, 0, 0),
      bx(0.13, 0.38, 0.13, -0.14, 0.58, 0.14, -0.14, 0, 0),
      bx(0.13, 0.38, 0.13, 0.14, 0.58, 0.14, -0.14, 0, 0),
    ],
    pantsMat,
    0.01
  );
  addMergedPart(
    g,
    [
      // Rider leaning torso + upper/lower arms reaching right to handlebars!
      bx(0.42, 0.5, 0.25, 0, 1.18, -0.16, 0.2, 0, 0),
      bx(0.13, 0.13, 0.52, -0.24, 1.12, 0.14, 0.26, -0.16, 0),
      bx(0.13, 0.13, 0.52, 0.24, 1.12, 0.14, 0.26, 0.16, 0),
    ],
    jacketMat,
    0.012
  );
  // Rider neck + shoes + hands
  addMergedPart(
    g,
    [
      cy(0.065, 0.07, 0.1, 8, 0, 1.44, -0.09),
      sp(0.055, -0.28, 1.0, 0.36, 1, 1, 1, 7, 5),
      sp(0.055, 0.28, 1.0, 0.36, 1, 1, 1, 7, 5),
    ],
    skinMat,
    0.008
  );
  // Sculpted street helmet + dark visor
  addMergedPart(
    g,
    [
      sp(0.165, 0, 1.56, -0.07, 1.0, 0.96, 1.08, 12, 9),
      bx(0.24, 0.04, 0.09, 0, 1.62, 0.08, 0.18, 0, 0),
    ],
    helmetMat,
    0.011
  );
  addMergedPart(g, [bx(0.24, 0.1, 0.06, 0, 1.56, 0.09)], visorMat, 0);

  return { group: g, wheels: [wFront, wRear] };
}

export interface IndonesianCarOptions {
  bodyColor: number;
  style: 'mpv' | 'angkot' | 'sedan';
  headlightMat: THREE.Material;
  taillightMat: THREE.Material;
}

/**
 * Polished Indonesian Street Car (City MPV Avanza-style, Blue Angkot Minibus, or Retro Sedan)
 * with sculpted hood, sloped windshield, tinted windows, mirrors, grille, license plates & 4 spinning wheels!
 * Forward axis = +Z.
 */
export function createIndonesianCar(opts: IndonesianCarOptions): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const g = new THREE.Group();
  const bodyMat = createToonMaterial({ color: opts.bodyColor });
  const darkMat = createToonMaterial({ color: 0x1b1e26 });
  const trimMat = createToonMaterial({ color: 0xc8d1dc });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x1a2638 });
  const stripeMat = createToonMaterial({ color: 0xf4c438 });

  const wheelR = 0.29;
  const zFront = opts.style === 'angkot' ? 0.96 : 1.06;
  const zRear = opts.style === 'angkot' ? -0.96 : -1.04;
  const xTrack = 0.72;
  const wheels: THREE.Object3D[] = [];
  for (const wx of [-xTrack, xTrack]) {
    for (const wz of [zFront, zRear]) {
      const w = createSpinningWheel(wheelR, 0.18, darkMat, trimMat);
      w.position.set(wx, wheelR, wz);
      g.add(w);
      wheels.push(w);
    }
  }

  if (opts.style === 'angkot') {
    // Classic Indonesian Blue/Yellow Angkot Minibus (boxy van front, yellow stripe, roof rack!)
    addMergedPart(
      g,
      [
        bx(1.48, 0.72, 3.1, 0, 0.64, 0),
        bx(1.4, 0.72, 2.72, 0, 1.32, -0.06),
        bx(1.32, 0.1, 2.52, 0, 1.7, -0.08),
      ],
      bodyMat,
      0.016
    );
    // Iconic yellow Angkot belt stripe
    addMergedPart(g, [bx(1.52, 0.16, 3.12, 0, 0.86, 0)], stripeMat, 0);
    // Windshield & side passenger windows
    addMergedPart(
      g,
      [
        bx(1.24, 0.56, 0.08, 0, 1.32, 1.32, -0.14, 0, 0),
        bx(1.2, 0.5, 0.08, 0, 1.32, -1.44),
        bx(1.44, 0.48, 2.15, 0, 1.34, -0.08),
      ],
      glassMat,
      0
    );
    // Bumpers, grille, side mirrors, license plates
    addMergedPart(
      g,
      [
        bx(1.52, 0.2, 0.22, 0, 0.36, 1.56),
        bx(1.52, 0.2, 0.22, 0, 0.36, -1.56),
        bx(0.86, 0.22, 0.06, 0, 0.62, 1.56),
        bx(0.14, 0.18, 0.06, -0.82, 1.15, 1.18),
        bx(0.14, 0.18, 0.06, 0.82, 1.15, 1.18),
        bx(0.36, 0.11, 0.03, 0, 0.38, 1.68),
        bx(0.36, 0.11, 0.03, 0, 0.38, -1.68),
      ],
      darkMat,
      0.01
    );
    // Headlights & Taillights
    addMergedPart(
      g,
      [
        bx(0.24, 0.16, 0.08, -0.52, 0.64, 1.56),
        bx(0.24, 0.16, 0.08, 0.52, 0.64, 1.56),
      ],
      opts.headlightMat,
      0
    );
    addMergedPart(
      g,
      [
        bx(0.22, 0.24, 0.08, -0.56, 0.68, -1.56),
        bx(0.22, 0.24, 0.08, 0.56, 0.68, -1.56),
      ],
      opts.taillightMat,
      0
    );
  } else {
    // Sleek Indonesian MPV (Avanza-style) or Sedan!
    const isMpv = opts.style === 'mpv';
    const cabinLen = isMpv ? 2.15 : 1.62;
    const cabinZ = isMpv ? -0.34 : -0.18;
    const cabinH = isMpv ? 0.66 : 0.54;

    addMergedPart(
      g,
      [
        // Main sculpted lower body + wheel arch shoulders
        bx(1.54, 0.56, 3.45, 0, 0.58, 0),
        // Sloped aerodynamic front hood
        bx(1.48, 0.18, 1.05, 0, 0.88, 1.12, 0.14, 0, 0),
        // Cabin greenhouse + roof
        bx(1.38, cabinH, cabinLen, 0, 0.86 + cabinH * 0.48, cabinZ),
        bx(1.28, 0.08, cabinLen - 0.18, 0, 0.86 + cabinH + 0.02, cabinZ),
      ],
      bodyMat,
      0.016
    );

    // Angled windshield, rear window & dark tinted side windows
    const winY = 0.86 + cabinH * 0.5;
    addMergedPart(
      g,
      [
        bx(1.24, cabinH * 0.84, 0.08, 0, winY, cabinZ + cabinLen * 0.5 + 0.04, -0.42, 0, 0),
        bx(1.22, cabinH * 0.78, 0.08, 0, winY, cabinZ - cabinLen * 0.5 - 0.02, isMpv ? 0.16 : 0.4, 0, 0),
        bx(1.42, cabinH * 0.72, cabinLen - 0.28, 0, winY, cabinZ),
      ],
      glassMat,
      0
    );

    // Chrome front grille slats, roof rails & door handles
    addMergedPart(
      g,
      [
        bx(0.76, 0.05, 0.08, 0, 0.68, 1.72),
        bx(0.76, 0.05, 0.08, 0, 0.58, 1.72),
        bx(0.05, 0.06, cabinLen - 0.3, -0.58, 0.86 + cabinH + 0.08, cabinZ),
        bx(0.05, 0.06, cabinLen - 0.3, 0.58, 0.86 + cabinH + 0.08, cabinZ),
      ],
      trimMat,
      0.006
    );

    // Molded bumpers, grille recess, side mirrors & black Indonesian license plates!
    addMergedPart(
      g,
      [
        bx(1.58, 0.2, 0.24, 0, 0.36, 1.68),
        bx(1.58, 0.2, 0.24, 0, 0.36, -1.68),
        bx(0.82, 0.22, 0.06, 0, 0.62, 1.71),
        bx(0.18, 0.11, 0.09, -0.84, 0.96, 0.58),
        bx(0.18, 0.11, 0.09, 0.84, 0.96, 0.58),
        bx(0.38, 0.11, 0.03, 0, 0.38, 1.81),
        bx(0.38, 0.11, 0.03, 0, 0.38, -1.81),
      ],
      darkMat,
      0.01
    );

    // Glowing dual headlights + fog lamps + red wrap-around taillights!
    addMergedPart(
      g,
      [
        bx(0.28, 0.14, 0.08, -0.54, 0.68, 1.72),
        bx(0.28, 0.14, 0.08, 0.54, 0.68, 1.72),
        bx(0.14, 0.08, 0.06, -0.56, 0.42, 1.76),
        bx(0.14, 0.08, 0.06, 0.56, 0.42, 1.76),
      ],
      opts.headlightMat,
      0
    );
    addMergedPart(
      g,
      [
        bx(0.32, 0.15, 0.08, -0.54, 0.72, -1.72),
        bx(0.32, 0.15, 0.08, 0.54, 0.72, -1.72),
      ],
      opts.taillightMat,
      0
    );
  }

  return { group: g, wheels };
}

/**
 * Polished Iconic Indonesian Orange-Gold 3-Wheeler Bajaj (for Pasar Malam Festival!)
 * with curved nose cowl, framed windshield, canvas roof, visible driver & 3 spinning wheels!
 */
export function createIndonesianBajaj(
  headlightMat: THREE.Material,
  taillightMat: THREE.Material
): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const g = new THREE.Group();
  const orangeMat = createToonMaterial({ color: 0xef5a24 });
  const canvasMat = createToonMaterial({ color: 0x1e222b });
  const goldMat = createToonMaterial({ color: 0xf4c438 });
  const chromeMat = createToonMaterial({ color: 0xd0d8e2 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x8cb8d8, transparent: true, opacity: 0.48 });
  const driverMat = createToonMaterial({ color: 0x264b78 });
  const skinMat = createToonMaterial({ color: 0xc89570 });

  const wheelR = 0.24;
  const wFront = createSpinningWheel(wheelR, 0.13, canvasMat, chromeMat);
  wFront.position.set(0, wheelR, 0.96);
  const wRL = createSpinningWheel(wheelR, 0.15, canvasMat, chromeMat);
  wRL.position.set(-0.54, wheelR, -0.58);
  const wRR = createSpinningWheel(wheelR, 0.15, canvasMat, chromeMat);
  wRR.position.set(0.54, wheelR, -0.58);
  g.add(wFront, wRL, wRR);

  // Curved Bajaj lower chassis, rounded front nose cowl, front mudguard & rear side walls
  addMergedPart(
    g,
    [
      bx(1.1, 0.62, 1.48, 0, 0.58, -0.14),
      // Tapered rounded Bajaj front nose shield!
      bx(0.86, 0.64, 0.58, 0, 0.62, 0.78, -0.14, 0, 0),
      sp(0.42, 0, 0.56, 0.92, 1.0, 0.72, 0.65, 10, 8),
      // Curved front wheel fender
      bx(0.26, 0.1, 0.44, 0, 0.48, 0.96, 0.2, 0, 0),
      // Windshield surround frame
      bx(0.92, 0.1, 0.12, 0, 1.46, 0.64),
      bx(0.09, 0.62, 0.1, -0.43, 1.18, 0.68, -0.12, 0, 0),
      bx(0.09, 0.62, 0.1, 0.43, 1.18, 0.68, -0.12, 0, 0),
    ],
    orangeMat,
    0.014
  );

  // Curved black soft-top canvas roof + side frame pillars + passenger seat + handlebars + mirrors!
  addMergedPart(
    g,
    [
      bx(1.06, 0.14, 1.62, 0, 1.56, -0.06),
      cy(0.53, 0.53, 1.62, 10, 0, 1.6, -0.06, Math.PI / 2, 0, 0),
      bx(0.07, 0.66, 0.07, -0.48, 1.2, -0.78),
      bx(0.07, 0.66, 0.07, 0.48, 1.2, -0.78),
      bx(0.96, 0.34, 0.42, 0, 0.88, -0.62), // rear passenger bench
      bx(0.56, 0.05, 0.06, 0, 0.96, 0.62), // driver handlebars
      bx(1.12, 0.12, 0.14, 0, 0.32, -0.92), // rear bumper
    ],
    canvasMat,
    0.012
  );

  // Iconic gold/yellow Bajaj stripe + roof trim
  addMergedPart(
    g,
    [
      bx(1.14, 0.1, 1.52, 0, 0.72, -0.14),
      bx(1.1, 0.08, 1.66, 0, 1.52, -0.06),
    ],
    goldMat,
    0
  );

  // Chrome round headlight bezel + side mirrors
  addMergedPart(
    g,
    [
      cy(0.14, 0.14, 0.12, 10, 0, 0.68, 1.12, Math.PI / 2),
      bx(0.12, 0.1, 0.04, -0.56, 1.26, 0.68),
      bx(0.12, 0.1, 0.04, 0.56, 1.26, 0.68),
    ],
    chromeMat,
    0.008
  );

  // Windshield glass
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.04), glassMat);
  ws.position.set(0, 1.18, 0.68);
  ws.rotation.x = -0.12;
  g.add(ws);

  // Visible Bajaj driver inside cabin!
  addMergedPart(g, [bx(0.36, 0.42, 0.24, 0, 1.02, 0.28)], driverMat, 0.008);
  addMergedPart(g, [sp(0.12, 0, 1.34, 0.28, 1, 1.05, 1, 8, 6)], skinMat, 0.008);

  // Glowing round center headlight + twin red rear taillights!
  addMergedPart(g, [sp(0.11, 0, 0.68, 1.17, 1, 1, 0.5, 8, 6)], headlightMat, 0);
  addMergedPart(
    g,
    [
      bx(0.16, 0.12, 0.06, -0.4, 0.62, -0.9),
      bx(0.16, 0.12, 0.06, 0.4, 0.62, -0.9),
    ],
    taillightMat,
    0
  );

  return { group: g, wheels: [wFront, wRL, wRR] };
}

/**
 * Polished Illuminated Pasar Malam Odong-Odong Mini-Train Cart with locomotive nose,
 * colorful kiddie seats, glowing neon roof strip & 4 spinning wheels!
 */
export function createOdongOdong(
  headlightMat: THREE.Material,
  taillightMat: THREE.Material,
  neonMat: THREE.Material
): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const g = new THREE.Group();
  const blueMat = createToonMaterial({ color: 0x2299e8 });
  const goldMat = createToonMaterial({ color: 0xf5c438 });
  const redMat = createToonMaterial({ color: 0xe63935 });
  const darkMat = createToonMaterial({ color: 0x1d212b });
  const chromeMat = createToonMaterial({ color: 0xd4dce6 });

  const wheelR = 0.22;
  const wheels: THREE.Object3D[] = [];
  for (const wx of [-0.5, 0.5]) {
    for (const wz of [0.85, -0.82]) {
      const w = createSpinningWheel(wheelR, 0.13, darkMat, chromeMat);
      w.position.set(wx, wheelR, wz);
      g.add(w);
      wheels.push(w);
    }
  }

  // Cheerful locomotive nose + low carriage body + roof canopy
  addMergedPart(
    g,
    [
      bx(1.02, 0.46, 2.25, 0, 0.48, -0.04),
      // Rounded locomotive boiler nose at front (+Z)!
      cy(0.32, 0.32, 0.68, 10, 0, 0.72, 0.92, Math.PI / 2),
      bx(1.08, 0.14, 2.38, 0, 1.64, -0.08),
    ],
    blueMat,
    0.014
  );

  // Festive yellow trim, chimney, roof posts & cheerful kiddie seats!
  addMergedPart(
    g,
    [
      cy(0.11, 0.08, 0.34, 8, 0, 1.12, 1.06),
      bx(0.07, 0.96, 0.07, -0.46, 1.16, 0.62),
      bx(0.07, 0.96, 0.07, 0.46, 1.16, 0.62),
      bx(0.07, 0.96, 0.07, -0.46, 1.16, -1.08),
      bx(0.07, 0.96, 0.07, 0.46, 1.16, -1.08),
      // Side safety rails
      bx(0.06, 0.06, 1.65, -0.46, 0.88, -0.22),
      bx(0.06, 0.06, 1.65, 0.46, 0.88, -0.22),
      bx(1.06, 0.1, 2.3, 0, 0.68, -0.04),
    ],
    goldMat,
    0.01
  );

  // Cute red mini kiddie seats inside carriage + front cowcatcher bumper
  addMergedPart(
    g,
    [
      bx(0.68, 0.34, 0.32, 0, 0.86, 0.15),
      bx(0.68, 0.34, 0.32, 0, 0.86, -0.35),
      bx(0.68, 0.34, 0.32, 0, 0.86, -0.82),
      bx(0.96, 0.14, 0.18, 0, 0.32, 1.28),
    ],
    redMat,
    0.01
  );

  // Glowing cyan neon roof light bar + headlights + taillights
  addMergedPart(g, [bx(1.12, 0.08, 2.42, 0, 1.72, -0.08)], neonMat, 0);
  addMergedPart(
    g,
    [
      sp(0.11, -0.3, 0.66, 1.24, 1, 1, 0.5, 8, 6),
      sp(0.11, 0.3, 0.66, 1.24, 1, 1, 0.5, 8, 6),
    ],
    headlightMat,
    0
  );
  addMergedPart(
    g,
    [
      bx(0.16, 0.1, 0.06, -0.36, 0.52, -1.18),
      bx(0.16, 0.1, 0.06, 0.36, 0.52, -1.18),
    ],
    taillightMat,
    0
  );

  return { group: g, wheels };
}
