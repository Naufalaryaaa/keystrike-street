import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TimeOfDay } from '../data/stages';
import { getAuthenticSignTexture, type AuthenticSignId } from './AuthenticSignage';
import { attachInkOutline, createToonMaterial } from './toon';
import {
  createIndonesianBajaj,
  createMotorMatic,
  createOdongOdong,
  type AnimatedVehicleHandle,
} from './StreetVehicles';

function prepGeo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.attributes.normal) out.computeVertexNormals();
  if (out.attributes.uv) out.deleteAttribute('uv');
  return out;
}

function boxAt(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  ry = 0,
  rx = 0,
  rz = 0
): THREE.BufferGeometry {
  const g = prepGeo(new THREE.BoxGeometry(w, h, d));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function cylAt(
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
  const g = prepGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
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
  const g = prepGeo(new THREE.SphereGeometry(r, wSeg, hSeg));
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function createPlazaTileTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#6f655c';
  ctx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let gy = 0; gy < size; gy += cell) {
    for (let gx = 0; gx < size; gx += cell) {
      const alt = ((gx / cell) + (gy / cell)) % 2 === 0;
      ctx.fillStyle = alt ? '#7c7065' : '#655c54';
      ctx.fillRect(gx + 1, gy + 1, cell - 2, cell - 2);
      ctx.fillStyle = alt ? 'rgba(255,244,220,0.06)' : 'rgba(12,14,18,0.08)';
      ctx.fillRect(gx + 3, gy + 3, cell - 6, 4);
    }
  }
  ctx.strokeStyle = 'rgba(18, 19, 24, 0.42)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += cell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 7);
  tex.anisotropy = 4;
  return tex;
}

interface FloatingBalloon {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

interface SteamPuff {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  age: number;
  life: number;
  driftX: number;
}

interface ConfettiMote {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  y: number;
  speed: number;
  phase: number;
}

/**
 * Brand-new ultra-lively Indonesian "Pasar Malam Festival" 3D Arena!
 * Features:
 * - Rotating Giant Bianglala (Ferris Wheel) with 12 colorful swinging gondolas & glowing rim bulbs
 * - 10 vibrant street-food & carnival stalls (Sate Madura, Bakso Urat, Martabak, Es Campur, Lempar Gelang, etc.)
 * - Twin festive Gapura Festival Archways + painted Alun-Alun fighting ring floor
 * - Swaying overhead red-gold paper Lampion lanterns & bunting pennants
 * - Wacky dancing Inflatable Tube-Man (Balon Joget) + bobbing balloon bunches
 * - Rising culinary steam puffs + animated passing Bajaj & Bakso Cart + drifting festival confetti
 */
export class PasarMalamEnv {
  public readonly group = new THREE.Group();

  private readonly floorMat: THREE.MeshToonMaterial;
  private readonly lampionRedMat: THREE.MeshBasicMaterial;
  private readonly lampionGoldMat: THREE.MeshBasicMaterial;
  private readonly wheelBulbMat: THREE.MeshBasicMaterial;
  private readonly neonCyanMat: THREE.MeshBasicMaterial;
  private readonly neonPinkMat: THREE.MeshBasicMaterial;
  private readonly taillightMat: THREE.MeshBasicMaterial;
  private readonly stallSignMats: THREE.MeshBasicMaterial[] = [];
  private readonly nightGlowMeshes: THREE.Object3D[] = [];

  private ferrisWheel!: THREE.Group;
  private readonly gondolas: THREE.Group[] = [];
  private readonly swayLines: { group: THREE.Group; phase: number }[] = [];
  private readonly balloons: FloatingBalloon[] = [];
  private readonly steamPuffs: SteamPuff[] = [];
  private readonly vehicles: AnimatedVehicleHandle[] = [];
  private readonly confetti: ConfettiMote[] = [];
  private tubeManParts: { torso: THREE.Group; armL: THREE.Mesh; armR: THREE.Mesh }[] = [];

  private elapsed = 0;

