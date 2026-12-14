import * as THREE from 'three';
import { TimeOfDay, WeatherMode } from '../data/stages';
import { HitFxTheme } from '../data/monetization';
import type { VipGearSetId } from '../fighters/VipGear3D';

export type MangaFxKind = 'light' | 'heavy' | 'parry' | 'finisher' | 'player_hit';
type SignatureStyle = VipGearSetId | 'cyber_neon' | null;

interface BurstParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  gravity: number;
}

interface MangaSpriteSlot {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  vel: THREE.Vector3;
  spin: number;
}

interface KoRing3DSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  delay: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  riseSpeed: number;
  spinSpeed: number;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural Manga & Anime Hit-FX Sprites (inspired by classic manga ink bursts, shockwaves & lightning!)
 */
function createMangaFxTextures() {
  // 1. Tapered Radial Ink Burst Wedges (Light Jab / Cross)
  const [c1, x1] = makeCanvas(256);
  x1.translate(128, 128);
  const wedges = 9;
  for (let i = 0; i < wedges; i++) {
    const a = (i / wedges) * Math.PI * 2 + (i % 2) * 0.14;
    const len = 72 + (i % 3) * 22;
    const inner = 26 + (i % 2) * 10;
    const spread = 0.08 + (i % 2) * 0.04;
    x1.beginPath();
    x1.moveTo(Math.cos(a - spread * 0.35) * inner, Math.sin(a - spread * 0.35) * inner);
    x1.lineTo(Math.cos(a - spread) * len, Math.sin(a - spread) * len);
    x1.lineTo(Math.cos(a + spread) * len, Math.sin(a + spread) * len);
    x1.lineTo(Math.cos(a + spread * 0.35) * inner, Math.sin(a + spread * 0.35) * inner);
    x1.closePath();
    x1.fillStyle = '#0e0f13';
    x1.fill();
    x1.strokeStyle = '#fff9e6';
    x1.lineWidth = 3;
    x1.stroke();
  }
  const radialBurst = toTex(c1);

  // 2. Scalloped Manga Impact Shockwave Arc + Wind Swoosh (Heavy Strike / Kick)
  const [c2, x2] = makeCanvas(256);
  x2.translate(128, 128);
  // Outer speed wedges
  for (let i = -3; i <= 3; i++) {
    const a = -Math.PI * 0.5 + i * 0.36;
    x2.beginPath();
    x2.moveTo(Math.cos(a - 0.03) * 68, Math.sin(a - 0.03) * 68);
    x2.lineTo(Math.cos(a - 0.07) * 116, Math.sin(a - 0.07) * 116);
    x2.lineTo(Math.cos(a + 0.07) * 116, Math.sin(a + 0.07) * 116);
    x2.lineTo(Math.cos(a + 0.03) * 68, Math.sin(a + 0.03) * 68);
    x2.closePath();
    x2.fillStyle = '#0e0f13';
    x2.fill();
  }
  // Scalloped manga shockwave crescent
  x2.beginPath();
  x2.moveTo(-92, 48);
  x2.quadraticCurveTo(-55, -8, -42, -38);
  x2.quadraticCurveTo(-18, -14, 0, -58);
  x2.quadraticCurveTo(22, -16, 48, -36);
  x2.quadraticCurveTo(64, -4, 94, 48);
  x2.quadraticCurveTo(44, 10, 0, 14);
  x2.quadraticCurveTo(-44, 10, -92, 48);
  x2.closePath();
  x2.fillStyle = '#fff7dc';
  x2.fill();
  x2.strokeStyle = '#0e0f13';
  x2.lineWidth = 8;
  x2.lineJoin = 'round';
  x2.stroke();
  const shockArc = toTex(c2);

  // 3. Asymmetric Spiky Anime Starburst Flash (Heavy / Finisher / KO!)
  const [c3, x3] = makeCanvas(256);
  x3.translate(128, 128);
  const drawSpikeStar = (spikes: number, rOut: number, rIn: number, fill: string, stroke?: string) => {
    x3.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const jitter = i % 2 === 0 ? ((i * 19) % 28) - 10 : 0;
      const r = (i % 2 === 0 ? rOut : rIn) + jitter;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) x3.moveTo(px, py);
      else x3.lineTo(px, py);
    }
    x3.closePath();
    x3.fillStyle = fill;
    x3.fill();
    if (stroke) {
      x3.strokeStyle = stroke;
      x3.lineWidth = 5;
      x3.stroke();
    }
  };
  drawSpikeStar(12, 114, 24, '#0d0e12');
  drawSpikeStar(10, 82, 16, '#fff4cc', '#0d0e12');
  drawSpikeStar(8, 38, 10, '#ffffff');
  const animeStar = toTex(c3);

  // 4. Jagged Manga Lightning / Parry Spark Bolts (Perfect Parry & Overdrive!)
  const [c4, x4] = makeCanvas(256);
  x4.translate(128, 128);
  const bolts = [
    [
      [-10, 48], [-34, -8], [-12, -16], [-48, -98], [-8, -32], [-20, -24], [6, 36],
    ],
    [
      [18, 42], [44, -22], [22, -26], [68, -94], [48, -14], [64, -8], [28, 48],
    ],
    [
      [-54, 34], [-96, -24], [-68, -28], [-104, -76], [-56, -22], [-72, -16], [-40, 40],
    ],
  ];
  for (const pts of bolts) {
    x4.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? x4.moveTo(px, py) : x4.lineTo(px, py)));
    x4.closePath();
    x4.fillStyle = '#ffe052';
    x4.fill();
    x4.strokeStyle = '#0d0e12';
    x4.lineWidth = 7;
    x4.lineJoin = 'miter';
    x4.stroke();
  }
  const lightningBolt = toTex(c4);

  // 5. Cream-white Manga Dust Puff WITH Bold Black Ink Outline (exact match to Street Generals knockdown dust!)
  const [c5, x5] = makeCanvas(128);
  x5.translate(64, 64);
  x5.beginPath();
  x5.arc(0, 0, 42, 0, Math.PI * 2);
  x5.arc(-20, 8, 26, 0, Math.PI * 2);
  x5.arc(22, 6, 24, 0, Math.PI * 2);
  x5.fillStyle = '#f3ebd8';
  x5.fill();
  // Clean scalloped ink contour
  x5.beginPath();
  x5.arc(0, 0, 44, -Math.PI * 0.85, Math.PI * 0.85);
  x5.strokeStyle = '#111216';
  x5.lineWidth = 9;
  x5.lineCap = 'round';
  x5.stroke();
  const outlinedDust = toTex(c5);

  // 6. Stylized Manga Crimson Blood Splash Burst (sharp anime ink splatter!)
  const [c6, x6] = makeCanvas(256);
  x6.translate(128, 128);
  const splatSpikes = 11;
  x6.beginPath();
  for (let i = 0; i < splatSpikes * 2; i++) {
    const a = (i / (splatSpikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 74 + ((i * 23) % 36) : 22 + ((i * 11) % 14);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) x6.moveTo(px, py);
    else x6.lineTo(px, py);
  }
  x6.closePath();
  x6.fillStyle = '#b9121a';
  x6.fill();
  x6.strokeStyle = '#180507';
  x6.lineWidth = 5;
  x6.lineJoin = 'round';
  x6.stroke();
  // Flying crimson droplets around splash
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + 0.3;
    const dist = 84 + (i % 3) * 16;
    const rad = 5 + (i % 3) * 3.5;
    x6.beginPath();
    x6.arc(Math.cos(a) * dist, Math.sin(a) * dist, rad, 0, Math.PI * 2);
    x6.fillStyle = '#cf1620';
    x6.fill();
    x6.strokeStyle = '#180507';
    x6.lineWidth = 2.5;
    x6.stroke();
  }
  const bloodSplash = toTex(c6);

  // 7. Flat Concrete Blood Splat Decal Texture
  const [c7, x7] = makeCanvas(128);
  x7.translate(64, 64);
  x7.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 34 + ((i * 13) % 14) : 22 + ((i * 7) % 10);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) x7.moveTo(px, py);
    else x7.lineTo(px, py);
  }
  x7.closePath();
  x7.fillStyle = '#7e0c12';
  x7.fill();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.25 + 0.4;
    x7.beginPath();
    x7.arc(Math.cos(a) * 46, Math.sin(a) * 46, 4 + (i % 3) * 2, 0, Math.PI * 2);
    x7.fillStyle = '#8f0e15';
    x7.fill();
  }
  const bloodDecal = toTex(c7);

  // =========================================================================
  // 7 UNIQUE SIGNATURE HIT IMPACT SPRITES (EACH VIP, HERO & 24K COSTUME!)
  // =========================================================================

  // 8. BARONGSAI RAJA — Roaring Crimson-Orange-Gold Dragon Fire Burst!
  const [c8, x8] = makeCanvas(256);
  x8.translate(128, 128);
  const flameG = x8.createRadialGradient(0, 0, 10, 0, 0, 118);
  flameG.addColorStop(0, '#fffce0');
  flameG.addColorStop(0.32, '#ffd038');
  flameG.addColorStop(0.68, '#ff4514');
  flameG.addColorStop(1, 'rgba(180, 12, 18, 0)');
  x8.fillStyle = flameG;
  x8.beginPath();
  x8.arc(0, 0, 116, 0, Math.PI * 2);
  x8.fill();
  // Swirling flame tongues licking outward
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    x8.save();
    x8.rotate(a);
    x8.beginPath();
    x8.moveTo(0, -24);
    x8.quadraticCurveTo(26, -68, 6, -118);
    x8.quadraticCurveTo(-22, -74, -14, -24);
    x8.closePath();
    x8.fillStyle = i % 2 === 0 ? '#ff2a18' : '#ffb703';
    x8.fill();
    x8.strokeStyle = '#180507';
    x8.lineWidth = 4;
    x8.stroke();
    x8.restore();
  }
  x8.beginPath();
  x8.arc(0, 0, 32, 0, Math.PI * 2);
  x8.fillStyle = '#fff9d4';
  x8.fill();
  const dragonFlameBurst = toTex(c8);

  // 9. GATOTKACA BESI — Javanese Wayang 8-Point Thunder Chakra + Forked Lightning!
  const [c9, x9] = makeCanvas(256);
  x9.translate(128, 128);
  const thG = x9.createRadialGradient(0, 0, 8, 0, 0, 112);
  thG.addColorStop(0, '#ffffff');
  thG.addColorStop(0.4, 'rgba(72, 240, 255, 0.82)');
  thG.addColorStop(1, 'rgba(0, 160, 255, 0)');
  x9.fillStyle = thG;
  x9.beginPath();
  x9.arc(0, 0, 112, 0, Math.PI * 2);
  x9.fill();
  // Ornate 8-point Kotang Antakusuma golden star chakra
  x9.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 96 : 36;
    if (i === 0) x9.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else x9.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x9.closePath();
  x9.fillStyle = '#ffd54f';
  x9.fill();
  x9.strokeStyle = '#0c1118';
  x9.lineWidth = 5;
  x9.stroke();
  // Crackling electric cyan lightning forks radiating past star tips
  x9.strokeStyle = '#7af8ff';
  x9.lineWidth = 5.5;
  x9.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    x9.save();
    x9.rotate(a);
    x9.beginPath();
    x9.moveTo(0, -18);
    x9.lineTo(14, -54);
    x9.lineTo(-10, -78);
    x9.lineTo(8, -118);
    x9.stroke();
    x9.restore();
  }
  x9.beginPath();
  x9.arc(0, 0, 24, 0, Math.PI * 2);
  x9.fillStyle = '#e8fdff';
  x9.fill();
  const wayangThunder = toTex(c9);

  // 10. SHOGUN ONI SIBER & BLOOD INK — Razor Anime Twin Katana X-Slash!
  const [c10, x10] = makeCanvas(256);
  x10.translate(128, 128);
  const drawKatanaArc = (rot: number, outerCol: string, innerCol: string) => {
    x10.save();
    x10.rotate(rot);
    x10.beginPath();
    x10.moveTo(-120, 0);
    x10.quadraticCurveTo(0, -28, 120, 0);
    x10.quadraticCurveTo(0, 28, -120, 0);
    x10.closePath();
    x10.fillStyle = outerCol;
    x10.fill();
    x10.strokeStyle = '#0d0e12';
    x10.lineWidth = 5;
    x10.stroke();
    x10.beginPath();
    x10.moveTo(-104, 0);
    x10.quadraticCurveTo(0, -10, 104, 0);
    x10.quadraticCurveTo(0, 10, -104, 0);
    x10.closePath();
    x10.fillStyle = innerCol;
    x10.fill();
    x10.restore();
  };
  drawKatanaArc(Math.PI * 0.24, '#ff1744', '#ffffff');
  drawKatanaArc(-Math.PI * 0.24, '#00f0ff', '#fff0f6');
  // Central anime slash spark cross
  x10.beginPath();
  x10.arc(0, 0, 20, 0, Math.PI * 2);
  x10.fillStyle = '#ffffff';
  x10.fill();
  const katanaXSlash = toTex(c10);

  // 11. ARMOR CRIMSON MK-88 & REPULSOR BLAST — Arc Reactor Concentric Ring + Stark HUD Reticle!
  const [c11, x11] = makeCanvas(256);
  x11.translate(128, 128);
  const repG = x11.createRadialGradient(0, 0, 8, 0, 0, 118);
  repG.addColorStop(0, '#ffffff');
  repG.addColorStop(0.28, '#8ef8ff');
  repG.addColorStop(0.62, 'rgba(255, 200, 60, 0.55)');
  repG.addColorStop(1, 'rgba(0, 210, 255, 0)');
  x11.fillStyle = repG;
  x11.beginPath();
  x11.arc(0, 0, 116, 0, Math.PI * 2);
  x11.fill();
  // Crisp cyan plasma shockwave rings
  x11.strokeStyle = '#7af8ff';
  x11.lineWidth = 9;
  x11.beginPath();
  x11.arc(0, 0, 62, 0, Math.PI * 2);
  x11.stroke();
  // Segmented gold-crimson HUD lock-on reticle arcs
  x11.strokeStyle = '#ffcf40';
  x11.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI / 2) + 0.22;
    x11.beginPath();
    x11.arc(0, 0, 94, a0, a0 + 0.95);
    x11.stroke();
  }
  // 4 sharp plasma crosshair beams
  x11.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    x11.save();
    x11.rotate((i * Math.PI) / 2);
    x11.fillRect(44, -4, 68, 8);
    x11.restore();
  }
  x11.beginPath();
  x11.arc(0, 0, 26, 0, Math.PI * 2);
  x11.fillStyle = '#ffffff';
  x11.fill();
  const repulsorRing = toTex(c11);

  // 12. LABA-LABA JALANAN & WEB ZAP — Classic Comic Spiderweb Impact Splat + Bio-Electric Sparks!
  const [c12, x12] = makeCanvas(256);
  x12.translate(128, 128);
  const webG = x12.createRadialGradient(0, 0, 12, 0, 0, 115);
  webG.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  webG.addColorStop(0.45, 'rgba(43, 124, 255, 0.52)');
  webG.addColorStop(0.75, 'rgba(230, 30, 48, 0.34)');
  webG.addColorStop(1, 'rgba(20, 60, 200, 0)');
  x12.fillStyle = webG;
  x12.beginPath();
  x12.arc(0, 0, 114, 0, Math.PI * 2);
  x12.fill();
  // Bold comic white spiderweb with crisp black outline!
  const spokes = 10;
  const drawWeb = (strokeStyle: string, width: number) => {
    x12.strokeStyle = strokeStyle;
    x12.lineWidth = width;
    x12.lineCap = 'round';
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      x12.beginPath();
      x12.moveTo(0, 0);
      x12.lineTo(Math.cos(a) * 114, Math.sin(a) * 114);
      x12.stroke();
    }
    for (const r of [30, 60, 92]) {
      x12.beginPath();
      for (let i = 0; i < spokes; i++) {
        const a0 = (i / spokes) * Math.PI * 2;
        const a1 = ((i + 1) / spokes) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        if (i === 0) x12.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
        x12.quadraticCurveTo(
          Math.cos(am) * (r * 0.82),
          Math.sin(am) * (r * 0.82),
          Math.cos(a1) * r,
          Math.sin(a1) * r
        );
      }
      x12.closePath();
      x12.stroke();
    }
  };
  drawWeb('#0c0e14', 9);
  drawWeb('#ffffff', 4.5);
  const spiderWebSplat = toTex(c12);

  // 13. KAPTEN SENTINEL & SHIELD CLANG — Vibranium Concentric Red-White-Blue Ring + 5-Point Star!
  const [c13, x13] = makeCanvas(256);
  x13.translate(128, 128);
  const drawRing = (r: number, width: number, col: string) => {
    x13.beginPath();
    x13.arc(0, 0, r, 0, Math.PI * 2);
    x13.strokeStyle = col;
    x13.lineWidth = width;
    x13.stroke();
  };
  drawRing(104, 16, '#0d0e14');
  drawRing(104, 11, '#e62230');
  drawRing(84, 10, '#ffffff');
  drawRing(64, 10, '#1e64f0');
  // Bold 5-point metallic white patriot star in center!
  x13.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 54 : 22;
    if (i === 0) x13.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else x13.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x13.closePath();
  x13.fillStyle = '#ffffff';
  x13.fill();
  x13.strokeStyle = '#0d0e14';
  x13.lineWidth = 6;
  x13.stroke();
  const sentinelShieldStar = toTex(c13);

  // 14. SOVEREIGN 24K — Imperial 12-Ray Solid-Gold Sunburst Halo + Diamond Sparkles!
  const [c14, x14] = makeCanvas(256);
  x14.translate(128, 128);
  const goldG = x14.createRadialGradient(0, 0, 8, 0, 0, 120);
  goldG.addColorStop(0, '#ffffff');
  goldG.addColorStop(0.32, '#fff099');
  goldG.addColorStop(0.68, '#f5b818');
  goldG.addColorStop(1, 'rgba(212, 140, 0, 0)');
  x14.fillStyle = goldG;
  x14.beginPath();
  x14.arc(0, 0, 118, 0, Math.PI * 2);
  x14.fill();
  // Imperial 12-ray sunburst + royal ring
  x14.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 === 0 ? (i % 4 === 0 ? 116 : 86) : 28;
    if (i === 0) x14.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else x14.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x14.closePath();
  x14.fillStyle = '#ffe26a';
  x14.fill();
  x14.strokeStyle = '#5c3900';
  x14.lineWidth = 4;
  x14.stroke();
  x14.beginPath();
  x14.arc(0, 0, 56, 0, Math.PI * 2);
  x14.strokeStyle = '#fff9d6';
  x14.lineWidth = 6;
  x14.stroke();
  // 4-point gleaming diamond star core
  x14.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 44 : 12;
    if (i === 0) x14.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else x14.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x14.closePath();
  x14.fillStyle = '#ffffff';
  x14.fill();
  const sovereignSunburst = toTex(c14);

  return {
    radialBurst,
    shockArc,
    animeStar,
    lightningBolt,
    outlinedDust,
    bloodSplash,
    bloodDecal,
    dragonFlameBurst,
    wayangThunder,
    katanaXSlash,
    repulsorRing,
    spiderWebSplat,
    sentinelShieldStar,
    sovereignSunburst,
  };
}

