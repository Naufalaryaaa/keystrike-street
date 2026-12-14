import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TimeOfDay } from '../data/stages';
import { createShopSignTexture } from './textures';
import { attachInkOutline, createToonMaterial } from './toon';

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

interface PassingFestivalCart {
  group: THREE.Group;
  dir: 1 | -1;
  laneZ: number;
  speed: number;
  x: number;
  phase: number;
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
  private readonly stallSignMats: THREE.MeshBasicMaterial[] = [];
  private readonly nightGlowMeshes: THREE.Object3D[] = [];

  private ferrisWheel!: THREE.Group;
  private readonly gondolas: THREE.Group[] = [];
  private readonly swayLines: { group: THREE.Group; phase: number }[] = [];
  private readonly balloons: FloatingBalloon[] = [];
  private readonly steamPuffs: SteamPuff[] = [];
  private readonly vehicles: PassingFestivalCart[] = [];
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
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(58, 22), this.floorMat);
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
    for (let i = -20; i <= 20; i++) {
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

    // Sidewalk slabs behind curbs
    const swGeo = mergeGeometries(
      [
        boxAt(56, 0.2, 5.2, 0, 0.1, -5.1),
        boxAt(56, 0.2, 5.4, 0, 0.1, 9.4),
      ],
      false
    )!;
    const swMesh = new THREE.Mesh(swGeo, createToonMaterial({ color: 0x877b70 }));
    swMesh.receiveShadow = true;
    this.group.add(swMesh);
  }

  private buildFestivalStalls(): void {
    const woodGeos: THREE.BufferGeometry[] = [];
    const metalGeos: THREE.BufferGeometry[] = [];
    const redCanopyGeos: THREE.BufferGeometry[] = [];
    const goldCanopyGeos: THREE.BufferGeometry[] = [];
    const blueCanopyGeos: THREE.BufferGeometry[] = [];
    const whiteStripeGeos: THREE.BufferGeometry[] = [];
    const glassGeos: THREE.BufferGeometry[] = [];
    const lanternAccGeos: THREE.BufferGeometry[] = [];

    const addStall = (
      x: number,
      z: number,
      facingSign: 1 | -1,
      canopyColor: 'red' | 'gold' | 'blue'
    ) => {
      const canopyBucket =
        canopyColor === 'red'
          ? redCanopyGeos
          : canopyColor === 'gold'
            ? goldCanopyGeos
            : blueCanopyGeos;
      const y = 0.2;
      // 4 sturdy corner poles
      for (const sx of [-1.75, 1.75]) {
        for (const sz of [-1.05, 1.05]) {
          metalGeos.push(cylAt(0.05, 0.05, 3.05, 6, x + sx, y + 1.52, z + sz));
        }
      }
      // Wooden counter front + side skirt + worktop
      woodGeos.push(boxAt(3.4, 1.02, 0.85, x, y + 0.51, z + facingSign * 0.58));
      whiteStripeGeos.push(boxAt(3.52, 0.09, 0.96, x, y + 1.05, z + facingSign * 0.58));
      // Back wall backdrop
      woodGeos.push(boxAt(3.55, 2.75, 0.16, x, y + 1.38, z - facingSign * 1.02));
      // Glass food display cabinet (etalase gerobak!)
      glassGeos.push(boxAt(1.25, 0.72, 0.52, x - 0.75, y + 1.46, z + facingSign * 0.56));
      metalGeos.push(boxAt(1.3, 0.06, 0.56, x - 0.75, y + 1.84, z + facingSign * 0.56));
      // Steaming metal pot / wok on right side of counter
      metalGeos.push(cylAt(0.28, 0.24, 0.36, 10, x + 0.85, y + 1.28, z + facingSign * 0.56));
      // Condiment bottles & snack jars
      redCanopyGeos.push(cylAt(0.05, 0.05, 0.22, 6, x + 0.15, y + 1.2, z + facingSign * 0.62));
      goldCanopyGeos.push(cylAt(0.05, 0.05, 0.22, 6, x + 0.32, y + 1.2, z + facingSign * 0.62));

      // Striped slanted tent canopy (alternating color & cream stripes!)
      const stripeCount = 7;
      const totalW = 3.92;
      const sw = totalW / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        const sx = x - totalW / 2 + sw * (i + 0.5);
        const target = i % 2 === 0 ? canopyBucket : whiteStripeGeos;
        // Main roof slope
        target.push(boxAt(sw - 0.01, 0.14, 2.55, sx, y + 3.12, z, 0, facingSign * 0.16, 0));
        // Scalloped front valance drop
        target.push(boxAt(sw - 0.02, 0.36, 0.08, sx, y + 2.76, z + facingSign * 1.22));
      }

      // Plastic street stools in front of stall
      for (const stX of [-1.05, 0.0, 1.05]) {
        const stoolBucket = canopyColor === 'blue' ? redCanopyGeos : blueCanopyGeos;
        stoolBucket.push(boxAt(0.36, 0.06, 0.36, x + stX, y + 0.44, z + facingSign * 1.48));
        metalGeos.push(boxAt(0.04, 0.44, 0.04, x + stX - 0.12, y + 0.22, z + facingSign * 1.48 - 0.12));
        metalGeos.push(boxAt(0.04, 0.44, 0.04, x + stX + 0.12, y + 0.22, z + facingSign * 1.48 + 0.12));
      }

      // Hanging glowing stall lantern pair
      lanternAccGeos.push(sphereAt(0.14, x - 1.35, y + 2.42, z + facingSign * 1.12, 1.0, 1.25, 1.0, 8, 6));
      lanternAccGeos.push(sphereAt(0.14, x + 1.35, y + 2.42, z + facingSign * 1.12, 1.0, 1.25, 1.0, 8, 6));
    };

    const northStalls: { x: number; c: 'red' | 'gold' | 'blue'; t: string; s: string; bg: string; acc: string }[] = [
      { x: -10.4, c: 'red', t: 'SATE MADURA', s: 'BUMBU KACANG • LONTONG', bg: '#381515', acc: '#f4c438' },
      { x: -5.2, c: 'gold', t: 'BAKSO URAT BOSS', s: 'MIE AYAM • SAMBEL RAWIT', bg: '#212c1d', acc: '#f2b329' },
      { x: 0.0, c: 'blue', t: 'MARTABAK SULTAN', s: 'COKLAT KEJU • PANDAN', bg: '#162542', acc: '#4ce8ff' },
      { x: 5.2, c: 'red', t: 'ES CAMPUR SEGAR', s: 'DURIAN • ALPUKAT KOCOK', bg: '#3b1930', acc: '#ff70b8' },
      { x: 10.4, c: 'gold', t: 'LEMPAR GELANG', s: 'HADIAH BONEKA & SNACK', bg: '#2c1e38', acc: '#f4c438' },
    ];

    const southStalls: { x: number; c: 'red' | 'gold' | 'blue'; t: string; s: string; bg: string; acc: string }[] = [
      { x: -8.6, c: 'blue', t: 'TAKOYAKI & CILOK', s: 'SAUS PEDAS • MAYO', bg: '#182b3b', acc: '#f2b329' },
      { x: -3.4, c: 'red', t: 'KERAK TELOR', s: 'KHAS BETAWI ASLI', bg: '#381c14', acc: '#f6c43c' },
      { x: 1.8, c: 'gold', t: 'BONEKA CAPIT', s: 'RP 2.000 / KOIN', bg: '#2c1836', acc: '#ff66b2' },
      { x: 7.0, c: 'blue', t: 'KOPI KELILING', s: 'ES KOPI SUSU • GULA AREN', bg: '#1a2e25', acc: '#f2b329' },
    ];

    const signGeo = new THREE.BoxGeometry(3.45, 0.72, 0.12);
    for (const st of northStalls) {
      addStall(st.x, -4.95, 1, st.c);
      const mat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture(st.t, st.s, st.bg, '#fff6e4', st.acc),
      });
      this.stallSignMats.push(mat);
      const sign = new THREE.Mesh(signGeo, mat);
      sign.position.set(st.x, 3.68, -3.72);
      attachInkOutline(sign, 0.014, 0x0d0e12);
      this.group.add(sign);
    }

    for (const st of southStalls) {
      addStall(st.x, 9.2, -1, st.c);
      const mat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture(st.t, st.s, st.bg, '#fff6e4', st.acc),
      });
      this.stallSignMats.push(mat);
      const sign = new THREE.Mesh(signGeo, mat);
      sign.position.set(st.x, 3.68, 7.98);
      sign.rotation.y = Math.PI;
      attachInkOutline(sign, 0.014, 0x0d0e12);
      this.group.add(sign);
    }

    // Background silhouettes (distant trees, tents & festival skyline tents so background is lush!)
    const skylineGeos: THREE.BufferGeometry[] = [];
    const tentHeights = [5.5, 4.2, 6.4, 4.8, 5.8, 4.4, 6.2, 4.9, 5.3];
    for (let i = 0; i < tentHeights.length; i++) {
      const sx = -18 + i * 4.5;
      skylineGeos.push(boxAt(3.8, tentHeights[i], 2.4, sx, tentHeights[i] / 2, -11.5));
      skylineGeos.push(boxAt(3.8, tentHeights[i] * 0.85, 2.4, sx, tentHeights[i] * 0.425, 15.2));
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
    emit(metalGeos, 0x242833, 0.012);
    emit(redCanopyGeos, 0xd62e2a, 0.014);
    emit(goldCanopyGeos, 0xf2b52c, 0.014);
    emit(blueCanopyGeos, 0x2368b8, 0.014);
    emit(whiteStripeGeos, 0xf6efe2, 0.012);
    emit(skylineGeos, 0x353c52, 0);

    if (glassGeos.length > 0) {
      const gm = mergeGeometries(glassGeos, false);
      for (const g of glassGeos) g.dispose();
      if (gm) {
        const glassMesh = new THREE.Mesh(
          gm,
          new THREE.MeshBasicMaterial({ color: 0xffe8a6, transparent: true, opacity: 0.72 })
        );
        attachInkOutline(glassMesh, 0.01, 0x0d0e12);
        this.group.add(glassMesh);
      }
    }

    if (lanternAccGeos.length > 0) {
      const lm = mergeGeometries(lanternAccGeos, false);
      for (const g of lanternAccGeos) g.dispose();
      if (lm) {
        this.group.add(new THREE.Mesh(lm, this.lampionRedMat));
      }
    }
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

      // Glowing festival banner on each Gapura
      const bannerMat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture('PASAR MALAM', 'KEYSTRIKE STREET FEST', '#2a0f18', '#fff5de', '#f6c43c'),
      });
      this.stallSignMats.push(bannerMat);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 5.4), bannerMat);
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

  /** Animated colorful Indonesian Bajaj & Tukang Bakso / Es Keliling cruising outer Pasar Malam lane! */
  private buildPassingVehicles(): void {
    // 1. Classic Iconic Orange-Blue Indonesian Bajaj!
    const bajaj = new THREE.Group();
    const bajajBody = mergeGeometries(
      [
        boxAt(1.05, 0.72, 1.48, 0, 0.62, -0.05),
        boxAt(0.95, 0.62, 0.54, 0, 0.58, 0.88),
        boxAt(0.98, 0.14, 1.45, 0, 1.56, -0.05),
      ],
      false
    )!;
    const bajajDark = mergeGeometries(
      [
        cylAt(0.24, 0.24, 0.16, 9, 0, 0.24, 0.92, 0, 0, Math.PI / 2),
        cylAt(0.24, 0.24, 0.16, 9, -0.52, 0.24, -0.55, 0, 0, Math.PI / 2),
        cylAt(0.24, 0.24, 0.16, 9, 0.52, 0.24, -0.55, 0, 0, Math.PI / 2),
        boxAt(0.08, 0.68, 0.08, -0.44, 1.22, 0.58),
        boxAt(0.08, 0.68, 0.08, 0.44, 1.22, 0.58),
        boxAt(0.08, 0.68, 0.08, -0.44, 1.22, -0.68),
        boxAt(0.08, 0.68, 0.08, 0.44, 1.22, -0.68),
      ],
      false
    )!;
    const bMesh = new THREE.Mesh(bajajBody, createToonMaterial({ color: 0xef5a24 }));
    attachInkOutline(bMesh, 0.016, 0x0d0e12);
    const dMesh = new THREE.Mesh(bajajDark, createToonMaterial({ color: 0x1d2029 }));
    attachInkOutline(dMesh, 0.014, 0x0d0e12);
    const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), this.wheelBulbMat);
    headlamp.position.set(0, 0.72, 1.18);
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 1.48), this.lampionGoldMat);
    roofStripe.position.set(0, 1.64, -0.05);
    bajaj.add(bMesh, dMesh, headlamp, roofStripe);
    bajaj.rotation.y = Math.PI / 2;
    bajaj.position.set(-16, 0, 4.35);
    this.group.add(bajaj);
    this.vehicles.push({ group: bajaj, dir: 1, laneZ: 4.35, speed: 3.6, x: -16, phase: 0.4 });

    // 2. Colorful Lit-Up Odong-Odong Mini-Train Cart cruising opposite lane!
    const odong = new THREE.Group();
    const oBase = mergeGeometries(
      [
        boxAt(0.95, 0.52, 2.2, 0, 0.52, 0),
        boxAt(0.98, 0.12, 2.28, 0, 1.62, 0),
      ],
      false
    )!;
    const oTrim = mergeGeometries(
      [
        cylAt(0.22, 0.22, 0.14, 8, -0.48, 0.22, 0.75, 0, 0, Math.PI / 2),
        cylAt(0.22, 0.22, 0.14, 8, 0.48, 0.22, 0.75, 0, 0, Math.PI / 2),
        cylAt(0.22, 0.22, 0.14, 8, -0.48, 0.22, -0.75, 0, 0, Math.PI / 2),
        cylAt(0.22, 0.22, 0.14, 8, 0.48, 0.22, -0.75, 0, 0, Math.PI / 2),
        boxAt(0.08, 0.9, 0.08, -0.44, 1.15, 0.98),
        boxAt(0.08, 0.9, 0.08, 0.44, 1.15, 0.98),
        boxAt(0.08, 0.9, 0.08, -0.44, 1.15, -0.98),
        boxAt(0.08, 0.9, 0.08, 0.44, 1.15, -0.98),
      ],
      false
    )!;
    const obMesh = new THREE.Mesh(oBase, createToonMaterial({ color: 0x2299e8 }));
    attachInkOutline(obMesh, 0.016, 0x0d0e12);
    const otMesh = new THREE.Mesh(oTrim, createToonMaterial({ color: 0xf5c438 }));
    attachInkOutline(otMesh, 0.014, 0x0d0e12);
    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 2.3), this.neonCyanMat);
    neonBar.position.set(0, 1.7, 0);
    odong.add(obMesh, otMesh, neonBar);
    odong.rotation.y = -Math.PI / 2;
    odong.position.set(16, 0, 5.25);
    this.group.add(odong);
    this.vehicles.push({ group: odong, dir: -1, laneZ: 5.25, speed: 3.1, x: 16, phase: 2.1 });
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

    // 6. Cruising Bajaj & Odong-Odong along outer lane
    for (const v of this.vehicles) {
      v.x += v.dir * v.speed * dt;
      if (v.dir === 1 && v.x > 21) v.x = -21;
      else if (v.dir === -1 && v.x < -21) v.x = 21;
      v.group.position.x = v.x;
      v.group.position.y = Math.abs(Math.sin(this.elapsed * 14 + v.phase)) * 0.022;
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
