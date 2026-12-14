import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TimeOfDay } from '../data/stages';
import { createShopSignTexture } from './textures';
import { attachInkOutline, createToonMaterial } from './toon';

export interface RukoShutterHandle {
  obj: THREE.Object3D;
  baseZ: number;
  x: number;
  rattleEnergy: number;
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

function cn(
  r: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.BufferGeometry {
  const g = prep(new THREE.ConeGeometry(r, h, seg));
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

/** Creates a crisp vertical Indonesian blade neon sign texture (e.g. BENGKEL / FOTOCOPY / PULSA). */
function createVerticalBladeTexture(
  lines: string[],
  bg: string,
  accent: string,
  txt: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#0c0d12';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = accent;
  ctx.fillRect(12, 12, c.width - 24, 18);
  ctx.fillRect(12, c.height - 30, c.width - 24, 18);

  ctx.fillStyle = txt;
  ctx.font = '800 32px "Chakra Petch", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = 74;
  const step = (c.height - 148) / Math.max(1, lines.length - 1);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], c.width / 2, lines.length === 1 ? c.height / 2 : startY + i * step);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates an iconic 3-stripe Indonesian Minimarket fascia texture (red-blue-yellow horizontal band!). */
function createMinimarketFasciaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f4fa8';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = '#e02828';
  ctx.fillRect(0, 48, 512, 50);
  ctx.fillStyle = '#f5c22c';
  ctx.fillRect(0, 98, 512, 46);

  ctx.strokeStyle = '#0d0e12';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 136);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0d0e12';
  ctx.lineWidth = 7;
  ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('MAKMUR MART', 256, 56);
  ctx.fillText('MAKMUR MART', 256, 56);

  ctx.fillStyle = '#151822';
  ctx.font = '800 22px "Space Grotesk", sans-serif';
  ctx.fillText('MINIMARKET • KELONTONG • 24 JAM', 256, 120);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates a classic red-white-blue helical Barber Pole texture for Pangkas Rambut! */
function createBarberPoleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(0, 0, 128, 128);
  ctx.lineWidth = 18;
  for (let i = -2; i < 6; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#d92828' : '#1b58b8';
    ctx.beginPath();
    ctx.moveTo(i * 44 - 40, 0);
    ctx.lineTo(i * 44 + 88, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * Authentic Indonesian "WARTEG BAHARI" Banner Texture!
 * Iconic bright yellow & emerald-green block design with bold red-white-outlined lettering,
 * classic left oval emblem badge ("WB"), vibrant red/green trim bars & "WARTEG MODERN • BUKA 24 JAM".
 */
function createWartegBahariBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // Bright signature yellow-to-warm-gold top body + emerald green bottom strip
  const bg = ctx.createLinearGradient(0, 0, 0, 102);
  bg.addColorStop(0, '#fff029');
  bg.addColorStop(1, '#f7d117');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 102);

  // Top crimson & emerald accent ribbons
  ctx.fillStyle = '#0d9944';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillStyle = '#d92020';
  ctx.fillRect(0, 12, 512, 6);

  // Subtle decorative green-yellow diagonal speed swoosh on left/right
  ctx.fillStyle = '#0f9e48';
  ctx.beginPath();
  ctx.moveTo(0, 102);
  ctx.lineTo(512, 102);
  ctx.lineTo(512, 144);
  ctx.lineTo(0, 144);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d92020';
  ctx.fillRect(0, 98, 512, 5);

  // Outer crisp comic ink border
  ctx.strokeStyle = '#0d0e12';
  ctx.lineWidth = 7;
  ctx.strokeRect(3.5, 3.5, 505, 137);

  // Iconic oval emblem badge on left ("WB" Warteg Bahari crest!)
  ctx.save();
  ctx.translate(60, 58);
  ctx.fillStyle = '#0d9944';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#d92020';
  ctx.beginPath();
  ctx.ellipse(0, 0, 35, 23, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff029';
  ctx.font = '900 28px "Chakra Petch", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WB', 0, 2);
  ctx.restore();

  // Small stylized "WARTEG" green ribbon label above main title + iconic bold RED "WARTEG BAHARI"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('WARTEG BAHARI', 292, 56);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0b5c28';
  ctx.strokeText('WARTEG BAHARI', 292, 56);
  ctx.fillStyle = '#e01b1b';
  ctx.fillText('WARTEG BAHARI', 292, 56);

  // Crisp slogan on bottom emerald green band
  ctx.fillStyle = '#fff9d6';
  ctx.font = '800 19px "Space Grotesk", sans-serif';
  ctx.fillText('WARTEG MODERN • NASI RAMES • OREK TEMPE • 24 JAM', 256, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Bespoke Authentic Indonesian "Gang Ruko" Architecture Builder!
 * Replaces generic template cubes with 10 uniquely designed real-world Indonesian shophouses
 * across North & South sides, complete with rattling rolling doors, spandek canopies, AC units,
 * rooftop orange toren air tanks, Makmur Mart 3-stripe minimarket, Bengkel tire stacks,
 * Gerobak Bakmi, Warteg glass showcase, Cyber Warnet LED strips, rotating Barber Pole,
 * Pos Ronda genteng roof, PLN concrete utility poles, coiled cables & distant skyline!
 */
export class StreetRukoEnv {
  public readonly group = new THREE.Group();
  public readonly shutters: RukoShutterHandle[] = [];
  public readonly signMats: THREE.MeshBasicMaterial[] = [];

  private readonly warmGlowMat: THREE.MeshBasicMaterial;
  private readonly coolGlowMat: THREE.MeshBasicMaterial;
  private readonly neonCyanMat: THREE.MeshBasicMaterial;
  private readonly neonPinkMat: THREE.MeshBasicMaterial;
  private readonly lanternRedMat: THREE.MeshBasicMaterial;
  private readonly skylineWinMat: THREE.MeshBasicMaterial;
  private barberPoleMesh: THREE.Mesh | null = null;

  constructor(warmGlowMat: THREE.MeshBasicMaterial) {
    this.warmGlowMat = warmGlowMat;
    this.coolGlowMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
    this.neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x38ecff });
    this.neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff48a8 });
    this.lanternRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
    this.skylineWinMat = new THREE.MeshBasicMaterial({ color: 0xffd982 });