/**
 * Stylized Manga & Anime Impact FX + Outlined Street Dust + Night Rain.
 * Ultra-lightweight recycled pools for rock-solid 60+ FPS in browsers.
 */
export class StreetParticles {
  public readonly group = new THREE.Group();

  private readonly fxTex = createMangaFxTextures();

  private readonly rainMesh: THREE.InstancedMesh;
  private readonly rainMat: THREE.MeshBasicMaterial;
  private readonly maxRain = 220;
  private activeRainCount = 110;
  private densityFactor = 0.7;
  private readonly rainPositions: Float32Array;
  private readonly rainSpeeds: Float32Array;

  private readonly shardMesh: THREE.InstancedMesh;
  private readonly shardMat: THREE.MeshBasicMaterial;
  private readonly shardCapacity = 60;
  private readonly shardPool: BurstParticle[] = [];

  private readonly bloodMesh: THREE.InstancedMesh;
  private readonly bloodCapacity = 72;
  private readonly bloodPool: BurstParticle[] = [];

  private readonly bloodDecalMesh: THREE.InstancedMesh;
  private readonly bloodDecalCapacity = 28;
  private bloodDecalCursor = 0;
  private showBlood = true;

  private readonly mangaFxPool: MangaSpriteSlot[] = [];
  private readonly dustPool: MangaSpriteSlot[] = [];
  private readonly koRings3D: KoRing3DSlot[] = [];
  private readonly koWinnerHalos: KoRing3DSlot[] = [];