  constructor() {
    this.floorMat = createToonMaterial({
      map: createPlazaTileTexture(),
      color: 0xffffff,
    });
    this.lampionRedMat = new THREE.MeshBasicMaterial({ color: 0xff4238 });
    this.lampionGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd24c });
    this.wheelBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe88c });
    this.neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x3ef2ff });
    this.neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff4da6 });
    this.taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });

    this.buildPlazaFloorAndRing();
    this.buildFestivalStalls();
    this.buildFerrisWheel();
    this.buildGapuraArches();
    this.buildOverheadLampionAndFlags();
    this.buildBalloonsAndTubeMan();
    this.buildSteamPuffs();
    this.buildPassingVehicles();
    this.buildConfettiMotes();

    this.setTimeOfDay('dusk');
  }

  private buildPlazaFloorAndRing(): void {
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(66, 28), this.floorMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.002, 2.0);
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Painted Alun-Alun Festival Battle Circle right beneath the fighters!
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.55, 40),
      new THREE.MeshBasicMaterial({ color: 0xf6c43c, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.set(0, 0.012, 0);
    this.group.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.18, 2.32, 40),
      new THREE.MeshBasicMaterial({ color: 0xd92c2c, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.set(0, 0.011, 0);
    this.group.add(innerRing);

    // Subtle festive ground light pools (glow at dusk & night)
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xffae42,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const [px, pz, r] of [
      [-6.5, -2.5, 3.4],
      [0, -1.8, 3.8],
      [6.5, -2.5, 3.4],
      [-5.5, 6.2, 3.2],
      [5.5, 6.2, 3.2],
    ]) {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 16), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(px, 0.014, pz);
      this.nightGlowMeshes.push(pool);
      this.group.add(pool);
    }

    // Elevated colorful carnival sidewalk border curbs (Red-Yellow-Cream festival blocks)
    const redCurbs: THREE.BufferGeometry[] = [];
    const goldCurbs: THREE.BufferGeometry[] = [];
    const creamCurbs: THREE.BufferGeometry[] = [];
    for (let i = -24; i <= 24; i++) {
      const gBack = boxAt(0.95, 0.22, 0.28, i * 1.0, 0.11, -2.42);
      const gFront = boxAt(0.95, 0.22, 0.28, i * 1.0, 0.11, 6.62);
      const m = Math.abs(i) % 3;
      if (m === 0) redCurbs.push(gBack, gFront);
      else if (m === 1) goldCurbs.push(gBack, gFront);
      else creamCurbs.push(gBack, gFront);
    }
    const emitCurb = (geos: THREE.BufferGeometry[], hex: number) => {
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, createToonMaterial({ color: hex }));
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    emitCurb(redCurbs, 0xd42c2a);
    emitCurb(goldCurbs, 0xf2ba36);
    emitCurb(creamCurbs, 0xf2eadc);

    // Sidewalk slabs behind curbs extending seamlessly into East & West carnival grounds
    const swGeo = mergeGeometries(
      [
        boxAt(66, 0.2, 6.4, 0, 0.1, -5.6),
        boxAt(66, 0.2, 6.6, 0, 0.1, 9.9),
      ],
      false
    )!;
    const swMesh = new THREE.Mesh(swGeo, createToonMaterial({ color: 0x877b70 }));
    swMesh.receiveShadow = true;
    this.group.add(swMesh);
  }

  /**
   * 9 Bespoke Authentic Indonesian Pasar Malam Booths (ZERO generic template boxes!):
   * - Sate Madura Boat-Prow Cart, Bakso Urat Blue Tenda Push-Cart, Martabak Teflon Counter,
   *   Es Campur Tropical Aquarium Bar, Lempar Gelang Ring-Toss Carnival,
   *   Takoyaki Yatai with Noren, Kerak Telor Betawi Pikulan & Ondel-Ondel,
   *   Boneka Capit 3-Unit 3D Claw Machine Arcade, Kopi Keliling Street Barista Trike!
   */
  private buildFestivalStalls(): void {
    const woodGeos: THREE.BufferGeometry[] = [];
    const darkMetalGeos: THREE.BufferGeometry[] = [];
    const silverMetalGeos: THREE.BufferGeometry[] = [];
    const redGeos: THREE.BufferGeometry[] = [];
    const goldGeos: THREE.BufferGeometry[] = [];
    const blueGeos: THREE.BufferGeometry[] = [];
    const greenGeos: THREE.BufferGeometry[] = [];
    const pinkGeos: THREE.BufferGeometry[] = [];
    const creamGeos: THREE.BufferGeometry[] = [];
    const glassGeos: THREE.BufferGeometry[] = [];
    const lanternRedGeos: THREE.BufferGeometry[] = [];
    const warmBulbGeos: THREE.BufferGeometry[] = [];
    const neonPinkGeos: THREE.BufferGeometry[] = [];
    const neonCyanGeos: THREE.BufferGeometry[] = [];

    const y = 0.2;

    const addFramePoles = (x: number, z: number, h = 3.05, hw = 1.78, hd = 1.05) => {
      for (const sx of [-hw, hw]) {
        for (const sz of [-hd, hd]) {
          darkMetalGeos.push(cylAt(0.048, 0.048, h, 6, x + sx, y + h * 0.5, z + sz));
        }
      }
    };

    const addStool = (bucket: THREE.BufferGeometry[], x: number, z: number) => {
      bucket.push(boxAt(0.36, 0.06, 0.36, x, y + 0.44, z));
      darkMetalGeos.push(boxAt(0.04, 0.44, 0.04, x - 0.12, y + 0.22, z - 0.12));
      darkMetalGeos.push(boxAt(0.04, 0.44, 0.04, x + 0.12, y + 0.22, z + 0.12));
    };

    const addSign = (
      x: number,
      yPos: number,
      z: number,
      ry: number,
      w: number,
      h: number,
      signId: AuthenticSignId
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        map: getAuthenticSignTexture(signId),
      });
      this.stallSignMats.push(mat);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), mat);
      sign.position.set(x, yPos, z);
      sign.rotation.y = ry;
      attachInkOutline(sign, 0.014, 0x0d0e12);
      this.group.add(sign);
    };

    // =========================================================================
    // NORTH ROW (z = -4.95, facing +Z toward fighters)
    // =========================================================================

    // 1. SATE MADURA (x = -10.4) — Iconic Curved Boat-Prow (Perahu) Sate Madura Cart + Charcoal Grill!
    {
      const x = -10.4;
      const z = -4.95;
      addFramePoles(x, z, 3.05);
      // Iconic boat-hull wooden cart body with curved bow prows on left & right!
      woodGeos.push(boxAt(2.4, 0.92, 0.84, x, y + 0.62, z + 0.42));
      redGeos.push(boxAt(2.46, 0.26, 0.88, x, y + 0.34, z + 0.42));
      goldGeos.push(boxAt(2.48, 0.12, 0.9, x, y + 0.68, z + 0.42));
      // Raised boat-prow wooden bows curving upward on both ends!
      redGeos.push(boxAt(0.55, 0.34, 0.72, x - 1.38, y + 0.88, z + 0.42, 0, 0, -0.45));
      redGeos.push(boxAt(0.55, 0.34, 0.72, x + 1.38, y + 0.88, z + 0.42, 0, 0, 0.45));
      goldGeos.push(boxAt(0.24, 0.48, 0.18, x - 1.62, y + 1.18, z + 0.42, 0, 0, -0.22));
      goldGeos.push(boxAt(0.24, 0.48, 0.18, x + 1.62, y + 1.18, z + 0.42, 0, 0, 0.22));
      // Long charcoal sate grill (panggangan) + glowing red embers on right!
      darkMetalGeos.push(boxAt(1.15, 0.24, 0.36, x + 0.52, y + 1.2, z + 0.42));
      lanternRedGeos.push(boxAt(1.04, 0.08, 0.26, x + 0.52, y + 1.33, z + 0.42)); // glowing embers!
      // Glass skewer cabinet on left
      glassGeos.push(boxAt(0.95, 0.68, 0.52, x - 0.58, y + 1.44, z + 0.42));
      woodGeos.push(boxAt(1.0, 0.07, 0.56, x - 0.58, y + 1.8, z + 0.42));
      // Cart wheels
      darkMetalGeos.push(cylAt(0.26, 0.26, 0.1, 10, x - 0.85, y + 0.26, z + 0.86, Math.PI / 2));
      darkMetalGeos.push(cylAt(0.26, 0.26, 0.1, 10, x + 0.85, y + 0.26, z + 0.86, Math.PI / 2));
      // Traditional red-yellow pitched tarpaulin tent + long wooden eating bench in front
      redGeos.push(boxAt(3.9, 0.14, 2.5, x, y + 3.12, z, 0, 0.16, 0));
      goldGeos.push(boxAt(3.92, 0.34, 0.08, x, y + 2.78, z + 1.2));
      woodGeos.push(boxAt(2.5, 0.09, 0.42, x, y + 0.45, z + 1.52)); // long bench
      woodGeos.push(boxAt(0.1, 0.45, 0.36, x - 1.05, y + 0.22, z + 1.52));
      woodGeos.push(boxAt(0.1, 0.45, 0.36, x + 1.05, y + 0.22, z + 1.52));
      warmBulbGeos.push(sphereAt(0.11, x - 0.9, y + 2.52, z + 1.05));
      warmBulbGeos.push(sphereAt(0.11, x + 0.9, y + 2.52, z + 1.05));
      addSign(x, 3.7, -3.72, 0, 3.65, 0.86, 'sate_madura');
    }

    // 2. BAKSO URAT BOSS (x = -5.2) — Classic Indonesian Blue-Tenda Push-Cart Bakso + Steaming Dandang!
    {
      const x = -5.2;
      const z = -4.95;
      addFramePoles(x, z, 3.05);
      // Blue tarpaulin tenda canopy (tenda biru khas bakso!)
      blueGeos.push(boxAt(3.96, 0.14, 2.56, x, y + 3.12, z, 0, 0.16, 0));
      blueGeos.push(boxAt(3.96, 2.45, 0.12, x, y + 1.45, z - 1.05)); // blue back tarp wall
      creamGeos.push(boxAt(3.96, 0.3, 0.08, x, y + 2.76, z + 1.22));
      // Authentic wheeled wooden & glass Gerobak Bakso parked inside tent!
      woodGeos.push(boxAt(2.15, 0.92, 0.86, x - 0.25, y + 0.68, z + 0.46));
      blueGeos.push(boxAt(2.18, 0.34, 0.89, x - 0.25, y + 0.4, z + 0.46));
      glassGeos.push(boxAt(1.02, 0.82, 0.64, x - 0.72, y + 1.56, z + 0.46)); // tall noodle glass cabinet
      goldGeos.push(boxAt(0.28, 0.36, 0.28, x - 0.9, y + 1.44, z + 0.46)); // yellow mie packs inside
      creamGeos.push(cylAt(0.12, 0.1, 0.24, 8, x - 0.48, y + 1.32, z + 0.46)); // stacked bowls
      woodGeos.push(boxAt(1.08, 0.08, 0.68, x - 0.72, y + 2.0, z + 0.46));
      // Big stainless steel steaming soup cauldron (dandang bakso) on right of cart
      silverMetalGeos.push(cylAt(0.32, 0.28, 0.48, 12, x + 0.42, y + 1.38, z + 0.46));
      redGeos.push(cylAt(0.045, 0.045, 0.22, 6, x + 0.02, y + 1.24, z + 0.65)); // sambal bottle
      darkMetalGeos.push(cylAt(0.28, 0.28, 0.1, 10, x - 1.02, y + 0.28, z + 0.9, Math.PI / 2));
      darkMetalGeos.push(cylAt(0.28, 0.28, 0.1, 10, x + 0.52, y + 0.28, z + 0.9, Math.PI / 2));
      // Plastic dining table + stools beside cart
      redGeos.push(boxAt(1.1, 0.06, 0.68, x + 1.15, y + 0.72, z + 1.2));
      darkMetalGeos.push(boxAt(0.05, 0.72, 0.05, x + 0.68, y + 0.36, z + 1.2));
      darkMetalGeos.push(boxAt(0.05, 0.72, 0.05, x + 1.62, y + 0.36, z + 1.2));
      addStool(blueGeos, x + 0.82, z + 1.72);
      addStool(blueGeos, x + 1.48, z + 1.72);
      warmBulbGeos.push(sphereAt(0.12, x, y + 2.6, z + 0.92));
      addSign(x, 3.7, -3.72, 0, 3.65, 0.86, 'bakso_urat');
    }

    // 3. MARTABAK SULTAN (x = 0.0, CENTER HERO!) — Bright Stainless Teflon Booth + Twin Loyang Griddles!
    {
      const x = 0.0;
      const z = -4.95;
      addFramePoles(x, z, 3.12);
      // Sleek illuminated stainless-and-yellow Martabak counter booth
      goldGeos.push(boxAt(3.48, 1.02, 0.92, x, y + 0.51, z + 0.52));
      blueGeos.push(boxAt(3.52, 0.24, 0.96, x, y + 0.22, z + 0.52));
      silverMetalGeos.push(boxAt(3.56, 0.08, 0.98, x, y + 1.06, z + 0.52));
      // Twin heavy round dark cast-iron Martabak griddles (loyang!)
      darkMetalGeos.push(cylAt(0.32, 0.3, 0.16, 14, x - 0.92, y + 1.18, z + 0.54));
      darkMetalGeos.push(cylAt(0.32, 0.3, 0.16, 14, x - 0.18, y + 1.18, z + 0.54));
      goldGeos.push(cylAt(0.28, 0.28, 0.04, 12, x - 0.92, y + 1.27, z + 0.54)); // golden batter!
      // Tall illuminated glass topping showcase with colorful topping jars (meses, keju, matcha, stroberi)
      glassGeos.push(boxAt(1.38, 0.86, 0.52, x + 0.88, y + 1.52, z + 0.54));
      silverMetalGeos.push(boxAt(1.44, 0.07, 0.58, x + 0.88, y + 1.98, z + 0.54));
      redGeos.push(cylAt(0.08, 0.08, 0.28, 8, x + 0.48, y + 1.24, z + 0.56));
      goldGeos.push(cylAt(0.08, 0.08, 0.28, 8, x + 0.76, y + 1.24, z + 0.56));
      greenGeos.push(cylAt(0.08, 0.08, 0.28, 8, x + 1.04, y + 1.24, z + 0.56));
      pinkGeos.push(cylAt(0.08, 0.08, 0.28, 8, x + 1.32, y + 1.24, z + 0.56));
      // Clean blue & cream striped canopy + bright overhead cyan LED bar!
      for (let i = 0; i < 6; i++) {
        (i % 2 === 0 ? blueGeos : creamGeos).push(
          boxAt(0.64, 0.14, 2.52, x - 1.6 + i * 0.64, y + 3.16, z, 0, 0.16, 0)
        );
      }
      neonCyanGeos.push(boxAt(3.3, 0.07, 0.08, x, y + 2.86, z + 1.18));
      addStool(redGeos, x - 0.85, z + 1.52);
      addStool(redGeos, x + 0.85, z + 1.52);
      addSign(x, 3.74, -3.72, 0, 3.8, 0.88, 'martabak');
    }

    // 4. ES CAMPUR SEGAR (x = 5.2) — Tropical Fruit Display + 3 Glowing Acrylic Es Buah Aquariums!
    {
      const x = 5.2;
      const z = -4.95;
      addFramePoles(x, z, 3.05);
      // Vibrant tropical green-and-pink counter
      greenGeos.push(boxAt(3.45, 0.98, 0.86, x, y + 0.49, z + 0.52));
      pinkGeos.push(boxAt(3.5, 0.22, 0.9, x, y + 0.88, z + 0.52));
      creamGeos.push(boxAt(3.56, 0.08, 0.96, x, y + 1.02, z + 0.52));
      // 3 Glowing Clear Acrylic Ice-Fruit Aquariums (Akuarium Es Buah!) filled with pink, green & mango!
      const aqColors = [pinkGeos, greenGeos, goldGeos];
      for (let ai = 0; ai < 3; ai++) {
        const ax = x - 0.95 + ai * 0.95;
        glassGeos.push(boxAt(0.68, 0.66, 0.52, ax, y + 1.38, z + 0.52));
        aqColors[ai].push(boxAt(0.58, 0.42, 0.42, ax, y + 1.28, z + 0.52));
        silverMetalGeos.push(boxAt(0.72, 0.06, 0.56, ax, y + 1.74, z + 0.52));
      }
      // Hanging tropical fruit net & watermelons on side shelf
      greenGeos.push(sphereAt(0.18, x - 1.52, y + 1.24, z + 0.58, 1.1, 0.95, 1.0));
      greenGeos.push(sphereAt(0.16, x + 1.52, y + 1.22, z + 0.58, 1.1, 0.95, 1.0));
      // Scalloped pink-cream carnival canopy
      for (let i = 0; i < 6; i++) {
        (i % 2 === 0 ? pinkGeos : creamGeos).push(
          boxAt(0.64, 0.14, 2.52, x - 1.6 + i * 0.64, y + 3.12, z, 0, 0.16, 0)
        );
      }
      neonPinkGeos.push(boxAt(3.2, 0.07, 0.08, x, y + 2.82, z + 1.18));
      addStool(pinkGeos, x - 0.85, z + 1.48);
      addStool(greenGeos, x + 0.85, z + 1.48);
      addSign(x, 3.7, -3.72, 0, 3.65, 0.86, 'es_campur');
    }

    // 5. LEMPAR GELANG (x = 10.4) — Authentic Carnival Ring-Toss Game Booth with Prize Wall & Bottles!
    {
      const x = 10.4;
      const z = -4.95;
      addFramePoles(x, z, 3.12);
      // Red-and-gold stepped carnival counter
      redGeos.push(boxAt(3.52, 0.96, 1.1, x, y + 0.48, z + 0.48));
      goldGeos.push(boxAt(3.58, 0.14, 1.16, x, y + 0.98, z + 0.48));
      // Stepped red-felt prize bottle pyramid in center!
      redGeos.push(boxAt(2.4, 0.24, 0.62, x, y + 1.18, z + 0.36));
      for (let bi = -3; bi <= 3; bi++) {
        const bBucket = bi % 2 === 0 ? greenGeos : blueGeos;
        bBucket.push(cylAt(0.055, 0.065, 0.34, 8, x + bi * 0.3, y + 1.47, z + 0.36));
        creamGeos.push(cylAt(0.028, 0.04, 0.12, 6, x + bi * 0.3, y + 1.68, z + 0.36));
      }
      // Colorful ring-toss rings stacked on front lip
      for (let ri = 0; ri < 4; ri++) {
        (ri % 2 === 0 ? goldGeos : pinkGeos).push(cylAt(0.11, 0.11, 0.035, 10, x - 1.35 + ri * 0.26, y + 1.07, z + 0.92));
      }
      // Back prize pegboard hung with cute 3D plush teddy bears & snack packs!
      woodGeos.push(boxAt(3.55, 2.75, 0.14, x, y + 1.38, z - 1.02));
      for (const px of [-1.1, -0.35, 0.4, 1.15]) {
        const pCol = px < -0.5 ? pinkGeos : px < 0 ? goldGeos : px < 0.8 ? blueGeos : creamGeos;
        pCol.push(sphereAt(0.22, x + px, y + 2.05, z - 0.82)); // plush body
        pCol.push(sphereAt(0.16, x + px, y + 2.36, z - 0.82)); // plush head
        pCol.push(sphereAt(0.06, x + px - 0.12, y + 2.48, z - 0.82)); // ear L
        pCol.push(sphereAt(0.06, x + px + 0.12, y + 2.48, z - 0.82)); // ear R
      }
      // Carnival gold-red roof + glowing marquee bulbs along front!
      for (let i = 0; i < 6; i++) {
        (i % 2 === 0 ? goldGeos : redGeos).push(
          boxAt(0.64, 0.14, 2.52, x - 1.6 + i * 0.64, y + 3.16, z, 0, 0.16, 0)
        );
      }
      for (let lx = -1.5; lx <= 1.51; lx += 0.5) {
        warmBulbGeos.push(sphereAt(0.09, x + lx, y + 2.86, z + 1.22));
      }
      addSign(x, 3.74, -3.72, 0, 3.7, 0.88, 'lempar_gelang');
    }

    // =========================================================================
    // SOUTH ROW (z = +9.2, facing -Z toward fighters — visible behind player!)
    // =========================================================================

    // 6. TAKOYAKI & CILOK (x = -8.6) — Japanese-Indo Street Yatai Cart + Red Noren Curtains & Bamboo Steamers!
    {
      const x = -8.6;
      const z = 9.2;
      addFramePoles(x, z, 3.05);
      // Warm timber yatai counter
      woodGeos.push(boxAt(3.38, 1.0, 0.86, x, y + 0.5, z - 0.52));
      creamGeos.push(boxAt(3.46, 0.08, 0.94, x, y + 1.04, z - 0.52));
      // Dark cast-iron takoyaki griddle + stacked round bamboo steamers!
      darkMetalGeos.push(boxAt(0.95, 0.16, 0.56, x - 0.72, y + 1.16, z - 0.52));
      woodGeos.push(cylAt(0.24, 0.24, 0.18, 12, x + 0.72, y + 1.18, z - 0.52));
      woodGeos.push(cylAt(0.24, 0.24, 0.18, 12, x + 0.72, y + 1.38, z - 0.52));
      woodGeos.push(cylAt(0.24, 0.24, 0.18, 12, x + 0.72, y + 1.58, z - 0.52));
      // Hanging Crimson Noren curtain flaps across upper front!
      for (let ni = -2; ni <= 2; ni++) {
        redGeos.push(boxAt(0.56, 0.62, 0.05, x + ni * 0.66, y + 2.52, z - 1.16));
      }
      // Dark angled tiled yatai roof + glowing red chochin paper lanterns
      darkMetalGeos.push(boxAt(3.96, 0.16, 2.5, x, y + 3.12, z, 0, -0.18, 0));
      lanternRedGeos.push(sphereAt(0.18, x - 1.48, y + 2.32, z - 1.18, 0.95, 1.35, 0.95));
      lanternRedGeos.push(sphereAt(0.18, x + 1.48, y + 2.32, z - 1.18, 0.95, 1.35, 0.95));
      addStool(woodGeos, x - 0.85, z - 1.48);
      addStool(woodGeos, x + 0.85, z - 1.48);
      addSign(x, 3.7, 7.98, Math.PI, 3.65, 0.86, 'takoyaki');
    }

    // 7. KERAK TELOR BETAWI (x = -3.4) — Traditional Pikulan Baskets + Anglo Wok + Mini Ondel-Ondel & Gigi Balang!
    {
      const x = -3.4;
      const z = 9.2;
      addFramePoles(x, z, 3.05);
      // Traditional Betawi green-yellow roof + iconic jagged Gigi Balang ornamental trim!
      greenGeos.push(boxAt(3.96, 0.14, 2.52, x, y + 3.12, z, 0, -0.16, 0));
      goldGeos.push(boxAt(3.96, 0.24, 0.08, x, y + 2.86, z - 1.22));
      for (let ti = -5; ti <= 5; ti++) {
        goldGeos.push(boxAt(0.18, 0.22, 0.08, x + ti * 0.34, y + 2.66, z - 1.22, 0, 0, Math.PI / 4));
      }
      // Traditional woven bamboo Pikulan twin baskets + carrying pole + clay anglo stove & wok!
      woodGeos.push(cylAt(0.38, 0.32, 0.64, 10, x - 0.72, y + 0.32, z - 0.56));
      woodGeos.push(cylAt(0.38, 0.32, 0.64, 10, x + 0.72, y + 0.32, z - 0.56));
      goldGeos.push(boxAt(1.95, 0.08, 0.1, x, y + 0.96, z - 0.56)); // bamboo pikulan pole
      // Clay charcoal anglo brazier & blackened kerak telor wok in center!
      redGeos.push(cylAt(0.26, 0.22, 0.38, 10, x, y + 0.2, z - 0.65));
      darkMetalGeos.push(cylAt(0.32, 0.18, 0.14, 12, x, y + 0.44, z - 0.65));
      lanternRedGeos.push(cylAt(0.2, 0.2, 0.06, 10, x, y + 0.38, z - 0.65));
      // Twin decorative festive Mini Ondel-Ondel Betawi flanking the booth!
      for (const ox of [-1.52, 1.52]) {
        const isMale = ox < 0;
        (isMale ? blueGeos : pinkGeos).push(cylAt(0.24, 0.3, 1.15, 10, x + ox, y + 0.58, z - 0.85));
        (isMale ? redGeos : creamGeos).push(sphereAt(0.24, x + ox, y + 1.38, z - 0.85));
        goldGeos.push(cylAt(0.26, 0.22, 0.16, 10, x + ox, y + 1.62, z - 0.85)); // crown kembang kelapa!
      }
      addSign(x, 3.7, 7.98, Math.PI, 3.65, 0.86, 'kerak_telor');
    }

    // 8. BONEKA CAPIT (x = 1.8) — REAL 3-UNIT 3D CLAW MACHINE ARCADE BOOTH (ZERO food counter!)
    {
      const x = 1.8;
      const z = 9.2;
      addFramePoles(x, z, 3.25);
      // Glowing arcade ceiling canopy + neon pink/cyan strip trim!
      darkMetalGeos.push(boxAt(3.98, 0.18, 2.55, x, y + 3.22, z, 0, -0.1, 0));
      neonPinkGeos.push(boxAt(3.92, 0.1, 0.1, x, y + 3.06, z - 1.24));
      neonCyanGeos.push(boxAt(3.92, 0.08, 0.1, x, y + 2.94, z - 1.24));
      // Back arcade wall
      darkMetalGeos.push(boxAt(3.75, 2.95, 0.16, x, y + 1.48, z + 1.02));

      // 3 Side-by-Side 3D Claw Machines (Pink, Cyan-Blue, Gold)!
      const cabBuckets = [pinkGeos, blueGeos, goldGeos];
      const plushBuckets = [goldGeos, pinkGeos, creamGeos, redGeos, greenGeos];
      for (let mi = 0; mi < 3; mi++) {
        const mx = x - 1.12 + mi * 1.12;
        const mz = z - 0.22;
        const cab = cabBuckets[mi];
        // Lower arcade cabinet base + prize drop chute + joystick panel
        cab.push(boxAt(0.96, 1.02, 0.92, mx, y + 0.51, mz));
        darkMetalGeos.push(boxAt(0.32, 0.34, 0.12, mx - 0.22, y + 0.32, mz - 0.44)); // prize chute
        silverMetalGeos.push(boxAt(0.92, 0.1, 0.28, mx, y + 0.98, mz - 0.54, 0.24)); // control deck
        redGeos.push(sphereAt(0.055, mx - 0.16, y + 1.1, mz - 0.58)); // joystick ball!
        goldGeos.push(cylAt(0.04, 0.04, 0.04, 8, mx + 0.18, y + 1.05, mz - 0.58)); // drop button!
        // Illuminated upper glass display box + 4 slim metal corner struts
        glassGeos.push(boxAt(0.9, 1.18, 0.86, mx, y + 1.62, mz));
        for (const cx of [-0.44, 0.44]) {
          for (const cz of [-0.42, 0.42]) {
            cab.push(boxAt(0.06, 1.22, 0.06, mx + cx, y + 1.62, mz + cz));
          }
        }
        // Top arcade header cap
        cab.push(boxAt(0.98, 0.26, 0.94, mx, y + 2.34, mz));
        (mi % 2 === 0 ? neonPinkGeos : neonCyanGeos).push(boxAt(0.86, 0.12, 0.06, mx, y + 2.34, mz - 0.48));
        // Pile of cute colorful 3D plushie dolls visible inside glass cabinet!
        for (let di = 0; di < 4; di++) {
          const dx = mx - 0.24 + (di % 2) * 0.46;
          const dz = mz - 0.16 + Math.floor(di / 2) * 0.34;
          const pB = plushBuckets[(mi + di) % plushBuckets.length];
          pB.push(sphereAt(0.16, dx, y + 1.22, dz));
          pB.push(sphereAt(0.11, dx, y + 1.42, dz));
        }
        // Overhead chrome claw gantry + hanging 3-prong mechanical claw inside glass!
        silverMetalGeos.push(boxAt(0.82, 0.04, 0.06, mx, y + 2.12, mz));
        silverMetalGeos.push(cylAt(0.015, 0.015, 0.36, 6, mx + (mi - 1) * 0.14, y + 1.92, mz));
        silverMetalGeos.push(sphereAt(0.065, mx + (mi - 1) * 0.14, y + 1.72, mz));
      }
      addSign(x, 3.76, 7.98, Math.PI, 3.8, 0.88, 'boneka_capit');
    }

    // 9. KOPI KELILING (x = 7.0) — Authentic Street Coffee Cart Trike + Espresso Machine & Pergola Cafe!
    {
      const x = 7.0;
      const z = 9.2;
      // Sleek dark-wood pergola frame with warm hanging Edison bulbs (modern street coffee vibe!)
      for (const sx of [-1.8, 1.8]) {
        for (const sz of [-1.05, 1.05]) {
          woodGeos.push(boxAt(0.11, 3.05, 0.11, x + sx, y + 1.52, z + sz));
        }
      }
      darkMetalGeos.push(boxAt(3.92, 0.14, 2.48, x, y + 3.12, z, 0, -0.14, 0));
      goldGeos.push(boxAt(3.92, 0.1, 0.08, x, y + 2.96, z - 1.22));
      // Modified Coffee-Bike / Barista Cart parked cleanly under pergola!
      greenGeos.push(boxAt(2.25, 0.94, 0.88, x - 0.15, y + 0.64, z - 0.42)); // vintage forest-green cart
      woodGeos.push(boxAt(2.38, 0.09, 0.98, x - 0.15, y + 1.14, z - 0.42)); // warm butcher-block counter
      // Bicycle front wheel & handlebars sticking out side of coffee trike!
      darkMetalGeos.push(cylAt(0.32, 0.32, 0.09, 12, x + 1.38, y + 0.32, z - 0.42, Math.PI / 2));
      darkMetalGeos.push(cylAt(0.28, 0.28, 0.09, 12, x - 0.85, y + 0.28, z - 0.88, Math.PI / 2));
      darkMetalGeos.push(cylAt(0.28, 0.28, 0.09, 12, x + 0.55, y + 0.28, z - 0.88, Math.PI / 2));
      silverMetalGeos.push(boxAt(0.1, 0.72, 0.55, x + 1.24, y + 0.85, z - 0.42)); // handlebar stem
      // Chrome espresso machine + iced-coffee glass dispenser + stacked coffee cups on counter!
      silverMetalGeos.push(boxAt(0.62, 0.48, 0.42, x - 0.68, y + 1.42, z - 0.42));
      darkMetalGeos.push(boxAt(0.56, 0.12, 0.12, x - 0.68, y + 1.56, z - 0.6));
      glassGeos.push(cylAt(0.16, 0.16, 0.44, 10, x + 0.25, y + 1.42, z - 0.42)); // iced coffee dispenser
      creamGeos.push(cylAt(0.06, 0.05, 0.22, 8, x + 0.68, y + 1.28, z - 0.42)); // cup stack
      // Warm hanging Edison string bulbs + cozy camping/cafe stools
      for (const bx of [-1.2, -0.4, 0.4, 1.2]) {
        warmBulbGeos.push(sphereAt(0.085, x + bx, y + 2.66, z - 1.05));
      }
      addStool(woodGeos, x - 0.9, z - 1.52);
      addStool(woodGeos, x + 0.2, z - 1.52);
      addSign(x, 3.7, 7.98, Math.PI, 3.65, 0.86, 'kopi_keliling');
    }

    // =========================================================================
    // FULL 360° PASAR MALAM ENCLOSURE: EAST & WEST CARNIVAL PAVILIONS, BIG-TOP TENTS & TREES!
    // =========================================================================
    // 10. WEST HORIZON (x = -19..-26): Iconic Pasar Malam "TONG SETAN" Big-Top Circus Tent + Komidi Putar + Trees!
    {
      // Striped red-cream conical Big-Top Tent ("TONG SETAN / SIRKUS") + ticket booth & carnival bulb ring!
      const bx = -24.5;
      const bz = 2.0;
      redGeos.push(cylAt(4.8, 5.2, 3.8, 12, bx, y + 1.9, bz));
      creamGeos.push(cylAt(4.92, 4.92, 0.55, 12, bx, y + 3.65, bz));
      // Ticket booth & entrance arch in front of Tong Setan!
      goldGeos.push(boxAt(1.8, 2.5, 3.2, bx + 4.9, y + 1.25, bz));
      darkMetalGeos.push(boxAt(1.86, 1.95, 1.85, bx + 4.92, y + 0.98, bz));
      // Tall pointed circus roof cone + gold flag mast + glowing marquee ring
      const bigRoof = prepGeo(new THREE.ConeGeometry(5.6, 5.4, 12));
      bigRoof.translate(bx, y + 6.45, bz);
      redGeos.push(bigRoof);
      goldGeos.push(cylAt(0.14, 0.14, 2.2, 6, bx, y + 9.8, bz));
      goldGeos.push(boxAt(0.08, 0.55, 1.25, bx, y + 10.6, bz + 0.6)); // waving circus flag!
      neonCyanGeos.push(cylAt(5.05, 5.05, 0.18, 12, bx, y + 3.92, bz));
      for (let bi = 0; bi < 8; bi++) {
        const ba = -Math.PI * 0.4 + (bi / 7) * Math.PI * 0.8;
        warmBulbGeos.push(sphereAt(0.16, bx + Math.cos(ba) * 5.2, y + 3.95, bz + Math.sin(ba) * 5.2));
      }
      addSign(bx + 5.1, 4.45, bz, Math.PI / 2, 5.9, 1.18, 'tong_setan');

      // Mini Komidi Putar (Carousel) pavilion on North-West corner + Carnival tent on South-West!
      blueGeos.push(cylAt(2.8, 3.0, 0.55, 10, -21.5, y + 0.28, -7.2)); // carousel deck
      for (let ci = 0; ci < 6; ci++) {
        const ca = (ci / 6) * Math.PI * 2;
        goldGeos.push(cylAt(0.06, 0.06, 2.9, 6, -21.5 + Math.cos(ca) * 2.1, y + 1.75, -7.2 + Math.sin(ca) * 2.1));
        (ci % 2 === 0 ? pinkGeos : creamGeos).push(
          boxAt(0.45, 0.42, 0.72, -21.5 + Math.cos(ca) * 2.1, y + 1.25 + (ci % 2) * 0.25, -7.2 + Math.sin(ca) * 2.1, ca)
        );
      }
      const nwRoof = prepGeo(new THREE.ConeGeometry(3.4, 2.8, 10));
      nwRoof.translate(-21.5, y + 4.4, -7.2);
      goldGeos.push(nwRoof);
      warmBulbGeos.push(cylAt(3.12, 3.12, 0.16, 10, -21.5, y + 3.12, -7.2));

      pinkGeos.push(cylAt(2.8, 3.0, 3.0, 10, -21.5, y + 1.5, 11.2));
      const swRoof = prepGeo(new THREE.ConeGeometry(3.4, 2.8, 10));
      swRoof.translate(-21.5, y + 4.4, 11.2);
      creamGeos.push(swRoof);
      neonPinkGeos.push(cylAt(3.12, 3.12, 0.16, 10, -21.5, y + 3.05, 11.2));

      // Festive Banyan / Alun-Alun Trees flanking West Gapura with glowing warm lantern lights!
      for (const tz of [-5.2, 9.2]) {
        woodGeos.push(cylAt(0.2, 0.28, 3.6, 7, -16.8, y + 1.8, tz));
        greenGeos.push(sphereAt(1.8, -16.8, y + 4.3, tz));
        greenGeos.push(sphereAt(1.3, -17.6, y + 3.7, tz + 0.6));
        warmBulbGeos.push(sphereAt(0.16, -16.2, y + 3.2, tz));
      }
    }

    // 11. EAST HORIZON (x = +19..+26): Iconic Pasar Malam "RUMAH HANTU" Grand Spooky Pavilion + Big-Top Tents!
    {
      const ex = 24.5;
      const ez = 2.0;
      darkMetalGeos.push(boxAt(4.8, 6.4, 9.8, ex, y + 3.2, ez));
      blueGeos.push(boxAt(5.0, 0.45, 10.1, ex, y + 6.45, ez));
      // Spooky glowing dark-green arched entrance portal on Rumah Hantu!
      redGeos.push(boxAt(0.45, 3.1, 3.4, ex - 2.38, y + 1.55, ez));
      neonCyanGeos.push(boxAt(0.25, 2.55, 2.4, ex - 2.46, y + 1.28, ez));
      for (const tz of [-4.4, 4.4]) {
        redGeos.push(cylAt(1.05, 1.15, 6.8, 8, ex - 1.6, y + 3.4, ez + tz));
        const spire = prepGeo(new THREE.ConeGeometry(1.35, 2.8, 8));
        spire.translate(ex - 1.6, y + 8.0, ez + tz);
        goldGeos.push(spire);
        warmBulbGeos.push(sphereAt(0.26, ex - 1.6, y + 9.45, ez + tz));
      }
      neonPinkGeos.push(boxAt(0.18, 0.16, 7.8, ex - 2.48, y + 5.75, ez));
      neonCyanGeos.push(boxAt(0.18, 0.16, 7.8, ex - 2.48, y + 3.25, ez));
      addSign(ex - 2.6, 4.5, ez, -Math.PI / 2, 6.0, 1.18, 'rumah_hantu');

      // Flanking colorful carnival tents on North-East & South-East corners
      redGeos.push(cylAt(2.8, 3.0, 3.0, 10, 21.5, y + 1.5, -7.2));
      const neRoof = prepGeo(new THREE.ConeGeometry(3.4, 2.8, 10));
      neRoof.translate(21.5, y + 4.4, -7.2);
      creamGeos.push(neRoof);
      warmBulbGeos.push(cylAt(3.12, 3.12, 0.16, 10, 21.5, y + 3.05, -7.2));

      goldGeos.push(cylAt(2.8, 3.0, 3.0, 10, 21.5, y + 1.5, 11.2));
      const seRoof = prepGeo(new THREE.ConeGeometry(3.4, 2.8, 10));
      seRoof.translate(21.5, y + 4.4, 11.2);
      blueGeos.push(seRoof);
      neonCyanGeos.push(cylAt(3.12, 3.12, 0.16, 10, 21.5, y + 3.05, 11.2));

      // Festive Alun-Alun Trees flanking East Gapura with glowing lantern lights
      for (const tz of [-5.2, 9.2]) {
        woodGeos.push(cylAt(0.2, 0.28, 3.6, 7, 16.8, y + 1.8, tz));
        greenGeos.push(sphereAt(1.8, 16.8, y + 4.3, tz));
        greenGeos.push(sphereAt(1.3, 17.6, y + 3.7, tz - 0.5));
        warmBulbGeos.push(sphereAt(0.16, 16.2, y + 3.2, tz));
      }
    }

    // Full 360° Distant Festival & City Skyline Ring + Glowing Distant City Windows!
    const skylineGeos: THREE.BufferGeometry[] = [];
    const tentHeights = [7.5, 5.8, 9.8, 6.4, 8.6, 6.0, 9.2, 6.8, 7.6, 8.8, 6.4, 7.8];
    for (let i = 0; i < tentHeights.length; i++) {
      const sx = -26 + i * 4.8;
      const h = tentHeights[i];
      skylineGeos.push(boxAt(4.3, h, 2.8, sx, h / 2, -14.2));
      skylineGeos.push(boxAt(4.3, h * 0.9, 2.8, sx, h * 0.45, 17.2));
      if (i % 2 === 0) {
        warmBulbGeos.push(boxAt(0.55, 0.5, 0.08, sx - 0.8, h * 0.65, -12.75));
        warmBulbGeos.push(boxAt(0.55, 0.5, 0.08, sx + 0.8, h * 0.65, 15.75));
      }
    }
    const ewSkyH = [8.5, 11.2, 7.4, 12.5, 9.0, 7.8, 10.4, 7.2];
    for (let i = 0; i < ewSkyH.length; i++) {
      const sz = -16 + i * 4.8;
      const h = ewSkyH[i];
      skylineGeos.push(boxAt(3.2, h, 4.4, -32.2, h / 2, sz));
      skylineGeos.push(boxAt(3.2, h * 0.95, 4.4, 32.2, h * 0.475, sz));
      if (i % 2 === 1) {
        warmBulbGeos.push(boxAt(0.08, 0.55, 0.6, -30.55, h * 0.68, sz));
        warmBulbGeos.push(boxAt(0.08, 0.55, 0.6, 30.55, h * 0.65, sz));
      }
    }

    const emit = (geos: THREE.BufferGeometry[], hex: number, outline = 0.014) => {
      if (geos.length === 0) return;
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, createToonMaterial({ color: hex }));
      mesh.receiveShadow = true;
      if (outline > 0) attachInkOutline(mesh, outline, 0x0d0e12);
      this.group.add(mesh);
    };

    emit(woodGeos, 0x8c5a32, 0.014);
    emit(darkMetalGeos, 0x222630, 0.012);
    emit(silverMetalGeos, 0xc2cbd6, 0.011);
    emit(redGeos, 0xd62e2a, 0.014);
    emit(goldGeos, 0xf2b52c, 0.014);
    emit(blueGeos, 0x2368b8, 0.014);
    emit(greenGeos, 0x1e7d4a, 0.014);
    emit(pinkGeos, 0xe84894, 0.014);
    emit(creamGeos, 0xf6efe2, 0.012);
    emit(skylineGeos, 0x353c52, 0);

    if (glassGeos.length > 0) {
      const gm = mergeGeometries(glassGeos, false);
      for (const g of glassGeos) g.dispose();
      if (gm) {
        const glassMesh = new THREE.Mesh(
          gm,
          new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.42 })
        );
        attachInkOutline(glassMesh, 0.01, 0x0d0e12);
        this.group.add(glassMesh);
      }
    }

    const emitGlow = (geos: THREE.BufferGeometry[], mat: THREE.Material) => {
      if (geos.length === 0) return;
      const m = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (m) this.group.add(new THREE.Mesh(m, mat));
    };
    emitGlow(lanternRedGeos, this.lampionRedMat);
    emitGlow(warmBulbGeos, this.wheelBulbMat);
    emitGlow(neonPinkGeos, this.neonPinkMat);
    emitGlow(neonCyanGeos, this.neonCyanMat);
  }

  /** Giant Rotating Bianglala (Indonesian Pasar Malam Ferris Wheel) rising majestically in the background! */
  private buildFerrisWheel(): void {
    const wheelRoot = new THREE.Group();
    wheelRoot.position.set(1.2, 0, -13.6);

    // Sturdy A-frame support legs
    const supportGeos = [
      boxAt(0.32, 9.2, 0.32, -2.1, 4.4, -0.7, 0, 0, -0.24),
      boxAt(0.32, 9.2, 0.32, 2.1, 4.4, -0.7, 0, 0, 0.24),
      boxAt(0.32, 9.2, 0.32, -2.1, 4.4, 0.7, 0, 0, -0.24),
      boxAt(0.32, 9.2, 0.32, 2.1, 4.4, 0.7, 0, 0, 0.24),
      boxAt(4.8, 0.45, 2.2, 0, 0.22, 0),
    ];
    const supMerged = mergeGeometries(supportGeos, false)!;
    for (const g of supportGeos) g.dispose();
    const supMesh = new THREE.Mesh(supMerged, createToonMaterial({ color: 0x2a3142 }));
    attachInkOutline(supMesh, 0.02, 0x0d0e12);
    wheelRoot.add(supMesh);

    // Rotating wheel assembly
    this.ferrisWheel = new THREE.Group();
    this.ferrisWheel.position.set(0, 8.6, 0);

    const R = 6.2;
    const spokeGeos: THREE.BufferGeometry[] = [];
    const bulbGeos: THREE.BufferGeometry[] = [];
    const spokeCount = 12;

    // Outer & inner rim segments + radial spokes
    for (let i = 0; i < spokeCount; i++) {
      const a0 = (i / spokeCount) * Math.PI * 2;
      const a1 = ((i + 1) / spokeCount) * Math.PI * 2;
      const x0 = Math.cos(a0) * R;
      const y0 = Math.sin(a0) * R;
      const x1 = Math.cos(a1) * R;
      const y1 = Math.sin(a1) * R;
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const segAng = Math.atan2(y1 - y0, x1 - x0);

      // Twin front/back rims
      spokeGeos.push(boxAt(segLen + 0.08, 0.22, 0.16, mx, my, 0.42, 0, 0, segAng));
      spokeGeos.push(boxAt(segLen + 0.08, 0.22, 0.16, mx, my, -0.42, 0, 0, segAng));
      // Inner decorative ring
      spokeGeos.push(boxAt(segLen * 0.56, 0.16, 0.14, mx * 0.55, my * 0.55, 0.35, 0, 0, segAng));
      // Radial spokes
      spokeGeos.push(boxAt(R, 0.14, 0.12, x0 * 0.5, y0 * 0.5, 0.38, 0, 0, a0));
      spokeGeos.push(boxAt(R, 0.14, 0.12, x0 * 0.5, y0 * 0.5, -0.38, 0, 0, a0));
      // Crossbar between front/back rims
      spokeGeos.push(boxAt(0.14, 0.14, 0.92, x0, y0, 0));

      // Glowing festival rim bulbs
      bulbGeos.push(sphereAt(0.18, x0, y0, 0.54, 1, 1, 1, 6, 5));
      bulbGeos.push(sphereAt(0.14, x0 * 0.55, y0 * 0.55, 0.46, 1, 1, 1, 6, 5));
    }
    // Center glowing hub
    spokeGeos.push(cylAt(0.92, 0.92, 1.1, 12, 0, 0, 0, Math.PI / 2, 0, 0));

    const wheelMerged = mergeGeometries(spokeGeos, false)!;
    for (const g of spokeGeos) g.dispose();
    const wheelMesh = new THREE.Mesh(wheelMerged, createToonMaterial({ color: 0xf4eee0 }));
    attachInkOutline(wheelMesh, 0.022, 0x0d0e12);
    this.ferrisWheel.add(wheelMesh);

    const bulbMerged = mergeGeometries(bulbGeos, false)!;
    for (const g of bulbGeos) g.dispose();
    this.ferrisWheel.add(new THREE.Mesh(bulbMerged, this.wheelBulbMat));

    // Glowing neon star hub on center of Bianglala
    const hubGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.18, 10),
      this.neonPinkMat
    );
    hubGlow.rotation.x = Math.PI / 2;
    this.ferrisWheel.add(hubGlow);

    // 12 Colorful Swinging Gondolas!
    const gondolaColors = [0xe83834, 0xf5be2e, 0x2ec4f2, 0x2eb864, 0xff7729, 0xd84cf2];
    const cabinGeo = new THREE.BoxGeometry(0.92, 0.72, 0.78);
    const roofGeo = new THREE.ConeGeometry(0.66, 0.36, 4);
    const rodGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.52, 5);
    const rodMat = createToonMaterial({ color: 0x222630 });

    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const gGroup = new THREE.Group();
      gGroup.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);

      const mat = createToonMaterial({ color: gondolaColors[i % gondolaColors.length] });
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(0, -0.26, 0);
      const cabin = new THREE.Mesh(cabinGeo, mat);
      cabin.position.set(0, -0.76, 0);
      attachInkOutline(cabin, 0.018, 0x0d0e12);
      const roof = new THREE.Mesh(roofGeo, this.lampionGoldMat);
      roof.position.set(0, -0.32, 0);
      roof.rotation.y = Math.PI / 4;

      gGroup.add(rod, cabin, roof);
      this.ferrisWheel.add(gGroup);
      this.gondolas.push(gGroup);
    }

    wheelRoot.add(this.ferrisWheel);
    this.group.add(wheelRoot);
  }

  /** Twin iconic Indonesian Festival Gapura Archways framing the East & West ends of Pasar Malam! */
  private buildGapuraArches(): void {
    const redParts: THREE.BufferGeometry[] = [];
    const goldParts: THREE.BufferGeometry[] = [];
    const creamParts: THREE.BufferGeometry[] = [];

    for (const gx of [-13.2, 13.2]) {
      // Twin festive pillars
      redParts.push(boxAt(0.68, 5.6, 0.68, gx, 2.8, -2.5));
      redParts.push(boxAt(0.68, 5.6, 0.68, gx, 2.8, 6.7));
      // Gold capital trims & base plinths
      goldParts.push(boxAt(0.92, 0.45, 0.92, gx, 0.22, -2.5));
      goldParts.push(boxAt(0.92, 0.45, 0.92, gx, 0.22, 6.7));
      goldParts.push(boxAt(0.92, 0.36, 0.92, gx, 5.55, -2.5));
      goldParts.push(boxAt(0.92, 0.36, 0.92, gx, 5.55, 6.7));
      // Overhead arch beam spanning across street
      redParts.push(boxAt(0.54, 0.92, 9.8, gx, 5.85, 2.1));
      goldParts.push(boxAt(0.64, 0.24, 10.1, gx, 6.36, 2.1));
      creamParts.push(boxAt(0.62, 0.2, 9.9, gx, 5.34, 2.1));

      // Glowing authentic Nusantara Pasar Malam banner on each Gapura
      const bannerMat = new THREE.MeshBasicMaterial({
        map: getAuthenticSignTexture('gapura'),
      });
      this.stallSignMats.push(bannerMat);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 5.6), bannerMat);
      banner.position.set(gx, 5.88, 2.1);
      attachInkOutline(banner, 0.016, 0x0d0e12);
      this.group.add(banner);
    }

    const emit = (geos: THREE.BufferGeometry[], hex: number) => {
      const m = mergeGeometries(geos, false)!;
      for (const g of geos) g.dispose();
      const mesh = new THREE.Mesh(m, createToonMaterial({ color: hex }));
      attachInkOutline(mesh, 0.016, 0x0d0e12);
      this.group.add(mesh);
    };
    emit(redParts, 0xc92524);
    emit(goldParts, 0xf2ba36);
    emit(creamParts, 0xf5efe2);
  }

  /** Dense swaying overhead Red-Gold Lampion lanterns + colorful Pasar Malam bunting pennants! */
  private buildOverheadLampionAndFlags(): void {
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x161820 });
    const flagColors = [0xe8382e, 0xf5c438, 0x2ec4f2, 0xff52a8, 0x2bc46c];
    const lampGeo = new THREE.SphereGeometry(0.18, 9, 7);
    const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 6);
    const capMat = createToonMaterial({ color: 0x181a22 });

    const spansX = [-9.4, -4.6, 0.2, 5.0, 9.8];
    for (let s = 0; s < spansX.length; s++) {
      const spanGroup = new THREE.Group();
      spanGroup.position.set(spansX[s], 4.85, 2.1);

      const wireSegs: THREE.BufferGeometry[] = [];
      const flagBuckets: THREE.BufferGeometry[][] = flagColors.map(() => []);

      const count = 16;
      for (let i = 0; i < count; i++) {
        const u0 = -1 + (i / count) * 2;
        const u1 = -1 + ((i + 1) / count) * 2;
        const z0 = u0 * 5.8;
        const z1 = u1 * 5.8;
        const y0 = -(1 - u0 * u0) * 0.65;
        const y1 = -(1 - u1 * u1) * 0.65;
        const mz = (z0 + z1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const dz = z1 - z0;
        const dy = y1 - y0;
        const len = Math.hypot(dz, dy);
        wireSegs.push(boxAt(0.028, 0.028, len, 0, my, mz, 0, -Math.atan2(dy, dz), 0));

        // Colorful bunting pennant
        const fg = prepGeo(new THREE.ConeGeometry(0.17, 0.36, 3));
        fg.rotateX(Math.PI);
        fg.scale(0.16, 1, 1);
        fg.translate(0, my - 0.19, mz);
        flagBuckets[(i + s) % flagColors.length].push(fg);

        // Glowing Red or Gold Lampion lantern every 3rd segment!
        if (i % 3 === 1) {
          const isGold = (i + s) % 2 === 0;
          const lamp = new THREE.Mesh(lampGeo, isGold ? this.lampionGoldMat : this.lampionRedMat);
          lamp.scale.set(1.0, 1.25, 1.0);
          lamp.position.set(0, my - 0.24, mz);
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.set(0, my - 0.04, mz);
          spanGroup.add(lamp, cap);
        }
      }

      const wm = mergeGeometries(wireSegs, false);
      for (const g of wireSegs) g.dispose();
      if (wm) spanGroup.add(new THREE.Mesh(wm, wireMat));

      for (let ci = 0; ci < flagColors.length; ci++) {
        if (flagBuckets[ci].length === 0) continue;
        const fm = mergeGeometries(flagBuckets[ci], false);
        for (const g of flagBuckets[ci]) g.dispose();
        if (fm) spanGroup.add(new THREE.Mesh(fm, createToonMaterial({ color: flagColors[ci] })));
      }

      this.group.add(spanGroup);
      this.swayLines.push({ group: spanGroup, phase: s * 1.45 });
    }
  }

  /** Bobbing helium balloon bunches + funny wacky dancing Balon Joget (Inflatable Tube-Man)! */
  private buildBalloonsAndTubeMan(): void {
    const bColors = [0xff4040, 0xffd23f, 0x3ad8ff, 0xff66c4, 0x45e078];
    const bGeo = new THREE.SphereGeometry(0.22, 9, 7);
    const stringMat = new THREE.MeshBasicMaterial({ color: 0x161820 });
    const stringGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.35, 4);

    const clusters: [number, number, number][] = [
      [-7.8, 2.35, -3.55],
      [7.8, 2.35, -3.55],
      [-5.9, 2.3, 7.6],
      [4.5, 2.3, 7.6],
    ];
    for (let ci = 0; ci < clusters.length; ci++) {
      const [cx, cy, cz] = clusters[ci];
      const g = new THREE.Group();
      g.position.set(cx, cy, cz);

      const st = new THREE.Mesh(stringGeo, stringMat);
      st.position.set(0, -0.7, 0);
      g.add(st);

      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const m = new THREE.Mesh(bGeo, createToonMaterial({ color: bColors[(ci + k) % bColors.length] }));
        m.scale.set(0.95, 1.18, 0.95);
        m.position.set(Math.cos(ang) * 0.2, 0.14 * (k % 2), Math.sin(ang) * 0.2);
        attachInkOutline(m, 0.012, 0x0d0e12);
        g.add(m);
      }

      this.group.add(g);
      this.balloons.push({ group: g, baseY: cy, phase: ci * 1.7 });
    }

    // Wacky Dancing Inflatable Tube-Man (Balon Joget) near East & West Gapura corners!
    const tubeSpecs: [number, number, number][] = [
      [-11.8, -1.6, 0xff6b2b],
      [11.8, -1.6, 0x2ec4f2],
    ];
    for (const [tx, tz, colHex] of tubeSpecs) {
      const base = new THREE.Group();
      base.position.set(tx, 0.2, tz);

      // Blower fan drum
      const fan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.4, 0.42, 10),
        createToonMaterial({ color: 0x222630 })
      );
      fan.position.y = 0.21;
      attachInkOutline(fan, 0.014, 0x0d0e12);
      base.add(fan);

      const torso = new THREE.Group();
      torso.position.y = 0.4;
      const bodyMat = createToonMaterial({ color: colHex });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.35, 10), bodyMat);
      body.position.y = 1.18;
      attachInkOutline(body, 0.016, 0x0d0e12);
      torso.add(body);

      // Goofy smiley face on Tube-Man!
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0d0e12 });
      for (const sgn of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), eyeMat);
        eye.position.set(sgn * 0.09, 2.02, 0.23);
        torso.add(eye);
      }
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), eyeMat);
      mouth.position.set(0, 1.84, 0.23);
      torso.add(mouth);

      // Wacky flapping arms
      const armGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.15, 7);
      armGeo.translate(0, 0.56, 0);
      const armL = new THREE.Mesh(armGeo, bodyMat);
      armL.position.set(-0.26, 1.75, 0);
      attachInkOutline(armL, 0.012, 0x0d0e12);
      const armR = new THREE.Mesh(armGeo, bodyMat);
      armR.position.set(0.26, 1.75, 0);
      attachInkOutline(armR, 0.012, 0x0d0e12);

      torso.add(armL, armR);
      base.add(torso);
      this.group.add(base);
      this.tubeManParts.push({ torso, armL, armR });
    }
  }

  /** Soft rising culinary steam puffs above Sate Madura & Bakso Urat carts! */
  private buildSteamPuffs(): void {
    const geo = new THREE.SphereGeometry(0.18, 7, 6);
    const origins = [
      new THREE.Vector3(-9.55, 1.85, -4.35), // Sate Madura smoke
      new THREE.Vector3(-4.35, 1.85, -4.35), // Bakso Urat steam
      new THREE.Vector3(0.85, 1.85, -4.35),  // Martabak pan steam
    ];
    for (let oi = 0; oi < origins.length; oi++) {
      for (let k = 0; k < 3; k++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xf7f2e8,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(origins[oi]);
        this.group.add(mesh);
        this.steamPuffs.push({
          mesh,
          origin: origins[oi],
          age: (k / 3) * 2.2,
          life: 2.2 + oi * 0.25,
          driftX: (oi - 1) * 0.25 + 0.18,
        });
      }
    }
  }

  /** Polished Indonesian Bajaj, Illuminated Odong-Odong & Cruising Street Scooter along outer Pasar Malam lanes! */
  private buildPassingVehicles(): void {
    // 1. Polished Classic Indonesian Orange-Gold Bajaj (+X lane, z = 3.95)
    const bajaj = createIndonesianBajaj(this.wheelBulbMat, this.taillightMat);
    bajaj.group.rotation.y = Math.PI / 2;
    bajaj.group.position.set(-16, 0, 3.95);
    this.group.add(bajaj.group);
    this.vehicles.push({
      group: bajaj.group,
      wheels: bajaj.wheels,
      dir: 1,
      laneZ: 3.95,
      speed: 3.6,
      x: -16,
      phase: 0.4,
      wheelRadius: 0.24,
      bounceAmp: 0.018,
    });

    // 2. Polished Motor Matic cruising same +X lane spaced 21m away
    const festBike = createMotorMatic({
      bodyColor: 0x2368b8,
      accentColor: 0xf4c438,
      jacketColor: 0xc92c28,
      helmetColor: 0xf6efe2,
      headlightMat: this.wheelBulbMat,
      taillightMat: this.taillightMat,
    });
    festBike.group.rotation.y = Math.PI / 2;
    festBike.group.position.set(5.5, 0, 3.95);
    this.group.add(festBike.group);
    this.vehicles.push({
      group: festBike.group,
      wheels: festBike.wheels,
      dir: 1,
      laneZ: 3.95,
      speed: 3.6,
      x: 5.5,
      phase: 1.8,
      wheelRadius: 0.25,
      bounceAmp: 0.014,
    });

    // 3. Polished Illuminated Pasar Malam Odong-Odong Mini-Train (-X lane, z = 5.3)
    const odong = createOdongOdong(this.wheelBulbMat, this.taillightMat, this.neonCyanMat);
    odong.group.rotation.y = -Math.PI / 2;
    odong.group.position.set(16, 0, 5.3);
    this.group.add(odong.group);
    this.vehicles.push({
      group: odong.group,
      wheels: odong.wheels,
      dir: -1,
      laneZ: 5.3,
      speed: 3.2,
      x: 16,
      phase: 2.1,
      wheelRadius: 0.22,
      bounceAmp: 0.014,
    });
  }

  /** Gently drifting colorful Pasar Malam confetti / lantern fireflies! */
  private buildConfettiMotes(): void {
    const geo = new THREE.PlaneGeometry(0.1, 0.1);
    const mats = [
      new THREE.MeshBasicMaterial({ color: 0xffd24c, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: 0x45e8ff, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: 0xfff5de, side: THREE.DoubleSide }),
    ];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(geo, mats[i % mats.length]);
      const bx = -10 + ((i * 2.37) % 20);
      const bz = -3 + ((i * 1.93) % 8.5);
      const y = 1.2 + ((i * 0.73) % 4.5);
      m.position.set(bx, y, bz);
      this.group.add(m);
      this.confetti.push({
        mesh: m,
        baseX: bx,
        baseZ: bz,
        y,
        speed: 0.35 + (i % 4) * 0.12,
        phase: i * 1.15,
      });
    }
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    const showGlow = mode === 'night' || mode === 'dusk';
    for (const m of this.nightGlowMeshes) m.visible = showGlow;

    if (mode === 'night') {
      this.floorMat.color.setHex(0x8e96a6);
      this.lampionRedMat.color.setHex(0xff3c30);
      this.lampionGoldMat.color.setHex(0xffdf66);
      this.wheelBulbMat.color.setHex(0xfff099);
      this.neonCyanMat.color.setHex(0x4cf7ff);
      this.neonPinkMat.color.setHex(0xff52b8);
      for (const sm of this.stallSignMats) sm.color.setHex(0xffffff);
    } else if (mode === 'dusk') {
      this.floorMat.color.setHex(0xdcc8bc);
      this.lampionRedMat.color.setHex(0xff4c38);
      this.lampionGoldMat.color.setHex(0xffd452);
      this.wheelBulbMat.color.setHex(0xffe680);
      this.neonCyanMat.color.setHex(0x45e8ff);
      this.neonPinkMat.color.setHex(0xff62b0);
      for (const sm of this.stallSignMats) sm.color.setHex(0xffffff);
    } else {
      this.floorMat.color.setHex(0xf0e4d6);
      this.lampionRedMat.color.setHex(0xd9342c);
      this.lampionGoldMat.color.setHex(0xeeb638);
      this.wheelBulbMat.color.setHex(0xe8d9a8);
      this.neonCyanMat.color.setHex(0x36b8d9);
      this.neonPinkMat.color.setHex(0xd9488a);
      for (const sm of this.stallSignMats) sm.color.setHex(0xf2efe8);
    }
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // 1. Giant Bianglala smooth rotation + upright gondolas
    if (this.ferrisWheel) {
      this.ferrisWheel.rotation.z = this.elapsed * 0.24;
      for (let i = 0; i < this.gondolas.length; i++) {
        this.gondolas[i].rotation.z =
          -this.ferrisWheel.rotation.z + Math.sin(this.elapsed * 2.1 + i) * 0.045;
      }
    }

    // 2. Gentle festival breeze on overhead lampion & pennant lines
    for (const s of this.swayLines) {
      s.group.rotation.z = Math.sin(this.elapsed * 2.0 + s.phase) * 0.036;
    }

    // 3. Helium balloons bobbing softly
    for (const b of this.balloons) {
      b.group.position.y = b.baseY + Math.sin(this.elapsed * 2.3 + b.phase) * 0.14;
      b.group.rotation.z = Math.sin(this.elapsed * 1.6 + b.phase) * 0.08;
    }

    // 4. Wacky dancing Balon Joget (Inflatable Tube-Man!)
    for (let i = 0; i < this.tubeManParts.length; i++) {
      const tm = this.tubeManParts[i];
      const ph = this.elapsed * 5.2 + i * 2.1;
      tm.torso.rotation.z = Math.sin(ph) * 0.28;
      tm.torso.rotation.x = Math.cos(ph * 0.7) * 0.14;
      tm.armL.rotation.z = 0.65 + Math.sin(ph * 1.6) * 0.85;
      tm.armR.rotation.z = -0.65 - Math.cos(ph * 1.5) * 0.85;
    }

    // 5. Rising culinary steam puffs
    for (const sp of this.steamPuffs) {
      sp.age += dt;
      if (sp.age >= sp.life) sp.age = 0;
      const t = sp.age / sp.life;
      sp.mesh.position.set(
        sp.origin.x + Math.sin(t * 4 + sp.driftX * 6) * 0.16 + sp.driftX * t,
        sp.origin.y + t * 1.65,
        sp.origin.z
      );
      sp.mesh.scale.setScalar(0.55 + t * 1.35);
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.36;
    }

    // 6. Cruising Bajaj, Street Scooter & Odong-Odong with true spinning alloy wheels!
    for (const v of this.vehicles) {
      const dist = v.speed * dt;
      v.x += v.dir * dist;
      if (v.dir === 1 && v.x > 21) v.x = -21;
      else if (v.dir === -1 && v.x < -21) v.x = 21;
      v.group.position.x = v.x;
      v.group.position.y = Math.abs(Math.sin(this.elapsed * 14 + v.phase)) * v.bounceAmp;
      const wheelSpin = dist / v.wheelRadius;
      for (const w of v.wheels) {
        w.rotation.x += wheelSpin;
      }
    }

    // 7. Drifting festive confetti / sparks
    for (const cf of this.confetti) {
      cf.y -= cf.speed * dt;
      if (cf.y < 0.4) cf.y = 5.4;
      cf.mesh.position.set(
        cf.baseX + Math.sin(this.elapsed * 1.6 + cf.phase) * 0.55,
        cf.y,
        cf.baseZ + Math.cos(this.elapsed * 1.3 + cf.phase) * 0.35
      );
      cf.mesh.rotation.x += dt * 2.4;
      cf.mesh.rotation.y += dt * 3.1;
    }
  }
}