    this.buildAllRuko();
    this.buildPolesCablesAndSkyline();
  }

  private buildAllRuko(): void {
    // Palette-grouped geometry buckets -> ultra-low draw calls (~16 merged meshes for 10 detailed shops!)
    const buckets: Record<string, THREE.BufferGeometry[]> = {
      creamWall: [],
      sageWall: [],
      concreteGrey: [],
      ochreWall: [],
      terracottaWall: [],
      slateWall: [],
      tealTile: [],
      yellowWall: [],
      darkMetal: [],
      silverMetal: [],
      wood: [],
      redAccent: [],
      blueAccent: [],
      greenAccent: [],
      orangeToren: [],
      whiteTrim: [],
      glassDark: [],
      warmGlow: [],
      coolGlow: [],
      neonCyan: [],
      neonPink: [],
      lanternRed: [],
    };

    const addBox = (
      key: keyof typeof buckets,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0
    ) => buckets[key].push(bx(w, h, d, x, y, z, rx, ry, rz));

    const addCyl = (
      key: keyof typeof buckets,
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
    ) => buckets[key].push(cy(rt, rb, h, seg, x, y, z, rx, ry, rz));

    const addAcUnit = (x: number, y: number, z: number, facing: 1 | -1) => {
      addBox('whiteTrim', 0.72, 0.48, 0.28, x, y, z);
      addCyl('darkMetal', 0.17, 0.17, 0.05, 10, x - 0.1, y, z + facing * 0.14, Math.PI / 2);
      addBox('darkMetal', 0.06, 0.04, 0.34, x - 0.26, y - 0.26, z - facing * 0.02);
      addBox('darkMetal', 0.06, 0.04, 0.34, x + 0.26, y - 0.26, z - facing * 0.02);
    };

    const addTorenAir = (x: number, roofY: number, z: number) => {
      // Iconic Indonesian orange rooftop water tank on steel tripod stand!
      addBox('darkMetal', 0.06, 0.75, 0.06, x - 0.42, roofY + 0.37, z - 0.42);
      addBox('darkMetal', 0.06, 0.75, 0.06, x + 0.42, roofY + 0.37, z - 0.42);
      addBox('darkMetal', 0.06, 0.75, 0.06, x - 0.42, roofY + 0.37, z + 0.42);
      addBox('darkMetal', 0.06, 0.75, 0.06, x + 0.42, roofY + 0.37, z + 0.42);
      addBox('darkMetal', 0.96, 0.08, 0.96, x, roofY + 0.74, z);
      addCyl('orangeToren', 0.56, 0.58, 1.18, 12, x, roofY + 1.36, z);
      addCyl('orangeToren', 0.38, 0.56, 0.22, 12, x, roofY + 2.04, z);
      addCyl('darkMetal', 0.22, 0.22, 0.12, 10, x, roofY + 2.18, z);
    };

    const addRattlingShutter = (
      name: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      colorHex: number
    ) => {
      const slats: THREE.BufferGeometry[] = [];
      slats.push(bx(w, h, 0.07, 0, 0, 0));
      const slatCount = Math.max(4, Math.floor(h / 0.22));
      for (let i = 0; i < slatCount; i++) {
        const sy = -h / 2 + (i + 0.5) * (h / slatCount);
        slats.push(bx(w + 0.02, 0.045, 0.11, 0, sy, 0));
      }
      const merged = mergeGeometries(slats, false)!;
      for (const s of slats) s.dispose();
      const mesh = new THREE.Mesh(merged, createToonMaterial({ color: colorHex }));
      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      attachInkOutline(mesh, 0.015, 0x0d0e12);
      this.group.add(mesh);
      this.shutters.push({ obj: mesh, baseZ: z, x, rattleEnergy: 0 });
    };

    const addSignBox = (
      title: string,
      sub: string,
      bg: string,
      txt: string,
      acc: string,
      w: number,
      h: number,
      x: number,
      y: number,
      z: number,
      ry = 0
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        map: createShopSignTexture(title, sub, bg, txt, acc),
      });
      this.signMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      attachInkOutline(mesh, 0.015, 0x0d0e12);
      this.group.add(mesh);
    };

    const addBladeSign = (
      lines: string[],
      bg: string,
      acc: string,
      txt: string,
      x: number,
      y: number,
      z: number
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        map: createVerticalBladeTexture(lines, bg, acc, txt),
      });
      this.signMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.72), mat);
      mesh.position.set(x, y, z);
      attachInkOutline(mesh, 0.014, 0x0d0e12);
      this.group.add(mesh);
      // Mounting brackets to facade
      addBox('darkMetal', 0.08, 0.08, 0.55, x, y + 0.65, z - 0.5);
      addBox('darkMetal', 0.08, 0.08, 0.55, x, y - 0.65, z - 0.5);
    };

    const y0 = 0.2; // sidewalk surface elevation

    // =========================================================================
    // NORTH SIDE (Facing +Z toward fighters — 5 DISTINCT BESPOKE RUKO!)
    // =========================================================================

    // 1. WARKOP 24 JAM "BERKAH" (x = -10.8, h = 7.4m, sage-green & cream Indomie/Kopi ruko)
    {
      const x = -10.8;
      // Main 2-story shell
      addBox('sageWall', 5.3, 7.2, 4.4, x, y0 + 3.6, -6.5);
      // Lower cream ceramic tiled storefront wainscoting
      addBox('creamWall', 5.34, 3.25, 0.24, x, y0 + 1.62, -4.34);
      // Warm open warkop serving recess + glowing back interior
      addBox('warmGlow', 3.45, 2.35, 0.14, x - 0.1, y0 + 1.48, -4.32);
      // Wooden warkop counter + stacked colorful Indomie boxes + red/gold thermoses!
      addBox('wood', 3.55, 0.96, 0.72, x - 0.1, y0 + 0.48, -3.96);
      addBox('whiteTrim', 3.62, 0.08, 0.8, x - 0.1, y0 + 0.98, -3.96);
      // Glass Indomie & goregan showcase on left of counter
      addBox('coolGlow', 1.15, 0.76, 0.44, x - 1.15, y0 + 1.4, -3.96);
      addBox('silverMetal', 1.2, 0.06, 0.48, x - 1.15, y0 + 1.8, -3.96);
      addBox('redAccent', 0.34, 0.26, 0.28, x - 1.38, y0 + 1.22, -3.94);
      addBox('yellowWall', 0.34, 0.26, 0.28, x - 0.92, y0 + 1.22, -3.94);
      // Vintage coffee thermos + snack jar on counter
      addCyl('redAccent', 0.08, 0.08, 0.34, 8, x + 0.65, y0 + 1.18, -3.92);
      addCyl('creamWall', 0.11, 0.11, 0.28, 8, x + 1.02, y0 + 1.15, -3.92);
      // Hanging colorful coffee sachet strip along canopy front
      for (let k = 0; k < 5; k++) {
        addBox(
          k % 2 === 0 ? 'redAccent' : 'yellowWall',
          0.14,
          0.42,
          0.04,
          x + 0.2 + k * 0.24,
          y0 + 2.36,
          -3.68
        );
      }
      // Side folded green rolling shutter (rattles on big hits!)
      addRattlingShutter('Shutter_Warkop', x + 2.02, y0 + 1.5, -4.25, 1.05, 2.75, 0x266341);
      // Slanted corrugated green spandek canopy supported by thin steel posts
      addBox('greenAccent', 5.25, 0.14, 1.65, x, y0 + 3.22, -3.65, 0.18);
      addBox('whiteTrim', 5.25, 0.2, 0.09, x, y0 + 2.98, -2.86);
      addCyl('darkMetal', 0.045, 0.045, 2.98, 6, x - 2.45, y0 + 1.49, -2.92);
      addCyl('darkMetal', 0.045, 0.045, 2.98, 6, x + 2.45, y0 + 1.49, -2.92);
      // 2nd floor recessed balcony + dark iron railing + windows + hanging laundry!
      addBox('creamWall', 5.36, 0.24, 0.85, x, y0 + 4.18, -4.12);
      addBox('darkMetal', 5.1, 0.07, 0.07, x, y0 + 5.02, -3.76);
      for (let rx = -2.3; rx <= 2.31; rx += 0.46) {
        addBox('darkMetal', 0.04, 0.84, 0.04, x + rx, y0 + 4.62, -3.76);
      }
      addBox('warmGlow', 1.45, 1.5, 0.14, x - 1.1, y0 + 5.25, -4.32);
      addBox('glassDark', 1.45, 1.5, 0.14, x + 1.05, y0 + 5.25, -4.32);
      addBox('whiteTrim', 1.56, 0.09, 0.18, x - 1.1, y0 + 6.02, -4.3);
      addBox('whiteTrim', 1.56, 0.09, 0.18, x + 1.05, y0 + 6.02, -4.3);
      // Hanging shirts on 2nd-floor balcony wire
      addBox('blueAccent', 0.42, 0.56, 0.06, x - 0.15, y0 + 5.15, -3.86);
      addBox('redAccent', 0.38, 0.52, 0.06, x + 0.36, y0 + 5.12, -3.86);
      addAcUnit(x + 2.08, y0 + 4.95, -4.12, 1);
      // Roof parapet cornice
      addBox('creamWall', 5.42, 0.34, 4.6, x, y0 + 7.22, -6.5);
      // Authentic horizontal spanduk / backlit Warkop sign
      addSignBox(
        'WARKOP 24 JAM',
        'INDOMIE • KOPI TUBRUK • ES TEH',
        '#143824',
        '#fff5d6',
        '#f2ba34',
        4.15,
        0.92,
        x,
        y0 + 3.68,
        -3.55
      );
    }

    // 2. BENGKEL MOTOR "JAYA ABADI" (x = -5.4, h = 6.7m, gritty concrete/steel garage + tires & compressor!)
    {
      const x = -5.4;
      addBox('concreteGrey', 5.3, 6.5, 4.4, x, y0 + 3.25, -6.5);
      // Dark weathered garage bay interior + open rattling blue rolling door!
      addBox('darkMetal', 4.35, 3.0, 0.25, x, y0 + 1.5, -4.42);
      addRattlingShutter('Shutter_Bengkel', x, y0 + 2.48, -4.26, 4.2, 1.15, 0x2c4b73);
      // Bright workbench & red oil cabinet visible inside garage
      addBox('warmGlow', 2.4, 1.35, 0.14, x + 0.4, y0 + 1.35, -4.34);
      addBox('redAccent', 1.35, 0.85, 0.55, x - 1.25, y0 + 0.42, -4.08);
      // Stacked black rubber motorcycle tires piled on left front teras!
      for (let ti = 0; ti < 3; ti++) {
        addCyl('darkMetal', 0.36, 0.36, 0.18, 12, x - 2.05, y0 + 0.1 + ti * 0.19, -3.45);
      }
      addCyl('darkMetal', 0.35, 0.35, 0.18, 12, x - 1.58, y0 + 0.36, -3.52, Math.PI / 2, 0.35);
      // Red Pertamina-style oil drum + yellow air compressor tank on right!
      addCyl('redAccent', 0.26, 0.26, 0.84, 10, x + 2.05, y0 + 0.42, -3.48);
      addBox('whiteTrim', 0.54, 0.1, 0.54, x + 2.05, y0 + 0.42, -3.48);
      addCyl('yellowWall', 0.18, 0.18, 0.68, 10, x + 1.48, y0 + 0.32, -3.55, 0, 0, Math.PI / 2);
      addBox('darkMetal', 0.16, 0.22, 0.16, x + 1.48, y0 + 0.56, -3.55);
      // Sloped corrugated metal industrial awning on diagonal dark steel trusses
      addBox('silverMetal', 5.28, 0.12, 1.55, x, y0 + 3.16, -3.68, 0.14);
      addBox('redAccent', 5.28, 0.26, 0.1, x, y0 + 2.98, -2.92);
      addBox('darkMetal', 0.08, 0.08, 1.35, x - 2.35, y0 + 2.86, -3.62, -0.35);
      addBox('darkMetal', 0.08, 0.08, 1.35, x + 2.35, y0 + 2.86, -3.62, -0.35);
      // 2nd floor Indonesian concrete breeze-block vents (roster beton) + window + rusted AC!
      for (let gx = -1.8; gx <= -0.6; gx += 0.4) {
        for (let gy = 0; gy < 3; gy++) {
          addBox('darkMetal', 0.26, 0.26, 0.16, x + gx, y0 + 4.55 + gy * 0.42, -4.28);
        }
      }
      addBox('glassDark', 1.85, 1.32, 0.14, x + 1.05, y0 + 5.05, -4.3);
      addBox('silverMetal', 1.95, 0.1, 0.18, x + 1.05, y0 + 5.75, -4.28);
      addAcUnit(x - 1.95, y0 + 5.9, -4.18, 1);
      addBox('redAccent', 5.36, 0.28, 4.52, x, y0 + 6.56, -6.5);
      // Horizontal garage sign + bold VERTICAL blade sign projecting toward street!
      addSignBox(
        'BENGKEL JAYA',
        'SERVIS • GANTI OLI • TAMBAL BAN',
        '#3a1616',
        '#fff5ea',
        '#e84234',
        3.8,
        0.82,
        x - 0.15,
        y0 + 3.66,
        -3.55
      );
      addBladeSign(['BENG', 'KEL', 'OLI', 'BAN'], '#a61c1c', '#f5c22c', '#ffffff', x + 2.52, y0 + 4.7, -3.72);
    }

    // 3. MAKMUR MART — Iconic Indonesian 3-Stripe Minimarket & Kelontong (x = 0.0, CENTER HERO, 3 stories!)
    {
      const x = 0.0;
      // Tall 3-story modern white/cream concrete shophouse
      addBox('whiteTrim', 5.32, 8.2, 4.5, x, y0 + 4.1, -6.55);
      // Modern dark charcoal vertical architectural fins flanking upper floors
      addBox('slateWall', 0.32, 4.4, 0.38, x - 2.48, y0 + 6.0, -4.28);
      addBox('slateWall', 0.32, 4.4, 0.38, x + 2.48, y0 + 6.0, -4.28);
      addBox('blueAccent', 0.18, 4.4, 0.42, x - 2.15, y0 + 6.0, -4.28);
      addBox('redAccent', 0.18, 4.4, 0.42, x + 2.15, y0 + 6.0, -4.28);
      // Brightly lit wide glass minimarket storefront with visible stocked product shelves inside!
      addBox('coolGlow', 4.65, 2.75, 0.16, x, y0 + 1.48, -4.32);
      // Aluminum door & window mullions
      addBox('silverMetal', 0.08, 2.78, 0.2, x - 0.72, y0 + 1.48, -4.26);
      addBox('silverMetal', 0.08, 2.78, 0.2, x + 0.72, y0 + 1.48, -4.26);
      addBox('silverMetal', 0.08, 2.78, 0.2, x, y0 + 1.48, -4.26);
      addBox('redAccent', 1.38, 0.26, 0.06, x, y0 + 1.45, -4.22); // door push stripe
      // Colorful interior aisle shelf silhouettes behind left & right storefront glass
      for (const sx of [-1.55, 1.55]) {
        for (let row = 0; row < 3; row++) {
          addBox(
            row === 0 ? 'redAccent' : row === 1 ? 'yellowWall' : 'blueAccent',
            1.15,
            0.22,
            0.12,
            x + sx,
            y0 + 0.72 + row * 0.56,
            -4.24
          );
        }
      }
      // Authentic outside Indonesian minimarket props:
      // Red/white ice-cream chest freezer on left teras
      addBox('whiteTrim', 1.05, 0.78, 0.58, x - 1.75, y0 + 0.39, -3.78);
      addBox('redAccent', 1.08, 0.22, 0.6, x - 1.75, y0 + 0.62, -3.78);
      addBox('coolGlow', 0.96, 0.06, 0.5, x - 1.75, y0 + 0.8, -3.78);
      // Blue Aqua gallon rack & green 3kg LPG gas cage on right teras!
      addBox('darkMetal', 1.15, 0.06, 0.44, x + 1.78, y0 + 0.04, -3.82);
      for (let g = 0; g < 3; g++) {
        addCyl('blueAccent', 0.13, 0.13, 0.38, 8, x + 1.44 + g * 0.32, y0 + 0.24, -3.82);
        addCyl('greenAccent', 0.13, 0.13, 0.26, 8, x + 1.44 + g * 0.32, y0 + 0.62, -3.82);
      }
      // Iconic 3-Stripe Minimarket Fascia Canopy (Red/Blue/Yellow!)
      const fasciaMat = new THREE.MeshBasicMaterial({ map: createMinimarketFasciaTexture() });
      this.signMats.push(fasciaMat);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(5.28, 1.08, 0.92), fasciaMat);
      fascia.position.set(x, y0 + 3.45, -3.85);
      attachInkOutline(fascia, 0.016, 0x0d0e12);
      this.group.add(fascia);
      // 2nd & 3rd floor modern glass windows + twin AC units
      addBox('glassDark', 3.45, 1.25, 0.14, x, y0 + 5.1, -4.3);
      addBox('warmGlow', 3.45, 1.15, 0.14, x, y0 + 6.9, -4.3);
      addBox('silverMetal', 3.55, 0.08, 0.18, x, y0 + 5.75, -4.28);
      addBox('silverMetal', 3.55, 0.08, 0.18, x, y0 + 7.52, -4.28);
      addAcUnit(x - 1.35, y0 + 4.32, -4.18, 1);
      addAcUnit(x + 1.35, y0 + 4.32, -4.18, 1);
      // Rooftop orange Toren Air water tank!
      addTorenAir(x + 1.15, y0 + 8.2, -5.85);
    }

    // 4. FOTOCOPY & ATK "SINAR JAYA" (x = 5.4, h = 7.1m, ochre/cyan campus copy shop + machines inside!)
    {
      const x = 5.4;
      addBox('ochreWall', 5.3, 6.9, 4.4, x, y0 + 3.45, -6.5);
      // Concrete kaki-lima arcade pillars framing storefront
      addBox('creamWall', 0.42, 3.3, 0.46, x - 2.38, y0 + 1.65, -3.55);
      addBox('creamWall', 0.42, 3.3, 0.46, x + 2.38, y0 + 1.65, -3.55);
      // Bright cool-white fluorescent glass storefront with 2 photocopy machines & paper stacks inside
      addBox('coolGlow', 3.1, 2.55, 0.14, x - 0.55, y0 + 1.42, -4.32);
      // Photocopy machine silhouettes behind glass
      addBox('silverMetal', 0.88, 0.92, 0.52, x - 1.25, y0 + 0.5, -4.08);
      addBox('darkMetal', 0.84, 0.14, 0.48, x - 1.25, y0 + 1.02, -4.08);
      addBox('whiteTrim', 0.55, 0.58, 0.42, x - 0.25, y0 + 0.34, -4.08); // HVS paper box stack
      // Half-raised steel rolling shutter on right bay (rattles!)
      addRattlingShutter('Shutter_Fotocopy', x + 1.55, y0 + 1.52, -4.26, 1.25, 2.7, 0x6f7b8a);
      // Curved-feel bright blue-yellow polycarbonate awning
      addBox('blueAccent', 5.26, 0.14, 1.38, x, y0 + 3.2, -3.72, 0.22);
      addBox('yellowWall', 5.26, 0.22, 0.1, x, y0 + 2.98, -3.02);
      // 2nd floor tall grid aluminum windows + rooftop parapet + TV antenna
      for (const wx of [-1.25, 0.0, 1.25]) {
        addBox('glassDark', 0.96, 1.48, 0.14, x + wx, y0 + 5.25, -4.3);
        addBox('whiteTrim', 1.04, 0.08, 0.18, x + wx, y0 + 6.02, -4.28);
      }
      addAcUnit(x - 1.85, y0 + 4.3, -4.18, 1);
      addBox('blueAccent', 5.36, 0.3, 4.5, x, y0 + 6.95, -6.5);
      // Rooftop TV antenna mast
      addCyl('silverMetal', 0.035, 0.035, 1.8, 6, x + 1.4, y0 + 7.9, -5.2);
      addBox('silverMetal', 0.95, 0.04, 0.04, x + 1.4, y0 + 8.55, -5.2);
      addBox('silverMetal', 0.65, 0.04, 0.04, x + 1.4, y0 + 8.25, -5.2);
      // Main sign + vertical projecting cyan/yellow blade sign!
      addSignBox(
        'FOTOCOPY & ATK',
        'PRINT WARNA • JILID • LAMINATING',
        '#142b47',
        '#fff9e6',
        '#46c4e8',
        3.95,
        0.84,
        x - 0.1,
        y0 + 3.68,
        -3.62
      );
      addBladeSign(['FOTO', 'COPY', 'ATK', '24H'], '#184b8c', '#f5c22c', '#ffffff', x + 2.48, y0 + 4.95, -3.72);
    }

    // 5. BAKMI & MARTABAK "KO ACIANG" (x = 10.8, h = 7.6m, heritage Pecinan shophouse + Gerobak Bakmi!)
    {
      const x = 10.8;
      addBox('terracottaWall', 5.3, 7.4, 4.4, x, y0 + 3.7, -6.5);
      // Warm glowing dining interior + rattling burgundy shutter
      addBox('warmGlow', 3.4, 2.55, 0.14, x - 0.55, y0 + 1.45, -4.32);
      addRattlingShutter('Shutter_Bakmi', x + 1.75, y0 + 1.5, -4.26, 1.15, 2.7, 0x6b2024);
      // Authentic wheeled wooden & glass GEROBAK BAKMI parked right under the awning!
      const gx = x - 0.65;
      const gz = -3.45;
      addBox('wood', 1.72, 0.95, 0.78, gx, y0 + 0.68, gz);
      addBox('redAccent', 1.76, 0.22, 0.82, gx, y0 + 0.34, gz);
      addBox('coolGlow', 0.96, 0.78, 0.56, gx - 0.28, y0 + 1.54, gz); // lit glass noodle display
      addBox('wood', 1.02, 0.08, 0.62, gx - 0.28, y0 + 1.96, gz);
      addCyl('silverMetal', 0.22, 0.2, 0.34, 10, gx + 0.48, y0 + 1.32, gz); // broth cauldron
      addCyl('darkMetal', 0.26, 0.26, 0.1, 10, gx - 0.62, y0 + 0.26, gz + 0.42, Math.PI / 2);
      addCyl('darkMetal', 0.26, 0.26, 0.1, 10, gx + 0.62, y0 + 0.26, gz + 0.42, Math.PI / 2);
      // Pitched red clay tile eaves overhang (genteng!) + glowing hanging red lanterns!
      addBox('redAccent', 5.4, 0.22, 1.55, x, y0 + 3.26, -3.65, 0.28);
      addBox('creamWall', 5.4, 0.16, 0.12, x, y0 + 3.02, -2.92);
      for (const lx of [-1.75, 0.0, 1.75]) {
        addCyl('lanternRed', 0.18, 0.18, 0.34, 10, x + lx, y0 + 2.66, -3.02);
        addBox('darkMetal', 0.06, 0.16, 0.06, x + lx, y0 + 2.9, -3.02);
      }
      // 2nd floor heritage wooden louvered shutters (jendela krepyak) + classic cornice
      for (const wx of [-1.35, 1.35]) {
        addBox('warmGlow', 1.15, 1.55, 0.14, x + wx, y0 + 5.2, -4.3);
        addBox('greenAccent', 0.42, 1.55, 0.1, x + wx - 0.76, y0 + 5.2, -4.24);
        addBox('greenAccent', 0.42, 1.55, 0.1, x + wx + 0.76, y0 + 5.2, -4.24);
      }
      addBox('creamWall', 5.45, 0.38, 4.65, x, y0 + 7.45, -6.5);
      addSignBox(
        'BAKMI KO ACIANG',
        'BAKMI AYAM • PANGSIT • BUKA MALAM',
        '#401414',
        '#ffefd4',
        '#f2b538',
        4.1,
        0.9,
        x,
        y0 + 3.74,
        -3.55
      );
    }

    // =========================================================================
    // SOUTH SIDE (Facing -Z toward fighters — visible in 360° Studio & KO Replay!)
    // =========================================================================

    // 6. POS RONDA RT 04 (x = -13.2, traditional Javanese genteng pitched roof!)
    {
      const x = -13.2;
      const z = 8.4;
      for (const px of [-1.45, 1.45]) {
        for (const pz of [-1.15, 1.15]) {
          addBox('wood', 0.16, 2.75, 0.16, x + px, y0 + 1.37, z + pz);
        }
      }
      addBox('creamWall', 3.1, 0.92, 0.16, x, y0 + 0.46, z + 1.15);
      addBox('creamWall', 0.16, 0.92, 2.3, x - 1.45, y0 + 0.46, z);
      addBox('creamWall', 0.16, 0.92, 2.3, x + 1.45, y0 + 0.46, z);
      // Pitched terracotta genteng limasan roof!
      buckets.redAccent.push(cn(2.45, 1.35, 4, x, y0 + 3.42, z, 0, Math.PI / 4));
      addBox('warmGlow', 0.24, 0.24, 0.24, x, y0 + 2.56, z);
    }

    // 7. WARTEG BAHARI (x = -8.1, iconic yellow-green Indonesian Warteg Bahari + angled glass food showcase!)
    {
      const x = -8.1;
      addBox('tealTile', 5.28, 6.7, 4.2, x, y0 + 3.35, 10.65);
      addBox('whiteTrim', 5.32, 2.9, 0.22, x, y0 + 1.45, 8.62);
      addBox('greenAccent', 5.34, 0.42, 0.24, x, y0 + 0.22, 8.6);
      addBox('warmGlow', 3.6, 2.3, 0.14, x, y0 + 1.45, 8.56);
      // Iconic angled Warteg glass etalase brimming with colorful tray dishes!
      addBox('wood', 2.4, 0.92, 0.68, x - 0.45, y0 + 0.46, 8.18);
      addBox('coolGlow', 2.32, 0.84, 0.56, x - 0.45, y0 + 1.34, 8.18);
      addBox('silverMetal', 2.38, 0.08, 0.6, x - 0.45, y0 + 1.78, 8.18);
      addBox('redAccent', 0.56, 0.14, 0.34, x - 1.1, y0 + 1.14, 8.15);
      addBox('yellowWall', 0.56, 0.14, 0.34, x - 0.45, y0 + 1.14, 8.15);
      addBox('greenAccent', 0.56, 0.14, 0.34, x + 0.2, y0 + 1.14, 8.15);
      addRattlingShutter('Shutter_Warteg', x + 1.88, y0 + 1.48, 8.52, 1.15, 2.65, 0x148c46);
      // Authentic green-and-yellow striped Warteg Bahari awning!
      for (let i = 0; i < 6; i++) {
        addBox(
          i % 2 === 0 ? 'greenAccent' : 'yellowWall',
          0.86,
          0.14,
          1.45,
          x - 2.15 + i * 0.86,
          y0 + 3.16,
          7.95,
          -0.2
        );
      }
      addBox('glassDark', 1.6, 1.4, 0.14, x - 1.1, y0 + 5.05, 8.54);
      addBox('warmGlow', 1.6, 1.4, 0.14, x + 1.1, y0 + 5.05, 8.54);
      addAcUnit(x, y0 + 4.35, 8.42, -1);
      // Authentic Warteg Kharisma Bahari bright yellow/green/red spanduk banner!
      const wbMat = new THREE.MeshBasicMaterial({ map: createWartegBahariBannerTexture() });
      this.signMats.push(wbMat);
      const wbSign = new THREE.Mesh(new THREE.BoxGeometry(4.65, 1.05, 0.18), wbMat);
      wbSign.position.set(x, y0 + 3.74, 7.82);
      wbSign.rotation.y = Math.PI;
      attachInkOutline(wbSign, 0.015, 0x0d0e12);
      this.group.add(wbSign);
    }

    // 8. WARNET & GAMING 24 JAM (x = -2.7, dark cyber facade + glowing cyan/pink RGB LED strips!)
    {
      const x = -2.7;
      addBox('slateWall', 5.28, 7.5, 4.2, x, y0 + 3.75, 10.65);
      addBox('glassDark', 4.35, 2.75, 0.16, x, y0 + 1.48, 8.56);
      // Glowing cyan & magenta RGB LED border trim around Warnet entrance!
      addBox('neonCyan', 4.5, 0.1, 0.12, x, y0 + 2.9, 8.48);
      addBox('neonPink', 0.1, 2.85, 0.12, x - 2.22, y0 + 1.48, 8.48);
      addBox('neonPink', 0.1, 2.85, 0.12, x + 2.22, y0 + 1.48, 8.48);
      // Glowing monitor silhouettes visible inside window
      for (const mx of [-1.35, -0.45, 0.45, 1.35]) {
        addBox('neonCyan', 0.56, 0.36, 0.08, x + mx, y0 + 1.25, 8.48);
      }
      addBox('darkMetal', 5.28, 0.18, 1.28, x, y0 + 3.16, 8.0, -0.14);
      addBox('neonCyan', 5.28, 0.08, 0.1, x, y0 + 3.04, 7.36);
      // 2nd floor tinted cyber windows + twin AC stack + rooftop water tank
      addBox('glassDark', 3.7, 1.45, 0.14, x, y0 + 5.3, 8.54);
      addAcUnit(x - 1.5, y0 + 4.35, 8.42, -1);
      addAcUnit(x + 1.5, y0 + 4.35, 8.42, -1);
      addTorenAir(x - 1.1, y0 + 7.5, 10.0);
      addSignBox(
        'WARNET 24 JAM',
        'GAMING PC • HIGH SPEED • PRINT',
        '#121933',
        '#f4f9ff',
        '#38ecff',
        4.15,
        0.88,
        x,
        y0 + 3.68,
        7.85,
        Math.PI
      );
    }

    // 9. PANGKAS RAMBUT "GARUT ASLI" (x = 2.7, cream/red barbershop + ROTATING 3D Barber Pole!)
    {
      const x = 2.7;
      addBox('creamWall', 5.28, 6.9, 4.2, x, y0 + 3.45, 10.65);
      addBox('redAccent', 5.32, 0.45, 0.22, x, y0 + 0.25, 8.58);
      addBox('warmGlow', 3.65, 2.55, 0.14, x, y0 + 1.52, 8.56);
      // Striped red-white barbershop awning
      for (let i = 0; i < 6; i++) {
        addBox(
          i % 2 === 0 ? 'redAccent' : 'whiteTrim',
          0.86,
          0.14,
          1.38,
          x - 2.15 + i * 0.86,
          y0 + 3.18,
          7.98,
          -0.2
        );
      }
      // Iconic 3D Rotating Red-White-Blue Barber Pole mounted outside!
      addCyl('silverMetal', 0.12, 0.12, 0.12, 10, x + 2.12, y0 + 2.28, 8.28);
      addCyl('silverMetal', 0.12, 0.12, 0.12, 10, x + 2.12, y0 + 1.32, 8.28);
      const poleMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.86, 14),
        new THREE.MeshBasicMaterial({ map: createBarberPoleTexture() })
      );
      poleMesh.position.set(x + 2.12, y0 + 1.8, 8.28);
      attachInkOutline(poleMesh, 0.01, 0x0d0e12);
      this.group.add(poleMesh);
      this.barberPoleMesh = poleMesh;

      addBox('glassDark', 1.45, 1.42, 0.14, x - 1.05, y0 + 5.1, 8.54);
      addBox('glassDark', 1.45, 1.42, 0.14, x + 1.05, y0 + 5.1, 8.54);
      addBox('redAccent', 5.34, 0.28, 4.35, x, y0 + 6.95, 10.65);
      addSignBox(
        'PANGKAS RAMBUT',
        'ASLI GARUT • FADE • CUKUR RAPI',
        '#3d1616',
        '#fff6eb',
        '#f24e42',
        4.05,
        0.86,
        x,
        y0 + 3.68,
        7.85,
        Math.PI
      );
    }

    // 10. COUNTER PULSA & SERVIS HP (x = 8.1, bright yellow-red Indonesian konter HP!)
    {
      const x = 8.1;
      addBox('yellowWall', 5.28, 7.2, 4.2, x, y0 + 3.6, 10.65);
      addBox('redAccent', 5.32, 0.34, 0.24, x, y0 + 3.12, 8.58);
      addBox('coolGlow', 3.7, 2.5, 0.14, x, y0 + 1.46, 8.56);
      // Glowing angled phone showcase etalase right at front
      addBox('redAccent', 2.6, 0.88, 0.64, x, y0 + 0.44, 8.16);
      addBox('coolGlow', 2.52, 0.46, 0.56, x, y0 + 1.12, 8.16);
      addBox('silverMetal', 2.58, 0.06, 0.6, x, y0 + 1.38, 8.16);
      addBox('redAccent', 5.28, 0.14, 1.35, x, y0 + 3.16, 7.98, -0.18);
      // 2nd floor balcony & window
      addBox('creamWall', 5.34, 0.22, 0.72, x, y0 + 4.25, 8.32);
      addBox('darkMetal', 5.0, 0.06, 0.06, x, y0 + 5.02, 7.98);
      addBox('warmGlow', 2.65, 1.45, 0.14, x, y0 + 5.32, 8.54);
      addAcUnit(x - 1.9, y0 + 5.2, 8.42, -1);
      addSignBox(
        'COUNTER PULSA',
        'KUOTA • TOP UP • SERVIS HP',
        '#8c1818',
        '#fff9e2',
        '#ffd236',
        4.15,
        0.88,
        x,
        y0 + 3.68,
        7.85,
        Math.PI
      );
    }

    // =========================================================================
    // FULL 360° EXTENSION RUKO + EAST & WEST T-JUNCTION BLOCKS (ZERO EMPTY VOID!)
    // =========================================================================

    // 11. NORTH-WEST: APOTEK & KLINIK 24 JAM (x = -16.2) + Corner Ruko (x = -21.6)
    {
      const x = -16.2;
      addBox('whiteTrim', 5.3, 7.6, 4.4, x, y0 + 3.8, -6.5);
      addBox('greenAccent', 5.34, 0.55, 0.24, x, y0 + 3.2, -4.28);
      addBox('coolGlow', 3.9, 2.55, 0.14, x, y0 + 1.48, -4.3);
      addBox('greenAccent', 5.28, 0.14, 1.35, x, y0 + 3.16, -3.72, 0.16);
      // Iconic glowing green pharmacy cross on 2nd floor!
      addBox('greenAccent', 0.95, 0.28, 0.18, x, y0 + 5.35, -4.24);
      addBox('greenAccent', 0.28, 0.95, 0.18, x, y0 + 5.35, -4.24);
      addBox('glassDark', 1.2, 1.3, 0.14, x - 1.55, y0 + 5.35, -4.3);
      addBox('glassDark', 1.2, 1.3, 0.14, x + 1.55, y0 + 5.35, -4.3);
      addSignBox('APOTEK SEHAT 24H', 'OBAT RESEP • VITAMIN • KLINIK', '#0e4a2b', '#ffffff', '#4ce88a', 4.1, 0.86, x, y0 + 3.7, -3.58);
      // Far North-West corner block
      addBox('ochreWall', 5.4, 8.2, 4.6, -21.6, y0 + 4.1, -6.5);
      addBox('warmGlow', 3.2, 1.4, 0.14, -21.6, y0 + 5.4, -4.18);
      addBox('blueAccent', 5.44, 0.32, 4.7, -21.6, y0 + 8.24, -6.5);
    }

    // 12. NORTH-EAST: LAUNDRY KILOAN (x = +16.2) + Corner Ruko (x = +21.6)
    {
      const x = 16.2;
      addBox('blueAccent', 5.3, 7.2, 4.4, x, y0 + 3.6, -6.5);
      addBox('whiteTrim', 5.34, 3.0, 0.22, x, y0 + 1.5, -4.32);
      addBox('coolGlow', 3.6, 2.4, 0.14, x, y0 + 1.45, -4.28);
      // Front-loading washer silhouettes visible through glass!
      for (const wx of [-0.9, 0.0, 0.9]) {
        addBox('whiteTrim', 0.72, 0.86, 0.3, x + wx, y0 + 0.52, -4.16);
        addCyl('glassDark', 0.22, 0.22, 0.08, 10, x + wx, y0 + 0.56, -4.0, Math.PI / 2);
      }
      addBox('yellowWall', 5.26, 0.14, 1.35, x, y0 + 3.16, -3.72, 0.16);
      addBox('glassDark', 3.2, 1.35, 0.14, x, y0 + 5.2, -4.3);
      addAcUnit(x + 1.7, y0 + 4.35, -4.18, 1);
      addSignBox('LAUNDRY KILAT', 'CUCI SETRIKA • 3 JAM SELESAI', '#123866', '#ffffff', '#ffe047', 4.05, 0.86, x, y0 + 3.68, -3.58);
      // Far North-East corner block
      addBox('creamWall', 5.4, 8.6, 4.6, 21.6, y0 + 4.3, -6.5);
      addBox('warmGlow', 3.4, 1.5, 0.14, 21.6, y0 + 5.6, -4.18);
      addTorenAir(21.6, y0 + 8.6, -6.2);
    }

    // 13. SOUTH-WEST: RM PADANG "SEDERHANA" (x = -15.8, behind/beside Pos Ronda!) + Corner Ruko (x = -21.2)
    {
      const x = -15.8;
      addBox('creamWall', 5.3, 7.1, 4.2, x, y0 + 3.55, 10.65);
      addBox('warmGlow', 3.7, 2.45, 0.14, x, y0 + 1.45, 8.54);
      // Iconic Minang Rumah Gadang upturned red-gold roof eaves!
      addBox('redAccent', 5.5, 0.24, 1.55, x, y0 + 3.25, 7.98, -0.25);
      addBox('goldAccent' in buckets ? 'yellowWall' : 'yellowWall', 5.56, 0.16, 0.12, x, y0 + 3.02, 7.26);
      // Upturned Minang twin roof horns on top parapet!
      buckets.redAccent.push(cn(0.85, 1.65, 4, x - 2.1, y0 + 7.65, 10.1, 0, Math.PI / 4, 0.32));
      buckets.redAccent.push(cn(0.85, 1.65, 4, x + 2.1, y0 + 7.65, 10.1, 0, Math.PI / 4, -0.32));
      addBox('yellowWall', 5.38, 0.26, 4.35, x, y0 + 7.1, 10.65);
      addBox('glassDark', 1.5, 1.35, 0.14, x - 1.15, y0 + 5.15, 8.54);
      addBox('warmGlow', 1.5, 1.35, 0.14, x + 1.15, y0 + 5.15, 8.54);
      addSignBox('RM PADANG ASLI', 'RENDANG • AYAM POP • GULAI', '#7a1616', '#fff8de', '#f6c438', 4.2, 0.9, x, y0 + 3.72, 7.82, Math.PI);
      // Far South-West corner block
      addBox('terracottaWall', 5.4, 7.8, 4.4, -21.2, y0 + 3.9, 10.65);
      addBox('warmGlow', 3.1, 1.4, 0.14, -21.2, y0 + 5.2, 8.44);
    }

    // 14. SOUTH-EAST: TOKO BANGUNAN (x = +13.5) + Corner Ruko (x = +19.0)
    {
      const x = 13.5;
      addBox('concreteGrey', 5.3, 6.8, 4.2, x, y0 + 3.4, 10.65);
      addBox('darkMetal', 4.1, 2.65, 0.16, x, y0 + 1.48, 8.56);
      addBox('orangeToren', 5.28, 0.14, 1.38, x, y0 + 3.16, 7.98, -0.16);
      addBox('glassDark', 3.2, 1.35, 0.14, x, y0 + 5.15, 8.54);
      addSignBox('TB MAJU JAYA', 'CAT • SEMEN • ALAT LISTRIK', '#3b2416', '#fff5e0', '#ff8c29', 4.1, 0.86, x, y0 + 3.68, 7.82, Math.PI);
      // Far South-East corner block
      addBox('sageWall', 5.6, 8.0, 4.4, 19.0, y0 + 4.0, 10.65);
      addBox('warmGlow', 3.2, 1.4, 0.14, 19.0, y0 + 5.3, 8.44);
    }

    // 15. EAST & WEST T-JUNCTION CROSS-STREET BUILDINGS + STREET TREES + OVERHEAD JAKARTA JPO SKYBRIDGE!
    // Sits cleanly at x = ±25.5 (just past vehicle wrap at ±22) so rotating 360° NEVER sees an empty sky void!
    const endColors: (keyof typeof buckets)[] = ['creamWall', 'terracottaWall', 'ochreWall', 'sageWall', 'slateWall'];
    for (const side of [-1, 1] as const) {
      const ex = side * 26.2;
      // Continuous cross-street ruko wall spanning z = -14 to +18!
      const zSlots = [-11.5, -5.8, 0.0, 5.8, 11.6];
      zSlots.forEach((ez, idx) => {
        const h = 7.4 + ((idx * 3 + (side > 0 ? 1 : 0)) % 4) * 1.45;
        const col = endColors[(idx + (side > 0 ? 2 : 0)) % endColors.length];
        addBox(col, 4.8, h, 5.5, ex, y0 + h * 0.5, ez);
        // Illuminated windows facing down the alley toward fighters
        const faceX = ex - side * 2.42;
        addBox(idx % 2 === 0 ? 'warmGlow' : 'coolGlow', 0.12, 2.2, 3.8, faceX, y0 + 1.5, ez);
        addBox('redAccent', 1.15, 0.16, 5.2, faceX - side * 0.45, y0 + 3.1, ez, 0, 0, side * 0.16);
        addBox(idx % 2 === 1 ? 'warmGlow' : 'glassDark', 0.12, 1.4, 3.6, faceX, y0 + 5.2, ez);
      });

      // Iconic Jakarta JPO (Pedestrian Skybridge) spanning high above both street ends (y = 6.2m, clear of traffic!)
      const jpoX = side * 21.8;
      addBox('silverMetal', 2.2, 0.34, 15.5, jpoX, 6.2, 2.1);
      addBox('blueAccent', 2.35, 1.05, 15.5, jpoX, 6.9, 2.1);
      addBox('silverMetal', 2.4, 0.18, 15.8, jpoX, 8.2, 2.1); // JPO roof
      addBox('concreteGrey', 0.65, 6.2, 0.65, jpoX, 3.1, -3.6); // North support column
      addBox('concreteGrey', 0.65, 6.2, 0.65, jpoX, 3.1, 7.6);  // South support column
      addSignBox(
        side < 0 ? 'HALTE BLOK M' : 'PASAR BARU',
        'JPO PENYEBERANGAN • HATI-HATI',
        '#142c54',
        '#ffffff',
        '#f4c438',
        6.8,
        0.92,
        jpoX - side * 1.24,
        7.0,
        2.1,
        side < 0 ? Math.PI / 2 : -Math.PI / 2
      );

      // Lush tropical Indonesian Angsana street trees framing the corners
      for (const tz of [-3.1, 7.1]) {
        const tx = side * 18.8;
        addCyl('wood', 0.16, 0.24, 3.2, 7, tx, y0 + 1.6, tz);
        buckets.greenAccent.push(prep(new THREE.SphereGeometry(1.45, 9, 7)).translate(tx, y0 + 3.7, tz));
        buckets.greenAccent.push(prep(new THREE.SphereGeometry(1.1, 8, 6)).translate(tx + side * 0.6, y0 + 3.2, tz + 0.4));
      }
    }

    // Emit merged palette meshes (super low draw calls, crisp cel-shaded outlines!)
    const toonMap: [keyof typeof buckets, number, number][] = [
      ['creamWall', 0xe8dfd0, 0.018],
      ['sageWall', 0x7e9984, 0.018],
      ['concreteGrey', 0x8f8c86, 0.018],
      ['ochreWall', 0xd9b882, 0.018],
      ['terracottaWall', 0xb8664d, 0.018],
      ['slateWall', 0x2c3342, 0.018],
      ['tealTile', 0x2f8f82, 0.018],
      ['yellowWall', 0xebb836, 0.016],
      ['darkMetal', 0x20232b, 0.013],
      ['silverMetal', 0xb4bdc9, 0.012],
      ['wood', 0x8a5832, 0.014],
      ['redAccent', 0xc92c28, 0.014],
      ['blueAccent', 0x2260b0, 0.014],
      ['greenAccent', 0x1e7d46, 0.014],
      ['orangeToren', 0xe86e22, 0.015],
      ['whiteTrim', 0xf3eee3, 0.014],
    ];

    for (const [key, hex, outline] of toonMap) {
      const arr = buckets[key];
      if (arr.length === 0) continue;
      const merged = mergeGeometries(arr, false);
      for (const g of arr) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, createToonMaterial({ color: hex }));
      mesh.receiveShadow = true;
      attachInkOutline(mesh, outline, 0x0d0e12);
      this.group.add(mesh);
    }

    const emitBasic = (key: keyof typeof buckets, mat: THREE.Material) => {
      const arr = buckets[key];
      if (arr.length === 0) return;
      const merged = mergeGeometries(arr, false);
      for (const g of arr) g.dispose();
      if (!merged) return;
      this.group.add(new THREE.Mesh(merged, mat));
    };

    emitBasic('glassDark', new THREE.MeshBasicMaterial({ color: 0x1b2434 }));
    emitBasic('warmGlow', this.warmGlowMat);
    emitBasic('coolGlow', this.coolGlowMat);
    emitBasic('neonCyan', this.neonCyanMat);
    emitBasic('neonPink', this.neonPinkMat);
    emitBasic('lanternRed', this.lanternRedMat);
  }

  private buildPolesCablesAndSkyline(): void {
    const poleGeos: THREE.BufferGeometry[] = [];
    const darkGeos: THREE.BufferGeometry[] = [];
    const lampGlowGeos: THREE.BufferGeometry[] = [];

    // Authentic Indonesian PLN concrete poles + cobra-head streetlamps + transformers!
    for (const px of [-6.35, 6.35]) {
      poleGeos.push(cy(0.11, 0.16, 7.6, 8, px, 3.8, -2.52));
      // Crossbars & ceramic insulators
      darkGeos.push(bx(1.1, 0.08, 0.08, px, 6.85, -2.52));
      darkGeos.push(bx(0.95, 0.07, 0.07, px, 6.35, -2.52));
      // Cylindrical PLN transformer box on left pole
      if (px < 0) {
        poleGeos.push(cy(0.28, 0.28, 0.78, 10, px - 0.34, 5.55, -2.52));
      }
      // Curved streetlamp arm & cobra hood reaching over the street
      darkGeos.push(bx(0.08, 0.08, 1.45, px, 7.12, -1.86, 0.12));
      darkGeos.push(bx(0.36, 0.12, 0.56, px, 7.18, -1.16));
      lampGlowGeos.push(bx(0.26, 0.05, 0.42, px, 7.11, -1.16));
    }

    // Sagging tangled Indonesian PLN overhead power cables spanning the poles
    const cableHeights = [6.85, 6.62, 6.35, 6.18];
    const segs = 14;
    for (let ci = 0; ci < cableHeights.length; ci++) {
      const baseH = cableHeights[ci];
      const zOff = -2.52 + (ci - 1.5) * 0.12;
      for (let i = 0; i < segs; i++) {
        const u0 = -1 + (i / segs) * 2;
        const u1 = -1 + ((i + 1) / segs) * 2;
        const x0 = u0 * 14.5;
        const x1 = u1 * 14.5;
        const y0 = baseH - (1 - u0 * u0) * (0.42 + ci * 0.08);
        const y1 = baseH - (1 - u1 * u1) * (0.42 + ci * 0.08);
        const len = Math.hypot(x1 - x0, y1 - y0);
        darkGeos.push(
          bx(len + 0.02, 0.025, 0.025, (x0 + x1) * 0.5, (y0 + y1) * 0.5, zOff, 0, 0, Math.atan2(y1 - y0, x1 - x0))
        );
      }
    }

    const emit = (geos: THREE.BufferGeometry[], col: number, outline: number) => {
      const m = mergeGeometries(geos, false)!;
      for (const g of geos) g.dispose();
      const mesh = new THREE.Mesh(m, createToonMaterial({ color: col }));
      if (outline > 0) attachInkOutline(mesh, outline, 0x0d0e12);
      this.group.add(mesh);
    };
    emit(poleGeos, 0x9b9890, 0.015);
    emit(darkGeos, 0x1b1e26, 0);

    const lgm = mergeGeometries(lampGlowGeos, false)!;
    for (const g of lampGlowGeos) g.dispose();
    this.group.add(new THREE.Mesh(lgm, this.warmGlowMat));

    // Full 360° Distant Urban Indonesian Skyline Ring (North, South, East & West — ZERO empty horizon!)
    const skyGeos: THREE.BufferGeometry[] = [];
    const winGeos: THREE.BufferGeometry[] = [];
    const heights = [12, 16, 9.5, 19, 13.5, 15, 11, 17.5, 10.5, 14, 16.5, 12.5];
    for (let i = 0; i < heights.length; i++) {
      const sx = -27 + i * 4.9;
      const h = heights[i];
      skyGeos.push(bx(4.2, h, 3.2, sx, h / 2, -16.5));
      skyGeos.push(bx(4.2, h * 0.88, 3.2, sx, h * 0.44, 20.5));
      for (let wy = 4.5; wy < h - 1.5; wy += 2.2) {
        if ((i + Math.floor(wy)) % 2 === 0) {
          winGeos.push(bx(0.55, 0.65, 0.08, sx - 0.8, wy, -14.88));
          winGeos.push(bx(0.55, 0.65, 0.08, sx + 0.8, wy, -14.88));
          winGeos.push(bx(0.55, 0.65, 0.08, sx - 0.8, wy * 0.85, 18.88));
          winGeos.push(bx(0.55, 0.65, 0.08, sx + 0.8, wy * 0.85, 18.88));
        }
      }
    }
    // East & West skyscraper skyline walls behind the T-junction blocks!
    const ewHeights = [14, 18.5, 11.5, 20, 15, 13, 17, 12];
    for (let i = 0; i < ewHeights.length; i++) {
      const sz = -17 + i * 5.2;
      const h = ewHeights[i];
      skyGeos.push(bx(3.6, h, 4.4, -33.5, h / 2, sz));
      skyGeos.push(bx(3.6, h * 0.92, 4.4, 33.5, h * 0.46, sz));
      for (let wy = 5.0; wy < h - 1.5; wy += 2.4) {
        if ((i + Math.floor(wy)) % 2 === 0) {
          winGeos.push(bx(0.08, 0.68, 0.65, -31.65, wy, sz - 0.85));
          winGeos.push(bx(0.08, 0.68, 0.65, -31.65, wy, sz + 0.85));
          winGeos.push(bx(0.08, 0.68, 0.65, 31.65, wy * 0.9, sz - 0.85));
          winGeos.push(bx(0.08, 0.68, 0.65, 31.65, wy * 0.9, sz + 0.85));
        }
      }
    }
    const sm = mergeGeometries(skyGeos, false)!;
    for (const g of skyGeos) g.dispose();
    this.group.add(new THREE.Mesh(sm, createToonMaterial({ color: 0x3b4458 })));

    const wm = mergeGeometries(winGeos, false)!;
    for (const g of winGeos) g.dispose();
    this.group.add(new THREE.Mesh(wm, this.skylineWinMat));
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    const isDark = mode === 'night' || mode === 'dusk';
    this.coolGlowMat.color.setHex(mode === 'night' ? 0xdcf4ff : mode === 'dusk' ? 0xf2f6ff : 0x5c6d80);
    this.neonCyanMat.color.setHex(isDark ? 0x45f5ff : 0x2694b8);
    this.neonPinkMat.color.setHex(isDark ? 0xff4cb8 : 0xb83578);
    this.lanternRedMat.color.setHex(isDark ? 0xff3c2e : 0xc92c24);
    this.skylineWinMat.color.setHex(mode === 'night' ? 0xffe08a : mode === 'dusk' ? 0xf2b96d : 0x495368);
    for (const m of this.signMats) {
      m.color.setHex(mode === 'day' ? 0xece8df : 0xffffff);
    }
  }

  public update(dt: number): void {
    if (this.barberPoleMesh) {
      this.barberPoleMesh.rotation.y += dt * 2.8;
    }
  }
}