  private readonly dummy = new THREE.Object3D();
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherMode = 'clear';
  private hitFxTheme: HitFxTheme = 'classic';
  private activeVipSet: VipGearSetId | null = null;

  constructor(scene: THREE.Scene) {
    // Lean dynamic rain streaks (supports Day/Dusk/Night Rain & Heavy Storm)
    const rainGeo = new THREE.BoxGeometry(0.013, 0.5, 0.013);
    this.rainMat = new THREE.MeshBasicMaterial({
      color: 0xd4e4fa,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, this.rainMat, this.maxRain);
    this.rainMesh.visible = false;
    this.rainMesh.frustumCulled = false;
    this.rainPositions = new Float32Array(this.maxRain * 3);
    this.rainSpeeds = new Float32Array(this.maxRain);

    for (let i = 0; i < this.maxRain; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 16;
      this.rainPositions[i * 3 + 1] = Math.random() * 7.8;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 8.0;
      this.rainSpeeds[i] = 13 + Math.random() * 5.0;
    }
    this.rainMesh.count = this.activeRainCount;
    this.group.add(this.rainMesh);

    // Crisp ink-gold flying impact shards (tinted dynamically by Hit FX Theme!)
    const shardGeo = new THREE.OctahedronGeometry(0.038, 0);
    shardGeo.scale(0.45, 2.1, 0.45);
    this.shardMat = new THREE.MeshBasicMaterial({ color: 0x111216 });
    this.shardMesh = new THREE.InstancedMesh(shardGeo, this.shardMat, this.shardCapacity);
    this.shardMesh.frustumCulled = false;
    for (let i = 0; i < this.shardCapacity; i++) {
      this.shardPool.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.3,
        scale: 1,
        gravity: 11.0,
      });
    }
    this.group.add(this.shardMesh);

    // Stylized cel-shaded crimson blood droplets
    const bloodGeo = new THREE.OctahedronGeometry(0.032, 0);
    bloodGeo.scale(0.55, 2.35, 0.55);
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0xb9121a });
    this.bloodMesh = new THREE.InstancedMesh(bloodGeo, bloodMat, this.bloodCapacity);
    this.bloodMesh.frustumCulled = false;
    for (let i = 0; i < this.bloodCapacity; i++) {
      this.bloodPool.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.45,
        scale: 1,
        gravity: 13.5,
      });
    }
    this.group.add(this.bloodMesh);

    // Flat crimson asphalt blood splat decals
    const decalGeo = new THREE.PlaneGeometry(0.52, 0.52);
    decalGeo.rotateX(-Math.PI / 2);
    const decalMat = new THREE.MeshBasicMaterial({
      map: this.fxTex.bloodDecal,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    this.bloodDecalMesh = new THREE.InstancedMesh(decalGeo, decalMat, this.bloodDecalCapacity);
    this.bloodDecalMesh.frustumCulled = false;
    this.group.add(this.bloodDecalMesh);

    // Pool of 10 Manga / Anime Hit FX sprites
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.fxTex.animeStar,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      this.group.add(sprite);
      this.mangaFxPool.push({
        sprite,
        active: false,
        age: 0,
        life: 0.2,
        startScale: 0.5,
        endScale: 1.5,
        vel: new THREE.Vector3(),
        spin: 0,
      });
    }

    // Pool of 26 Street Generals Black-Outlined Cream Dust Clouds
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.fxTex.outlinedDust,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.group.add(sprite);
      this.dustPool.push({
        sprite,
        active: false,
        age: 0,
        life: 0.45,
        startScale: 0.25,
        endScale: 0.72,
        vel: new THREE.Vector3(),
        spin: 0,
      });
    }

    // Pool of 5 3D Volumetric KO Shockwave Rings (Standard 1x, VIP 2x, HERO 3x staggered plasma rings!)
    const ringGeo = new THREE.TorusGeometry(0.65, 0.055, 8, 28);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd447,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 18;
      this.group.add(mesh);
      this.koRings3D.push({
        mesh,
        mat,
        active: false,
        delay: 0,
        age: 0,
        life: 0.6,
        startScale: 0.4,
        endScale: 4.5,
        riseSpeed: 0,
        spinSpeed: 0,
      });
    }

    // Pool of 4 Ascending 3D Winner Aura Halos (Exclusive VIP Imperial Gold & HERO Energy Ribbons!)
    const haloGeo = new THREE.TorusGeometry(0.74, 0.032, 6, 24);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd447,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(haloGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 19;
      this.group.add(mesh);
      this.koWinnerHalos.push({
        mesh,
        mat,
        active: false,
        delay: 0,
        age: 0,
        life: 1.5,
        startScale: 0.85,
        endScale: 1.35,
        riseSpeed: 1.35,
        spinSpeed: 4.0,
      });
    }

    scene.add(this.group);
    this.syncHidden(this.shardMesh, this.shardCapacity);
    this.syncHidden(this.bloodMesh, this.bloodCapacity);
    this.syncHidden(this.bloodDecalMesh, this.bloodDecalCapacity);
  }

  public setShowBlood(enabled: boolean): void {
    this.showBlood = enabled;
    this.bloodMesh.visible = enabled;
    this.bloodDecalMesh.visible = enabled;
    if (!enabled) {
      for (const b of this.bloodPool) b.active = false;
      this.syncHidden(this.bloodMesh, this.bloodCapacity);
    }
  }

  private resolveSignatureStyle(): SignatureStyle {
    // Explicit Hit Impact FX theme chosen in Settings ALWAYS overrides both visuals & audio!
    if (this.hitFxTheme === 'gold') return 'gold_sovereign';
    if (this.hitFxTheme === 'neon') return 'cyber_neon';
    if (this.hitFxTheme === 'crimson') return 'oni_shogun';
    if (this.hitFxTheme === 'repulsor') return 'iron_striker';
    if (this.hitFxTheme === 'web_zap') return 'street_arachnid';
    if (this.hitFxTheme === 'shield_clang') return 'captain_sentinel';
    // On Auto / Classic: each VIP, HERO & Sovereign 24K costume showcases its own unique signature hit visual!
    if (this.activeVipSet) return this.activeVipSet;
    return null;
  }

  private syncShardColor(): void {
    const sig = this.resolveSignatureStyle();
    if (sig === 'gold_sovereign') this.shardMat.color.setHex(0xffd54f);
    else if (sig === 'barongsai') this.shardMat.color.setHex(0xff5218);
    else if (sig === 'gatotkaca') this.shardMat.color.setHex(0x4ef2ff);
    else if (sig === 'oni_shogun') this.shardMat.color.setHex(0xff1e56);
    else if (sig === 'iron_striker') this.shardMat.color.setHex(0x7ef6ff);
    else if (sig === 'street_arachnid') this.shardMat.color.setHex(0x2b7cff);
    else if (sig === 'captain_sentinel') this.shardMat.color.setHex(0x3b82f6);
    else if (sig === 'cyber_neon') this.shardMat.color.setHex(0x38e8ff);
    else this.shardMat.color.setHex(0x111216);
  }

  public setHitFxTheme(theme: HitFxTheme): void {
    this.hitFxTheme = theme;
    this.syncShardColor();
  }

  public setActiveVipSet(vipSet: VipGearSetId | null): void {
    this.activeVipSet = vipSet;
    this.syncShardColor();
  }

  public clearBloodDecals(): void {
    this.bloodDecalCursor = 0;
    this.syncHidden(this.bloodDecalMesh, this.bloodDecalCapacity);
  }

  private placeBloodDecal(x: number, z: number, scale = 1.0): void {
    if (!this.showBlood) return;
    const idx = this.bloodDecalCursor % this.bloodDecalCapacity;
    this.bloodDecalCursor++;
    this.dummy.position.set(x, 0.016 + (idx % 5) * 0.0004, z);
    this.dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    const s = (0.55 + Math.random() * 0.65) * scale;
    this.dummy.scale.set(s, 1, s * (0.85 + Math.random() * 0.35));
    this.dummy.updateMatrix();
    this.bloodDecalMesh.setMatrixAt(idx, this.dummy.matrix);
    this.bloodDecalMesh.instanceMatrix.needsUpdate = true;
  }

  public setDensity(factor: number): void {
    this.densityFactor = Math.max(0.3, Math.min(1.0, factor));
    this.syncRainStyle();
  }

  private syncRainStyle(): void {
    this.rainMesh.visible = this.weather !== 'clear';
    const weatherMul = this.weather === 'storm' ? 1.0 : 0.68;
    this.activeRainCount = Math.max(
      45,
      Math.min(this.maxRain, Math.round(this.maxRain * weatherMul * this.densityFactor))
    );
    this.rainMesh.count = this.activeRainCount;

    // Tint rain streaks so daytime & dusk rain stand out crisply against brighter skies
    if (this.timeOfDay === 'day') {
      this.rainMat.color.setHex(this.weather === 'storm' ? 0xdbe7f5 : 0xeef5ff);
      this.rainMat.opacity = this.weather === 'storm' ? 0.54 : 0.44;
    } else if (this.timeOfDay === 'dusk') {
      this.rainMat.color.setHex(this.weather === 'storm' ? 0xcad9f0 : 0xe2d4e8);
      this.rainMat.opacity = this.weather === 'storm' ? 0.56 : 0.46;
    } else {
      this.rainMat.color.setHex(this.weather === 'storm' ? 0xe0eeff : 0xd4e4fa);
      this.rainMat.opacity = this.weather === 'storm' ? 0.56 : 0.44;
    }
  }

  private syncHidden(mesh: THREE.InstancedMesh, count: number): void {
    this.dummy.position.set(0, -20, 0);
    this.dummy.scale.setScalar(0.0001);
    this.dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.timeOfDay = mode;
    this.syncRainStyle();
  }

  public setWeather(weather: WeatherMode): void {
    this.weather = weather;
    this.syncRainStyle();
  }

  private spawnMangaSprite(
    tex: THREE.CanvasTexture,
    pos: THREE.Vector3,
    startScale: number,
    endScale: number,
    life: number,
    tintHex = 0xffffff,
    rot = Math.random() * Math.PI * 2,
    velX = 0,
    velY = 0,
    spin?: number
  ): void {
    const slot = this.mangaFxPool.find((s) => !s.active) ?? this.mangaFxPool[0];
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.vel.set(velX, velY, 0);
    slot.spin = spin !== undefined ? spin : (Math.random() - 0.5) * 2.2;

    const mat = slot.sprite.material as THREE.SpriteMaterial;
    mat.map = tex;
    mat.color.setHex(tintHex);
    mat.rotation = rot;
    mat.opacity = 1;
    slot.sprite.position.copy(pos);
    slot.sprite.scale.setScalar(startScale);
    slot.sprite.visible = true;
  }

  public emitImpactSpray(
    origin: THREE.Vector3,
    dirX: number,
    count = 16,
    power = 1.0,
    fxKind: MangaFxKind = 'light'
  ): void {
    const hitPos = origin.clone().add(new THREE.Vector3(0, 0, 0.22));
    const th = this.hitFxTheme;
    const lightTint =
      th === 'gold'
        ? 0xffe47a
        : th === 'neon'
          ? 0x62f2ff
          : th === 'crimson'
            ? 0xff757a
            : th === 'repulsor'
              ? 0x8ef7ff
              : th === 'web_zap'
                ? 0x4da3ff
                : th === 'shield_clang'
                  ? 0xf2f7ff
                  : 0xffffff;
    const heavyTint =
      th === 'gold'
        ? 0xffcf40
        : th === 'neon'
          ? 0xff4df0
          : th === 'crimson'
            ? 0xff3d47
            : th === 'repulsor'
              ? 0xffc83d
              : th === 'web_zap'
                ? 0xff2b44
                : th === 'shield_clang'
                  ? 0xe62936
                  : 0xfff5d6;
    const arcTint =
      th === 'gold'
        ? 0xfff0a8
        : th === 'neon'
          ? 0x45ecff
          : th === 'crimson'
            ? 0xffb3b8
            : th === 'repulsor'
              ? 0x62f6ff
              : th === 'web_zap'
                ? 0x3b8eff
                : th === 'shield_clang'
                  ? 0x2b72ff
                  : 0xffffff;
    const parryTint =
      th === 'gold'
        ? 0xffe26a
        : th === 'neon'
          ? 0x3ef7ff
          : th === 'crimson'
            ? 0xff8086
            : th === 'repulsor'
              ? 0x9cf8ff
              : th === 'web_zap'
                ? 0x6eb8ff
                : th === 'shield_clang'
                  ? 0x4592ff
                  : 0x9cf7c8;
    const finisherTint =
      th === 'gold'
        ? 0xffc824
        : th === 'neon'
          ? 0xff3ee6
          : th === 'crimson'
            ? 0xff2938
            : th === 'repulsor'
              ? 0x52f2ff
              : th === 'web_zap'
                ? 0x2b7cff
                : th === 'shield_clang'
                  ? 0xff3342
                  : 0xffe27a;

    const sig = this.resolveSignatureStyle();
    const sigTex =
      sig === 'barongsai'
        ? this.fxTex.dragonFlameBurst
        : sig === 'gatotkaca'
          ? this.fxTex.wayangThunder
          : sig === 'oni_shogun'
            ? this.fxTex.katanaXSlash
            : sig === 'iron_striker'
              ? this.fxTex.repulsorRing
              : sig === 'street_arachnid'
                ? this.fxTex.spiderWebSplat
                : sig === 'captain_sentinel'
                  ? this.fxTex.sentinelShieldStar
                  : sig === 'gold_sovereign'
                    ? this.fxTex.sovereignSunburst
                    : sig === 'cyber_neon'
                      ? this.fxTex.repulsorRing
                      : null;

    if (fxKind === 'player_hit') {
      // Enemy hits YOU -> crisp crimson manga burst so incoming damage always reads clearly!
      this.spawnMangaSprite(this.fxTex.animeStar, hitPos, 0.65, 1.55, 0.22, 0xff6b6b);
      this.spawnMangaSprite(this.fxTex.radialBurst, hitPos, 0.55, 1.4, 0.2, 0xffd2d2);
    } else if (sigTex) {
      // UNIQUE SIGNATURE IMPACT GRAPHIC PER VIP / HERO / 24K COSTUME!
      const isFin = fxKind === 'finisher';
      const isParry = fxKind === 'parry';
      const isHeavy = fxKind === 'heavy';
      const spinDir = dirX > 0 ? 1 : -1;
      const sigTint = sig === 'cyber_neon' ? 0xff4df0 : 0xffffff;

      if (fxKind === 'light') {
        this.spawnMangaSprite(
          sigTex,
          hitPos,
          0.46,
          1.18 * power,
          0.19,
          sigTint,
          (Math.random() - 0.5) * 0.45,
          dirX * 0.4,
          0.15,
          sig === 'oni_shogun' ? 0 : spinDir * 2.2
        );
      } else if (isHeavy) {
        this.spawnMangaSprite(
          sigTex,
          hitPos,
          0.66,
          1.72 * power,
          0.25,
          sigTint,
          (Math.random() - 0.5) * 0.35,
          dirX * 0.6,
          0.2,
          sig === 'oni_shogun' ? 0 : spinDir * 3.4
        );
        const secondaryTex =
          sig === 'gatotkaca' || sig === 'street_arachnid'
            ? this.fxTex.lightningBolt
            : sig === 'oni_shogun'
              ? this.fxTex.bloodSplash
              : this.fxTex.shockArc;
        this.spawnMangaSprite(
          secondaryTex,
          hitPos.clone().add(new THREE.Vector3(dirX * 0.2, 0.08, 0.05)),
          0.54,
          1.52 * power,
          0.24,
          sig === 'street_arachnid' ? 0x3b8eff : sig === 'gatotkaca' ? 0x7af8ff : arcTint,
          dirX > 0 ? -0.32 : 0.32,
          dirX * 1.4,
          0.45
        );
      } else if (isParry) {
        this.spawnMangaSprite(sigTex, hitPos, 0.72, 1.82, 0.26, sigTint, 0, 0, 0, spinDir * 4.0);
        this.spawnMangaSprite(
          this.fxTex.lightningBolt,
          hitPos.clone().add(new THREE.Vector3(0, 0.2, 0.06)),
          0.75,
          1.75,
          0.26,
          parryTint,
          (Math.random() - 0.5) * 0.5
        );
      } else if (isFin) {
        this.spawnMangaSprite(sigTex, hitPos, 0.96, 2.55, 0.34, sigTint, 0, dirX * 0.5, 0.15, spinDir * 4.5);
        this.spawnMangaSprite(
          sig === 'oni_shogun' ? this.fxTex.katanaXSlash : this.fxTex.animeStar,
          hitPos.clone().add(new THREE.Vector3(dirX * 0.12, 0.08, 0.06)),
          0.78,
          2.15,
          0.3,
          finisherTint,
          sig === 'oni_shogun' ? 0.5 : 0
        );
        this.spawnMangaSprite(
          this.fxTex.lightningBolt,
          hitPos.clone().add(new THREE.Vector3(0, 0.24, 0.08)),
          0.9,
          2.1,
          0.32,
          heavyTint
        );
      }
    } else if (fxKind === 'light') {
      this.spawnMangaSprite(this.fxTex.radialBurst, hitPos, 0.45, 1.05 * power, 0.16, lightTint);
    } else if (fxKind === 'heavy') {
      this.spawnMangaSprite(this.fxTex.animeStar, hitPos, 0.6, 1.48 * power, 0.2, heavyTint);
      this.spawnMangaSprite(
        this.fxTex.shockArc,
        hitPos.clone().add(new THREE.Vector3(dirX * 0.22, 0.08, 0.05)),
        0.55,
        1.55 * power,
        0.24,
        arcTint,
        dirX > 0 ? -0.35 : 0.35,
        dirX * 1.4,
        0.5
      );
    } else if (fxKind === 'parry') {
      this.spawnMangaSprite(this.fxTex.animeStar, hitPos, 0.72, 1.65, 0.22, parryTint);
      this.spawnMangaSprite(
        this.fxTex.lightningBolt,
        hitPos.clone().add(new THREE.Vector3(0, 0.2, 0.06)),
        0.75,
        1.75,
        0.26,
        arcTint,
        (Math.random() - 0.5) * 0.5
      );
    } else if (fxKind === 'finisher') {
      this.spawnMangaSprite(this.fxTex.animeStar, hitPos, 0.9, 2.25, 0.28, finisherTint);
      this.spawnMangaSprite(this.fxTex.shockArc, hitPos, 0.8, 2.1, 0.3, arcTint, 0, dirX * 1.8, 0.6);
      this.spawnMangaSprite(
        this.fxTex.lightningBolt,
        hitPos.clone().add(new THREE.Vector3(0, 0.24, 0.08)),
        0.9,
        2.05,
        0.32,
        heavyTint
      );
    }

    // Flying black-ink action shards
    let spawned = 0;
    for (const p of this.shardPool) {
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.life = 0.18 + Math.random() * 0.2;
      p.scale = (0.75 + Math.random() * 0.9) * power;
      p.gravity = 11.5;
      p.pos.copy(origin).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.12)
      );
      p.vel.set(
        dirX * (2.8 + Math.random() * 4.5) * power + (Math.random() - 0.5) * 1.6,
        1.2 + Math.random() * 2.9 * power,
        (Math.random() - 0.5) * 2.4
      );
      spawned++;
      if (spawned >= count) break;
    }

    // Stylized crimson manga blood spray (toggled cleanly via Settings -> Show Blood!)
    if (this.showBlood && fxKind !== 'parry') {
      if (fxKind === 'heavy' || fxKind === 'finisher' || fxKind === 'player_hit') {
        this.spawnMangaSprite(
          this.fxTex.bloodSplash,
          hitPos.clone().add(new THREE.Vector3(dirX * 0.14, 0.05, 0.04)),
          fxKind === 'finisher' ? 0.55 : 0.36,
          (fxKind === 'finisher' ? 1.55 : 1.15) * power,
          0.26,
          0xffffff,
          Math.random() * Math.PI * 2,
          dirX * 1.15,
          0.35
        );
      }

      const dropGoal =
        fxKind === 'finisher'
          ? 28
          : fxKind === 'heavy' || fxKind === 'player_hit'
            ? 15
            : 6;
      let drops = 0;
      for (const b of this.bloodPool) {
        if (b.active) continue;
        b.active = true;
        b.age = 0;
        b.life = 0.38 + Math.random() * 0.32;
        b.scale = (0.65 + Math.random() * 0.85) * power;
        b.gravity = 13.2;
        b.pos.copy(origin).add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.14,
            (Math.random() - 0.5) * 0.14,
            (Math.random() - 0.5) * 0.12
          )
        );
        b.vel.set(
          dirX * (2.4 + Math.random() * 4.4) * power + (Math.random() - 0.5) * 1.3,
          1.3 + Math.random() * 2.8 * power,
          (Math.random() - 0.5) * 2.1
        );
        drops++;
        if (drops >= dropGoal) break;
      }
    }
  }

  public emitFootScuff(x: number, z: number, count = 6): void {
    let spawned = 0;
    for (const slot of this.dustPool) {
      if (slot.active) continue;
      slot.active = true;
      slot.age = 0;
      slot.life = 0.38 + Math.random() * 0.24;
      slot.startScale = 0.22 + Math.random() * 0.14;
      slot.endScale = 0.55 + Math.random() * 0.35;
      slot.vel.set((Math.random() - 0.5) * 1.8, 0.35 + Math.random() * 0.55, (Math.random() - 0.5) * 1.4);
      slot.spin = (Math.random() - 0.5) * 2.5;

      const mat = slot.sprite.material as THREE.SpriteMaterial;
      mat.opacity = 0.95;
      mat.rotation = Math.random() * Math.PI * 2;
      slot.sprite.position.set(x + (Math.random() - 0.5) * 0.36, 0.12, z + (Math.random() - 0.5) * 0.28);
      slot.sprite.scale.setScalar(slot.startScale);
      slot.sprite.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public emitKoGroundSlam(x: number, z: number, intensity = 1.0): void {
    const dustCount = Math.round(10 * Math.min(1.4, intensity));
    let spawned = 0;
    for (const slot of this.dustPool) {
      if (slot.active) continue;
      const angle = (spawned / Math.max(1, dustCount)) * Math.PI * 2 + Math.random() * 0.4;
      const speed = (1.6 + Math.random() * 2.1) * intensity;
      slot.active = true;
      slot.age = 0;
      slot.life = 0.52 + Math.random() * 0.34;
      slot.startScale = (0.3 + Math.random() * 0.16) * intensity;
      slot.endScale = (0.85 + Math.random() * 0.48) * intensity;
      slot.vel.set(Math.cos(angle) * speed, 0.42 + Math.random() * 0.65 * intensity, Math.sin(angle) * speed * 0.72);
      slot.spin = (Math.random() - 0.5) * 3.0;

      const mat = slot.sprite.material as THREE.SpriteMaterial;
      mat.opacity = 0.96;
      mat.rotation = Math.random() * Math.PI * 2;
      slot.sprite.position.set(x + Math.cos(angle) * 0.22, 0.14, z + Math.sin(angle) * 0.16);
      slot.sprite.scale.setScalar(slot.startScale);
      slot.sprite.visible = true;
      spawned++;
      if (spawned >= dustCount) break;
    }

    if (intensity >= 0.9) {
      this.spawnMangaSprite(
        this.fxTex.shockArc,
        new THREE.Vector3(x, 0.24, z + 0.15),
        0.55,
        1.75 * intensity,
        0.26,
        0xfff4d4,
        0,
        0,
        0.4
      );
    }

    // Concrete impact debris shards
    const shardGoal = Math.round(10 * intensity);
    let shards = 0;
    for (const p of this.shardPool) {
      if (p.active) continue;
      const a = Math.random() * Math.PI * 2;
      p.active = true;
      p.age = 0;
      p.life = 0.26 + Math.random() * 0.22;
      p.scale = (0.65 + Math.random() * 0.7) * intensity;
      p.gravity = 13.0;
      p.pos.set(x + Math.cos(a) * 0.18, 0.12, z + Math.sin(a) * 0.15);
      p.vel.set(Math.cos(a) * (2.2 + Math.random() * 3.2) * intensity, 1.8 + Math.random() * 2.6 * intensity, Math.sin(a) * 2.2);
      shards++;
      if (shards >= shardGoal) break;
    }
  }

  public clearKoCutsceneFx(): void {
    for (const r of this.koRings3D) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const h of this.koWinnerHalos) {
      h.active = false;
      h.mesh.visible = false;
    }
  }

  /**
   * High-impact 3D KO Cutscene VFX differentiated across Standard, VIP Mythic, and Superhero tiers!
   */
  public emitKoCutsceneFx(
    impactPos: THREE.Vector3,
    winnerPos: THREE.Vector3,
    tier: 'standard' | 'vip' | 'hero',
    vipSet: VipGearSetId | null,
    primaryHex: number,
    secondaryHex: number
  ): void {
    this.clearKoCutsceneFx();

    // 1. Staggered 3D Volumetric Shockwave Rings blasting from the KO impact point
    const ringConfigs =
      tier === 'hero'
        ? [
            { rx: Math.PI / 2, ry: 0, delay: 0, life: 0.72, end: 5.8, col: primaryHex, spin: 3.5 },
            { rx: Math.PI / 2 + 0.58, ry: 0.35, delay: 0.06, life: 0.78, end: 5.2, col: secondaryHex, spin: -4.2 },
            { rx: Math.PI / 2 - 0.55, ry: -0.4, delay: 0.13, life: 0.84, end: 4.8, col: 0xffffff, spin: 5.0 },
            { rx: 0.12, ry: 0.25, delay: 0.04, life: 0.65, end: 4.4, col: primaryHex, spin: 2.8 },
          ]
        : tier === 'vip'
          ? [
              { rx: Math.PI / 2, ry: 0, delay: 0, life: 0.75, end: 5.1, col: primaryHex, spin: 2.2 },
              { rx: Math.PI / 2 + 0.42, ry: 0.2, delay: 0.08, life: 0.8, end: 4.4, col: secondaryHex, spin: -2.8 },
              { rx: Math.PI / 2 - 0.32, ry: -0.2, delay: 0.16, life: 0.85, end: 3.9, col: 0xffe885, spin: 2.4 },
            ]
          : [
              { rx: Math.PI / 2, ry: 0, delay: 0, life: 0.58, end: 3.9, col: primaryHex, spin: 1.5 },
              { rx: 0.18, ry: 0.1, delay: 0.05, life: 0.5, end: 3.1, col: 0xfff4d4, spin: -1.4 },
            ];

    for (let i = 0; i < ringConfigs.length && i < this.koRings3D.length; i++) {
      const cfg = ringConfigs[i];
      const slot = this.koRings3D[i];
      slot.active = true;
      slot.delay = cfg.delay;
      slot.age = 0;
      slot.life = cfg.life;
      slot.startScale = 0.28;
      slot.endScale = cfg.end;
      slot.riseSpeed = 0;
      slot.spinSpeed = cfg.spin;
      slot.mat.color.setHex(cfg.col);
      slot.mat.opacity = 0;
      slot.mesh.position.set(impactPos.x, Math.max(0.28, impactPos.y), impactPos.z);
      slot.mesh.rotation.set(cfg.rx, cfg.ry, 0);
      slot.mesh.scale.setScalar(slot.startScale);
      slot.mesh.visible = cfg.delay <= 0;
    }

    // 2. Signature oversized Manga/Elemental Finisher Starburst right on impact!
    const sigTex =
      vipSet === 'barongsai'
        ? this.fxTex.dragonFlameBurst
        : vipSet === 'gatotkaca'
          ? this.fxTex.wayangThunder
          : vipSet === 'oni_shogun'
            ? this.fxTex.katanaXSlash
            : vipSet === 'iron_striker'
              ? this.fxTex.repulsorRing
              : vipSet === 'street_arachnid'
                ? this.fxTex.spiderWebSplat
                : vipSet === 'captain_sentinel'
                  ? this.fxTex.sentinelShieldStar
                  : vipSet === 'gold_sovereign'
                    ? this.fxTex.sovereignSunburst
                    : this.fxTex.animeStar;

    const mainScale = tier === 'hero' ? 3.55 : tier === 'vip' ? 3.15 : 2.35;
    this.spawnMangaSprite(sigTex, impactPos, 0.55, mainScale, 0.42, 0xffffff, 0, 0, tier === 'hero' ? 2.4 : 1.4);
    if (tier !== 'standard') {
      this.spawnMangaSprite(
        this.fxTex.lightningBolt,
        impactPos.clone().add(new THREE.Vector3(0, 0.35, 0.15)),
        0.5,
        mainScale * 0.92,
        0.36,
        secondaryHex,
        0,
        0.8,
        -2.0
      );
      this.spawnMangaSprite(
        this.fxTex.animeStar,
        impactPos,
        0.45,
        mainScale * 0.85,
        0.3,
        primaryHex,
        0,
        0,
        1.6
      );
    }

    // 3. Ascending 3D Winner Aura Halos for VIP & HERO during their victorious camera close-up!
    if (tier !== 'standard') {
      const haloCount = tier === 'hero' ? 4 : 3;
      for (let i = 0; i < haloCount && i < this.koWinnerHalos.length; i++) {
        const h = this.koWinnerHalos[i];
        h.active = true;
        h.delay = 0.55 + i * 0.24;
        h.age = 0;
        h.life = tier === 'hero' ? 1.55 : 1.45;
        h.startScale = tier === 'hero' ? 0.72 + i * 0.14 : 0.88 + i * 0.16;
        h.endScale = tier === 'hero' ? 1.75 + i * 0.2 : 1.55 + i * 0.15;
        h.riseSpeed = tier === 'hero' ? 1.85 : 1.25;
        h.spinSpeed = (i % 2 === 0 ? 1 : -1) * (tier === 'hero' ? 5.6 : 2.8);
        h.mat.color.setHex(i % 2 === 0 ? primaryHex : secondaryHex);
        h.mat.opacity = 0;
        h.mesh.position.set(winnerPos.x, 0.18, winnerPos.z);
        h.mesh.rotation.set(Math.PI / 2 + (tier === 'hero' ? (i - 1.5) * 0.22 : 0), 0, 0);
        h.mesh.scale.setScalar(h.startScale);
        h.mesh.visible = false;
      }
    }

    // 4. Celebratory skyward shard fountain erupting around the KO / Winner!
    const fountainCount = tier === 'hero' ? 28 : tier === 'vip' ? 22 : 12;
    let spawned = 0;
    for (const p of this.shardPool) {
      if (p.active) continue;
      const a = (spawned / fountainCount) * Math.PI * 2 + Math.random() * 0.3;
      const radial = (tier === 'hero' ? 2.6 : tier === 'vip' ? 2.1 : 1.6) + Math.random() * 2.4;
      const anchor = spawned % 2 === 0 ? impactPos : winnerPos;
      p.active = true;
      p.age = 0;
      p.life = (tier === 'standard' ? 0.45 : 0.85) + Math.random() * 0.45;
      p.scale = (tier === 'hero' ? 1.45 : tier === 'vip' ? 1.25 : 0.9) + Math.random() * 0.6;
      p.gravity = tier === 'standard' ? 11.5 : 5.2; // low-gravity dramatic slow-fall embers for VIP/HERO!
      p.pos.set(anchor.x + Math.cos(a) * 0.35, 0.35 + Math.random() * 0.9, anchor.z + Math.sin(a) * 0.35);
      p.vel.set(Math.cos(a) * radial, 2.8 + Math.random() * 3.8, Math.sin(a) * radial);
      spawned++;
      if (spawned >= fountainCount) break;
    }
  }

  public emitBreathVapor(origin: THREE.Vector3, facingDir: number): void {
    if (this.timeOfDay !== 'night' && this.weather === 'clear') return;
    const slot = this.dustPool.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = 0.55;
    slot.startScale = 0.16;
    slot.endScale = 0.34;
    slot.vel.set(facingDir * 0.45, 0.26, 0);
    slot.spin = 0.5;
    (slot.sprite.material as THREE.SpriteMaterial).opacity = 0.55;
    slot.sprite.position.copy(origin);
    slot.sprite.scale.setScalar(slot.startScale);
    slot.sprite.visible = true;
  }

  public update(dt: number, realDt = dt): void {
    // Animate Manga/Anime Hit FX sprites (snappy anime pop-in & crisp dissolve)
    for (const slot of this.mangaFxPool) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.life) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const t = slot.age / slot.life;
      const easeOut = 1 - Math.pow(1 - t, 3);
      slot.sprite.position.addScaledVector(slot.vel, dt);
      slot.sprite.scale.setScalar(THREE.MathUtils.lerp(slot.startScale, slot.endScale, easeOut));
      const mat = slot.sprite.material as THREE.SpriteMaterial;
      mat.rotation += slot.spin * dt;
      mat.opacity = t < 0.65 ? 1.0 : 1.0 - (t - 0.65) / 0.35;
    }

    // Animate 3D Volumetric KO Shockwave Rings (driven by realDt so they sync crisply with the 3D KO camera!)
    const koDt = realDt * 0.85;
    for (const r of this.koRings3D) {
      if (!r.active) continue;
      if (r.delay > 0) {
        r.delay -= koDt;
        if (r.delay <= 0) r.mesh.visible = true;
        continue;
      }
      r.age += koDt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      const easeOut = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startScale, r.endScale, easeOut));
      r.mesh.rotation.z += r.spinSpeed * koDt;
      r.mat.opacity = Math.pow(1 - t, 1.45) * 0.92;
    }

    // Animate Ascending 3D Winner Aura Halos (VIP & HERO)
    for (const h of this.koWinnerHalos) {
      if (!h.active) continue;
      if (h.delay > 0) {
        h.delay -= realDt;
        if (h.delay <= 0) h.mesh.visible = true;
        continue;
      }
      h.age += realDt;
      if (h.age >= h.life) {
        h.active = false;
        h.mesh.visible = false;
        continue;
      }
      const t = h.age / h.life;
      h.mesh.position.y += h.riseSpeed * realDt;
      h.mesh.scale.setScalar(THREE.MathUtils.lerp(h.startScale, h.endScale, Math.sqrt(t)));
      h.mesh.rotation.z += h.spinSpeed * realDt;
      h.mat.opacity = (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8) * 0.85;
    }

    // Animate Black-Outlined Street Generals Dust Puffs
    for (const slot of this.dustPool) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.life) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const t = slot.age / slot.life;
      slot.sprite.position.addScaledVector(slot.vel, dt);
      slot.vel.multiplyScalar(Math.max(0, 1 - dt * 4.2));
      slot.sprite.scale.setScalar(THREE.MathUtils.lerp(slot.startScale, slot.endScale, Math.sqrt(t)));
      const mat = slot.sprite.material as THREE.SpriteMaterial;
      mat.rotation += slot.spin * dt;
      mat.opacity = (1 - t) * 0.92;
    }

    if (this.rainMesh.visible) {
      const isStorm = this.weather === 'storm';
      const slant = isStorm ? 0.28 : 0.14;
      const spdMul = isStorm ? 1.38 : 1.0;
      this.dummy.rotation.set(0, 0, -slant);
      this.dummy.scale.set(isStorm ? 1.15 : 1, isStorm ? 1.38 : 1, 1);
      for (let i = 0; i < this.activeRainCount; i++) {
        const ix = i * 3;
        const spd = this.rainSpeeds[i] * spdMul;
        this.rainPositions[ix] -= spd * slant * dt;
        this.rainPositions[ix + 1] -= spd * dt;
        if (this.rainPositions[ix + 1] < 0) {
          this.rainPositions[ix] = (Math.random() - 0.5) * 18 + (isStorm ? 2.4 : 1.0);
          this.rainPositions[ix + 1] = 7.4 + Math.random() * 1.4;
          this.rainPositions[ix + 2] = (Math.random() - 0.5) * 9.0;
        }
        this.dummy.position.set(
          this.rainPositions[ix],
          this.rainPositions[ix + 1],
          this.rainPositions[ix + 2]
        );
        this.dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Update ink shards
    let dirty = false;
    for (let i = 0; i < this.shardPool.length; i++) {
      const p = this.shardPool[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life || p.pos.y < 0.01) {
        p.active = false;
        this.dummy.position.set(0, -20, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.shardMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.age / p.life;
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.set(p.age * 7, p.age * 5, Math.atan2(p.vel.y, p.vel.x));
      this.dummy.scale.setScalar(Math.max(0.001, p.scale * (1 - t * 0.8)));
      this.dummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (dirty) this.shardMesh.instanceMatrix.needsUpdate = true;

    // Update flying crimson blood droplets -> spawn flat splat decal when hitting asphalt!
    if (this.showBlood) {
      let bloodDirty = false;
      for (let i = 0; i < this.bloodPool.length; i++) {
        const b = this.bloodPool[i];
        if (!b.active) continue;
        bloodDirty = true;
        b.age += dt;
        b.vel.y -= b.gravity * dt;
        b.pos.addScaledVector(b.vel, dt);

        if (b.pos.y <= 0.025 || b.age >= b.life) {
          if (b.pos.y <= 0.03 && Math.random() < 0.42) {
            this.placeBloodDecal(b.pos.x, b.pos.z, Math.min(1.3, b.scale * 0.72));
          }
          b.active = false;
          this.dummy.position.set(0, -20, 0);
          this.dummy.scale.setScalar(0.0001);
          this.dummy.updateMatrix();
          this.bloodMesh.setMatrixAt(i, this.dummy.matrix);
          continue;
        }

        const t = b.age / b.life;
        this.dummy.position.copy(b.pos);
        this.dummy.rotation.set(0, 0, Math.atan2(b.vel.y, b.vel.x) - Math.PI * 0.5);
        this.dummy.scale.setScalar(Math.max(0.001, b.scale * (1 - t * 0.45)));
        this.dummy.updateMatrix();
        this.bloodMesh.setMatrixAt(i, this.dummy.matrix);
      }
      if (bloodDirty) this.bloodMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
