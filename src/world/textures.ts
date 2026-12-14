import * as THREE from 'three';
import { CostumeDefinition } from '../data/costumes';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [canvas, ctx];
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

/**
 * Stylized Street Generals / manga-inked urban asphalt texture.
 */
export function createAsphaltTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = '#5c5a55';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 24; i++) {
    const x = hash2d(i, 1) * size;
    const y = hash2d(i, 2) * size;
    const w = 26 + hash2d(i, 3) * 60;
    const h = 18 + hash2d(i, 4) * 48;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.045)' : 'rgba(20, 22, 26, 0.075)';
    ctx.fillRect(x, y, w, h);
  }

  for (let i = 0; i < 320; i++) {
    const x = hash2d(i, 11) * size;
    const y = hash2d(i, 17) * size;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(18, 19, 22, 0.22)' : 'rgba(235, 228, 215, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(22, 23, 27, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(size, 128);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, size);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(16, 17, 20, 0.72)';
  for (let i = 0; i < 4; i++) {
    let cx = hash2d(i * 13, 4) * size;
    let cy = hash2d(i * 9, 19) * size;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (hash2d(i * 29 + s, 3) - 0.5) * 42;
      cy += (hash2d(i * 19 + s, 7) - 0.5) * 42;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 4);
  tex.anisotropy = 4;
  return tex;
}

export function createSidewalkTexture(): THREE.CanvasTexture {
  const size = 192;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = '#928c81';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(20,20,24,0.08)';
    ctx.fillRect(hash2d(i, 5) * size, hash2d(i, 8) * size, 42, 34);
  }

  ctx.strokeStyle = '#202126';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 2);
  return tex;
}

export function createShopSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  textHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 144);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 120);

  ctx.strokeStyle = '#0e0f13';
  ctx.lineWidth = 10;
  ctx.strokeRect(3, 3, 506, 138);

  ctx.fillStyle = textHex;
  ctx.font = '700 44px "Chakra Petch", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "Space Grotesk", sans-serif';
  ctx.fillText(subtitle, 256, 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 96;
  const [canvas, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 11, 15, 0.72)');
  grad.addColorStop(0.62, 'rgba(10, 11, 15, 0.42)');
  grad.addColorStop(1, 'rgba(10, 11, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface GarmentTextureSet {
  torsoMap: THREE.CanvasTexture;
  sleeveMap: THREE.CanvasTexture;
  pantsMap: THREE.CanvasTexture;
  shoeMap: THREE.CanvasTexture;
}

const garmentCache = new Map<string, GarmentTextureSet>();

/**
 * Exact UV-aligned 512x512 Front/Back Garment Texture System for fighter_base.glb!
 * Driven dynamically by `costume.pattern`, `pantsStyle`, `shoeStyle`, `skinTone` & custom palette colors
 * so BOTH all 18 presets AND any player-created Custom Studio outfits render with authentic detail.
 */
export function getCostumeGarmentTextures(
  costume: CostumeDefinition,
  skinTone = '#c89570'
): GarmentTextureSet {
  const pantsStyle = costume.pantsStyle ?? 'cargo';
  const shoeStyle = costume.shoeStyle ?? 'sneakers';
  const soleCol = costume.soleColor ?? '#eee9df';
  const cacheKey = `${costume.pattern}|${pantsStyle}|${shoeStyle}|${costume.torsoColor}|${costume.accentColor}|${costume.undershirtColor ?? ''}|${costume.pantsColor}|${costume.shoeColor}|${soleCol}|${skinTone}`;
  const cached = garmentCache.get(cacheKey);
  if (cached) return cached;

  if (garmentCache.size > 48) {
    const firstKey = garmentCache.keys().next().value;
    if (firstKey) {
      const old = garmentCache.get(firstKey);
      old?.torsoMap.dispose();
      old?.sleeveMap.dispose();
      old?.pantsMap.dispose();
      old?.shoeMap.dispose();
      garmentCache.delete(firstKey);
    }
  }

  const W = 512;
  const H = 512;
  const FX = 384; // Front chest center X
  const BX = 128; // Back center X

  const [cT, ctx] = createCanvas(W, H);
  const [cS, ctxS] = createCanvas(256, 256);
  const [cP, ctxP] = createCanvas(256, 256);
  const [cSh, ctxSh] = createCanvas(512, 512);

  const mainCol = costume.torsoColor;
  const darkCol = shadeHex(mainCol, 0.76);
  const lightCol = shadeHex(mainCol, 1.2);
  const accCol = costume.accentColor;
  const underCol = costume.undershirtColor ?? '#1b1d22';

  // Base fills
  ctx.fillStyle = mainCol;
  ctx.fillRect(0, 0, W, H);
  ctxS.fillStyle = mainCol;
  ctxS.fillRect(0, 0, 256, 256);
  ctxP.fillStyle = costume.pantsColor;
  ctxP.fillRect(0, 0, 256, 256);

  const drawMangaSeams = (alpha = 0.32) => {
    // Subtle top shoulder comic cel-highlight + under-hem shading for richer 3D garment volume
    const topLight = ctx.createLinearGradient(0, 0, 0, 145);
    topLight.addColorStop(0, 'rgba(255, 250, 240, 0.11)');
    topLight.addColorStop(1, 'rgba(255, 250, 240, 0)');
    ctx.fillStyle = topLight;
    ctx.fillRect(0, 0, W, 145);

    const botShade = ctx.createLinearGradient(0, H - 72, 0, H);
    botShade.addColorStop(0, 'rgba(10, 11, 15, 0)');
    botShade.addColorStop(1, 'rgba(10, 11, 15, 0.18)');
    ctx.fillStyle = botShade;
    ctx.fillRect(0, H - 72, W, 72);

    ctx.strokeStyle = `rgba(12, 13, 18, ${alpha})`;
    ctx.lineWidth = 3;
    for (const sx of [2, 256, 510]) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, H);
      ctx.stroke();
    }
    for (const cy of [290, 365, 435]) {
      ctx.beginPath();
      ctx.moveTo(FX - 78, cy);
      ctx.quadraticCurveTo(FX, cy + 16, FX + 78, cy + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(BX - 74, cy + 8);
      ctx.quadraticCurveTo(BX, cy - 10, BX + 74, cy + 6);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(12, 13, 18, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H - 14);
    ctx.lineTo(W, H - 14);
    ctx.stroke();
  };

  switch (costume.pattern) {
    case 'ojol': {
      const jetBlack = underCol || '#15181c';
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = jetBlack;
      ctx.fillRect(0, 0, W, 118);
      ctx.fillRect(0, 290, 68, 222);
      ctx.fillRect(444, 290, 68, 222);
      ctx.fillRect(190, 290, 132, 222);
      ctx.fillRect(0, 442, W, 70);

      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 92, 118, 184, 52);
      ctx.fillRect(BX - 92, 118, 184, 52);

      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 115, W, 7);
      ctx.fillRect(0, 439, W, 6);

      ctx.fillStyle = accCol;
      ctx.fillRect(0, 124, W, 15);
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 139, W, 4);

      ctx.fillStyle = '#111317';
      ctx.fillRect(FX - 7, 30, 14, 482);
      ctx.fillStyle = '#d2dbe0';
      ctx.fillRect(FX - 2, 30, 4, 482);
      ctx.fillStyle = '#eef4f7';
      ctx.fillRect(FX - 6, 86, 12, 24);
      ctx.strokeStyle = '#0b0c10';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(FX - 6, 86, 12, 24);

      // Front circular rider emblem
      ctx.beginPath();
      ctx.arc(FX + 48, 188, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0b0c10';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(FX + 48, 188, 12, 0.35, Math.PI * 2 - 0.35);
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(FX + 48, 188, 5, 0, Math.PI * 2);
      ctx.fillStyle = mainCol;
      ctx.fill();

      for (const sgn of [-1, 1]) {
        ctx.strokeStyle = '#0e1014';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(FX + sgn * 34, 330);
        ctx.lineTo(FX + sgn * 76, 412);
        ctx.stroke();
        ctx.strokeStyle = accCol;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Back emblem
      ctx.beginPath();
      ctx.arc(BX, 225, 48, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0b0c10';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(BX, 225, 29, 0.45, Math.PI * 2 - 0.45);
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(BX, 225, 11, 0, Math.PI * 2);
      ctx.fillStyle = mainCol;
      ctx.fill();

      ctx.fillStyle = accCol;
      ctx.fillRect(BX - 72, 304, 144, 16);
      ctx.strokeStyle = '#0b0c10';
      ctx.lineWidth = 3;
      ctx.strokeRect(BX - 72, 304, 144, 16);

      // Sleeve
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = jetBlack;
      ctxS.fillRect(0, 0, 256, 62);
      ctxS.fillRect(0, 198, 256, 58);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 178, 256, 18);
      ctxS.fillStyle = '#0b0c10';
      ctxS.fillRect(0, 60, 256, 5);
      ctxS.fillRect(0, 174, 256, 5);
      ctxS.fillRect(0, 196, 256, 5);
      drawMangaSeams(0.28);
      break;
    }

    case 'batik': {
      const drawBatikPattern = (c: CanvasRenderingContext2D, w: number, h: number) => {
        c.fillStyle = mainCol;
        c.fillRect(0, 0, w, h);
        for (let off = -h; off < w + h; off += 46) {
          c.strokeStyle = accCol;
          c.lineWidth = 8;
          c.beginPath();
          for (let t = 0; t <= h; t += 10) {
            const x = off + t * 0.85 + Math.sin(t * 0.14) * 9;
            if (t === 0) c.moveTo(x, t);
            else c.lineTo(x, t);
          }
          c.stroke();
          c.strokeStyle = shadeHex(accCol, 1.18);
          c.lineWidth = 2.5;
          c.stroke();
          c.fillStyle = accCol;
          for (let t = 14; t < h; t += 34) {
            const mx = off + t * 0.85 + 22;
            c.beginPath();
            c.arc(mx, t, 4.2, 0, Math.PI * 2);
            c.fill();
          }
        }
      };
      drawBatikPattern(ctx, W, H);
      drawBatikPattern(ctxS, 256, 256);

      ctxS.fillStyle = darkCol;
      ctxS.fillRect(0, 206, 256, 50);
      ctxS.strokeStyle = '#0e0f13';
      ctxS.lineWidth = 5;
      ctxS.strokeRect(0, 206, 256, 50);

      ctx.fillStyle = underCol;
      ctx.fillRect(FX - 34, 48, 68, H - 48);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 2;
      for (let rx = FX - 26; rx <= FX + 26; rx += 8) {
        ctx.beginPath();
        ctx.moveTo(rx, 50);
        ctx.lineTo(rx, H);
        ctx.stroke();
      }
      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 48, 40, 15, H - 40);
      ctx.fillRect(FX + 33, 40, 15, H - 40);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 48, 40, 15, H - 40);
      ctx.strokeRect(FX + 33, 40, 15, H - 40);
      ctx.fillStyle = accCol;
      for (let by = 110; by <= 440; by += 72) {
        ctx.beginPath();
        ctx.arc(FX + 40, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawMangaSeams(0.32);
      break;
    }

    case 'denim': {
      const drawDenim = (c: CanvasRenderingContext2D, w: number, h: number) => {
        c.fillStyle = mainCol;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(210, 230, 250, 0.08)';
        c.lineWidth = 2;
        for (let i = -h; i < w + h; i += 10) {
          c.beginPath();
          c.moveTo(i, 0);
          c.lineTo(i + h, h);
          c.stroke();
        }
        const fade = c.createRadialGradient(w * 0.75, h * 0.45, 20, w * 0.75, h * 0.45, 190);
        fade.addColorStop(0, 'rgba(180, 210, 240, 0.2)');
        fade.addColorStop(1, 'rgba(10, 18, 30, 0.16)');
        c.fillStyle = fade;
        c.fillRect(0, 0, w, h);
      };
      drawDenim(ctx, W, H);
      drawDenim(ctxS, 256, 256);

      ctxS.fillStyle = lightCol;
      ctxS.fillRect(0, 206, 256, 50);
      ctxS.strokeStyle = accCol;
      ctxS.setLineDash([7, 5]);
      ctxS.lineWidth = 3;
      ctxS.strokeRect(4, 210, 248, 42);
      ctxS.setLineDash([]);

      ctx.fillStyle = underCol;
      ctx.fillRect(FX - 30, 44, 60, H - 44);
      ctx.strokeStyle = '#111216';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 30, 44, 60, H - 44);

      for (const sgn of [-1, 1]) {
        const px = FX + sgn * 56;
        ctx.fillStyle = darkCol;
        ctx.fillRect(px - 24, 148, 48, 56);
        ctx.strokeStyle = '#0e1014';
        ctx.setLineDash([]);
        ctx.lineWidth = 3.5;
        ctx.strokeRect(px - 24, 148, 48, 56);
        ctx.beginPath();
        ctx.moveTo(px - 24, 148);
        ctx.lineTo(px, 174);
        ctx.lineTo(px + 24, 148);
        ctx.closePath();
        ctx.fillStyle = lightCol;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, 165, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = accCol;
        ctx.fill();
        ctx.strokeStyle = accCol;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - sgn * 16, 206);
        ctx.lineTo(px - sgn * 8, H - 24);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(BX - 95, 132);
      ctx.lineTo(BX + 95, 132);
      ctx.stroke();
      drawMangaSeams(0.32);
      break;
    }

    case 'pangsi': {
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < H; y += 8) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.strokeStyle = '#2d3038';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(FX, 40); ctx.lineTo(FX, 390); ctx.stroke();
      for (let by = 105; by <= 345; by += 60) {
        ctx.strokeStyle = '#3b3f4a';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(FX - 24, by); ctx.lineTo(FX + 24, by); ctx.stroke();
        ctx.fillStyle = '#535866';
        ctx.beginPath(); ctx.arc(FX, by, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 412, W, 100);
      ctx.fillStyle = '#e5b856';
      for (let sx = 16; sx < W; sx += 32) {
        ctx.beginPath();
        ctx.moveTo(sx, 434);
        ctx.lineTo(sx + 12, 460);
        ctx.lineTo(sx, 486);
        ctx.lineTo(sx - 12, 460);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 410, W, 6);
      // Polished golden traditional sleeve cuffs on Pangsi!
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 206, 256, 50);
      ctxS.fillStyle = '#e5b856';
      ctxS.fillRect(0, 214, 256, 8);
      ctxS.fillRect(0, 240, 256, 8);
      ctxS.fillStyle = '#0b0c10';
      ctxS.fillRect(0, 204, 256, 5);
      drawMangaSeams(0.35);
      break;
    }

    case 'fleece': {
      ctx.fillStyle = darkCol;
      ctx.fillRect(0, 452, W, 60);
      ctxS.fillStyle = darkCol;
      ctxS.fillRect(0, 206, 256, 50);
      // Contrast rib cuff highlight + shoulder seam line
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 204, 256, 6);

      // Drawstring metal eyelets + thick cords
      for (const sgn of [-1, 1]) {
        const dx = FX + sgn * 18;
        ctx.fillStyle = '#c8d0dc';
        ctx.beginPath(); ctx.arc(dx, 56, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0b0c10'; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = accCol;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx, 56);
        ctx.quadraticCurveTo(dx + sgn * 5, 130, dx - sgn * 3, 212);
        ctx.stroke();
        ctx.fillStyle = '#b9c0cc';
        ctx.fillRect(dx - sgn * 3 - 4, 210, 8, 16);
      }

      // Small chest streetwear badge
      ctx.fillStyle = accCol;
      ctx.fillRect(FX + 36, 138, 42, 16);
      ctx.fillStyle = '#0d0e12';
      ctx.font = '900 11px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('24H', FX + 57, 150);

      // Kangaroo pocket with crisp top double-stitching
      ctx.fillStyle = darkCol;
      ctx.beginPath();
      ctx.moveTo(FX - 78, 336);
      ctx.lineTo(FX + 78, 336);
      ctx.lineTo(FX + 96, 446);
      ctx.lineTo(FX - 96, 446);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0c0d11';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      // Bold graphic back box logo (polished!)
      ctx.strokeStyle = accCol;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 5;
      ctx.strokeRect(BX - 56, 152, 112, 132);
      ctx.fillStyle = accCol;
      ctx.font = '900 26px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STREET', BX, 210);
      ctx.fillText('CLUB', BX, 242);
      ctx.fillRect(BX - 36, 256, 72, 8);
      ctx.globalAlpha = 1;
      drawMangaSeams(0.38);
      break;
    }

    case 'leather': {
      ctx.fillStyle = 'rgba(205, 218, 235, 0.14)';
      ctx.fillRect(FX - 92, 92, 184, 34);
      ctx.fillRect(BX - 88, 98, 176, 30);
      ctxS.fillStyle = 'rgba(205, 218, 235, 0.14)';
      ctxS.fillRect(28, 32, 46, 190);

      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 34, 42);
      ctx.lineTo(FX + 34, 42);
      ctx.lineTo(FX + 8, 178);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lightCol;
      ctx.strokeStyle = '#090a0d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(FX - 34, 46);
      ctx.lineTo(FX - 78, 118);
      ctx.lineTo(FX - 52, 186);
      ctx.lineTo(FX + 6, 182);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(FX + 34, 46);
      ctx.lineTo(FX + 68, 118);
      ctx.lineTo(FX + 28, 182);
      ctx.lineTo(FX + 6, 182);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = accCol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(FX + 24, 152);
      ctx.lineTo(FX - 18, 468);
      ctx.stroke();

      ctx.fillStyle = accCol;
      for (const [sx, sy] of [[FX - 62, 120], [FX + 54, 120], [FX - 46, 172]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(FX + 24, 212); ctx.lineTo(FX + 74, 242); ctx.stroke();
      ctx.fillStyle = '#0e1014';
      ctx.fillRect(0, 444, W, 42);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 5;
      ctx.strokeRect(FX - 18, 450, 36, 30);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(118, 172, 10, 72);
      drawMangaSeams(0.4);
      break;
    }

    case 'techwear': {
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < W; i += 24) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke();
      }
      ctx.fillStyle = darkCol;
      ctx.fillRect(0, 0, W, 96);
      ctx.fillRect(FX - 24, 48, 48, H - 48);

      ctx.fillStyle = '#0e1014';
      ctx.fillRect(FX - 96, 178, 192, 22);
      ctx.fillRect(FX - 96, 242, 192, 22);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 16, 173, 32, 32);
      ctx.fillRect(FX - 16, 237, 32, 32);
      ctx.fillRect(FX + 42, 126, 40, 8);
      ctx.fillRect(FX + 42, 140, 24, 5);
      ctx.fillRect(BX - 68, 168, 136, 10);
      ctx.fillRect(BX - 42, 188, 84, 6);

      ctxS.fillStyle = darkCol;
      ctxS.fillRect(88, 72, 80, 76);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(96, 80, 64, 6);
      ctxS.fillStyle = darkCol;
      ctxS.fillRect(0, 210, 256, 46);
      drawMangaSeams(0.36);
      break;
    }

    case 'canvas': {
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, 38, H);
      ctx.fillRect(474, 0, 38, H);
      ctx.fillRect(218, 0, 76, H);
      ctx.fillStyle = '#f0eadb';
      ctx.fillRect(38, 0, 8, H);
      ctx.fillRect(466, 0, 8, H);
      ctx.fillRect(210, 0, 8, H);
      ctx.fillRect(294, 0, 8, H);

      ctx.strokeStyle = '#f0eadb';
      ctx.lineWidth = 6;
      ctx.strokeRect(FX - 56, 148, 112, 82);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 46, 158, 92, 24);
      ctx.fillStyle = '#f0eadb';
      ctx.font = '900 32px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KO 09', FX, 218);
      ctx.font = '900 84px Impact, sans-serif';
      ctx.fillText('09', BX, 265);
      drawMangaSeams(0.35);
      break;
    }

    case 'wool': {
      ctx.fillStyle = '#e8e2d5';
      ctx.beginPath();
      ctx.moveTo(FX - 28, 36);
      ctx.lineTo(FX + 28, 36);
      ctx.lineTo(FX, 165);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 8, 52);
      ctx.lineTo(FX + 8, 52);
      ctx.lineTo(FX + 12, 148);
      ctx.lineTo(FX, 168);
      ctx.lineTo(FX - 12, 148);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lightCol;
      ctx.strokeStyle = '#090a0d';
      ctx.lineWidth = 4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(FX + sgn * 28, 42);
        ctx.lineTo(FX + sgn * 62, 128);
        ctx.lineTo(FX + sgn * 22, 200);
        ctx.lineTo(FX, 175);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = accCol;
      ctx.beginPath(); ctx.arc(FX + 42, 124, 7, 0, Math.PI * 2); ctx.fill();
      for (const by of [235, 310, 385]) {
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(FX + sgn * 26, by, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0b0c10';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
      ctxS.fillStyle = accCol;
      for (const cx of [100, 128, 156]) {
        ctxS.beginPath(); ctxS.arc(cx, 224, 6, 0, Math.PI * 2); ctxS.fill();
      }
      drawMangaSeams(0.38);
      break;
    }

    case 'varsity': {
      // Letterman varsity jacket: wool body + contrast leather sleeves + snap placket + striped rib!
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 0, 256, 256);
      // Striped varsity sleeve cuff
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 198, 256, 58);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 214, 256, 10);
      ctxS.fillRect(0, 232, 256, 10);

      // Striped collar & bottom rib waistband
      ctx.fillStyle = underCol;
      ctx.fillRect(0, 0, W, 62);
      ctx.fillRect(0, 444, W, 68);
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 460, W, 11);
      ctx.fillRect(0, 480, W, 11);

      // Center snap button placket
      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 12, 56, 24, 392);
      ctx.fillStyle = accCol;
      for (let by = 92; by <= 410; by += 64) {
        ctx.beginPath(); ctx.arc(FX, by, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0d0e12'; ctx.lineWidth = 2; ctx.stroke();
      }

      // Iconic varsity chenille "K" chest letter patch!
      ctx.fillStyle = accCol;
      ctx.font = '900 72px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('K', FX + 54, 206);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 3;
      ctx.strokeText('K', FX + 54, 206);

      // Back street gang varsity arc text!
      ctx.fillStyle = accCol;
      ctx.font = '900 42px Impact, sans-serif';
      ctx.fillText('KEYSTRIKE', BX, 196);
      ctx.font = '900 68px Impact, sans-serif';
      ctx.fillText('88', BX, 276);
      drawMangaSeams(0.32);
      break;
    }

    case 'tracksuit': {
      // Tri-stripe retro athletic track jacket + bold chest chevron + sleeve stripes!
      ctx.fillStyle = darkCol;
      ctx.fillRect(0, 0, W, 74);
      ctx.fillRect(0, 452, W, 60);

      // Chest horizontal twin racing bars
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 154, W, 18);
      ctx.fillRect(0, 182, W, 9);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 152, W, 3);
      ctx.fillRect(0, 172, W, 3);

      // Front zip
      ctx.fillStyle = '#12141a';
      ctx.fillRect(FX - 5, 42, 10, 470);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 2, 42, 4, 470);

      // Tri-stripes running down sleeves!
      ctxS.fillStyle = accCol;
      ctxS.fillRect(102, 0, 12, 256);
      ctxS.fillRect(122, 0, 12, 256);
      ctxS.fillRect(142, 0, 12, 256);
      ctxS.fillStyle = darkCol;
      ctxS.fillRect(0, 210, 256, 46);
      drawMangaSeams(0.3);
      break;
    }

    case 'jersey': {
      // Vibrant Indonesian street futsal/football jersey #10!
      ctx.fillStyle = darkCol;
      for (let x = 0; x < W; x += 64) {
        ctx.fillRect(x, 0, 32, H);
      }
      // Contrast V-neck collar & sleeve bands
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(FX - 46, 20);
      ctx.lineTo(FX + 46, 20);
      ctx.lineTo(FX, 118);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 34, 20);
      ctx.lineTo(FX + 34, 20);
      ctx.lineTo(FX, 96);
      ctx.closePath();
      ctx.fill();

      // Sponsor stripe & chest crest + number 10
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 78, 222, 156, 38);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 78, 222, 156, 38);
      ctx.fillStyle = '#0d0e12';
      ctx.font = '900 26px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BLOK FC', FX, 251);

      ctx.fillStyle = accCol;
      ctx.font = '900 112px Impact, sans-serif';
      ctx.fillText('10', BX, 286);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 5;
      ctx.strokeText('10', BX, 286);

      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 194, 256, 36);
      drawMangaSeams(0.28);
      break;
    }

    case 'suit': {
      // Tailored Yakuza / Underworld Suit with crisp open-collar contrast dress shirt!
      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 38, 36);
      ctx.lineTo(FX + 38, 36);
      ctx.lineTo(FX + 14, 240);
      ctx.lineTo(FX - 14, 240);
      ctx.closePath();
      ctx.fill();

      // Open dress shirt flared collars
      ctx.fillStyle = shadeHex(underCol, 1.15);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 3.5;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(FX + sgn * 34, 40);
        ctx.lineTo(FX + sgn * 74, 108);
        ctx.lineTo(FX + sgn * 36, 152);
        ctx.lineTo(FX + sgn * 18, 92);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      // Tailored blazer lapels + pocket square!
      ctx.fillStyle = lightCol;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(FX + sgn * 42, 68);
        ctx.lineTo(FX + sgn * 66, 158);
        ctx.lineTo(FX + sgn * 12, 248);
        ctx.lineTo(FX + sgn * 12, 168);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      // Pocket square + boss gold lapel pin
      ctx.fillStyle = accCol;
      ctx.fillRect(FX + 42, 178, 32, 12);
      ctx.strokeRect(FX + 42, 178, 32, 12);
      ctx.fillStyle = '#f4c438';
      ctx.beginPath(); ctx.arc(FX - 52, 138, 6, 0, Math.PI * 2); ctx.fill();
      // Blazer buttons
      ctx.fillStyle = '#181a1f';
      ctx.beginPath(); ctx.arc(FX, 290, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(FX, 355, 7, 0, Math.PI * 2); ctx.fill();
      // Subtle embossed Dragon Clan Crest on back of white boss suit!
      ctx.strokeStyle = accCol;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(BX, 218, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(BX, 218, 32, 0.2, Math.PI * 1.65); ctx.stroke();
      ctx.fillStyle = accCol;
      ctx.beginPath(); ctx.arc(BX, 218, 12, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      // Tailored sleeve cuff buttons
      ctxS.fillStyle = '#181a1f';
      for (const cx of [104, 128, 152]) {
        ctxS.beginPath(); ctxS.arc(cx, 224, 5, 0, Math.PI * 2); ctxS.fill();
      }
      drawMangaSeams(0.32);
      break;
    }

    case 'punk': {
      // Studded street punk vest over distressed graphic tee!
      ctx.fillStyle = underCol;
      ctx.fillRect(FX - 44, 40, 88, H - 40);
      // Torn crimson band graphic on chest tee
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(FX, 146);
      ctx.lineTo(FX + 32, 232);
      ctx.lineTo(FX - 32, 232);
      ctx.closePath();
      ctx.fill();
      // Silver pyramid studs down leather vest lapels!
      ctx.fillStyle = '#dfe6ef';
      for (let sy = 96; sy <= 420; sy += 36) {
        ctx.fillRect(FX - 62, sy, 10, 10);
        ctx.fillRect(FX + 52, sy, 10, 10);
      }
      // Back punk stencil cross-lightning emblem
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 9;
      ctx.strokeRect(BX - 56, 154, 112, 144);
      ctx.fillStyle = '#ece7dc';
      ctx.font = '900 44px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RIOT', BX, 240);
      drawMangaSeams(0.38);
      break;
    }

    case 'mechanic': {
      // Oil-weathered garage workwear shirt with chest stripe & name patch!
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 142, W, 24);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 140, W, 4);
      ctx.fillRect(0, 166, W, 4);
      // Center button strip
      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 10, 40, 20, H - 40);
      // White oval mechanic name patch on left chest with crisp lettering!
      ctx.fillStyle = '#f2ede0';
      ctx.beginPath();
      ctx.ellipse(FX + 50, 114, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#14171f';
      ctx.font = '900 13px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MONTIR', FX + 50, 119);
      // Right chest utility pocket + tucked red screwdriver/pen
      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 78, 178, 44, 48);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 3;
      ctx.strokeRect(FX - 78, 178, 44, 48);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 66, 164, 7, 18);
      // Back Bengkel stencil logo!
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 5;
      ctx.strokeRect(BX - 70, 182, 140, 74);
      ctx.fillStyle = '#f2ede0';
      ctx.font = '900 28px Impact, sans-serif';
      ctx.fillText('BENGKEL', BX, 218);
      ctx.fillStyle = accCol;
      ctx.font = '900 20px Impact, sans-serif';
      ctx.fillText('24 JAM', BX, 244);
      // Subtle grease smudges
      ctx.fillStyle = 'rgba(12, 12, 14, 0.28)';
      ctx.beginPath(); ctx.arc(FX - 48, 320, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(FX + 38, 380, 18, 0, Math.PI * 2); ctx.fill();
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 184, 256, 16);
      drawMangaSeams(0.35);
      break;
    }

    case 'cyber': {
      // Neo Jakarta stealth shell with glowing cyan/accent geometric chevrons!
      ctx.fillStyle = darkCol;
      ctx.fillRect(0, 0, W, 108);
      // Glowing accent V-chevrons across chest & back
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(FX - 88, 148);
      ctx.lineTo(FX, 212);
      ctx.lineTo(FX + 88, 148);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(FX - 64, 208);
      ctx.lineTo(FX, 252);
      ctx.lineTo(FX + 64, 208);
      ctx.stroke();
      // Back cyber spine line
      ctx.fillStyle = accCol;
      ctx.fillRect(BX - 7, 116, 14, 270);
      ctx.strokeRect(BX - 52, 152, 104, 104);
      // Sleeve neon tech cuff
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 176, 256, 14);
      ctxS.fillRect(120, 0, 16, 176);
      drawMangaSeams(0.35);
      break;
    }

    case 'barongsai': {
      // Traditional Imperial Barongsai Dragon-Scale Silk Tunic + 24K Gold Brocade & White Fur Cuffs!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Shimmering overlapping dragon scales across torso
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 3;
      for (let row = 0; row < 12; row++) {
        const y = 76 + row * 36;
        const xOff = (row % 2) * 24;
        for (let x = -24; x < W + 48; x += 48) {
          ctx.beginPath();
          ctx.arc(x + xOff, y, 22, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        }
      }
      // Imperial golden cloud collar yoke & vertical placket frog buttons
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, W, 62);
      ctx.fillRect(FX - 12, 62, 24, H - 62);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 62, W, 6);
      ctx.fillRect(FX - 15, 62, 4, H - 62);
      ctx.fillRect(FX + 11, 62, 4, H - 62);
      // Traditional Chinese gold frog clasps down chest
      ctx.fillStyle = '#fff4c2';
      for (let fy = 128; fy <= 368; fy += 60) {
        ctx.fillRect(FX - 34, fy, 68, 10);
        ctx.strokeStyle = '#0d0e12';
        ctx.lineWidth = 3;
        ctx.strokeRect(FX - 34, fy, 68, 10);
      }
      // Imperial medallion on back
      ctx.beginPath();
      ctx.arc(BX, 232, 62, 0, Math.PI * 2);
      ctx.fillStyle = accCol;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0d0e12';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(BX, 232, 40, 0, Math.PI * 2);
      ctx.fillStyle = mainCol;
      ctx.fill();
      ctx.stroke();
      // Sleeve with gold bands + fluffy cream-white Barongsai fur cuff
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 0, 256, 36);
      ctxS.fillRect(0, 174, 256, 22);
      ctxS.fillStyle = '#f7f2e6';
      ctxS.fillRect(0, 198, 256, 58);
      ctxS.fillStyle = '#0d0e12';
      ctxS.fillRect(0, 36, 256, 5);
      ctxS.fillRect(0, 172, 256, 5);
      ctxS.fillRect(0, 196, 256, 5);
      drawMangaSeams(0.32);
      break;
    }

    case 'wayang': {
      // Gatotkaca Besi: Obsidian-Iron Muscle Armor + 24K Javanese Ukiran Gold Filigree!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Sculpted armored pec & ab plate bevels
      ctx.fillStyle = shadeHex(mainCol, 1.32);
      ctx.fillRect(FX - 96, 98, 88, 104);
      ctx.fillRect(FX + 8, 98, 88, 104);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 5;
      ctx.strokeRect(FX - 96, 98, 88, 104);
      ctx.strokeRect(FX + 8, 98, 88, 104);
      // Armored abdominal segments with golden Javanese trim
      for (let ay = 224; ay <= 356; ay += 46) {
        ctx.fillStyle = shadeHex(mainCol, 1.2);
        ctx.fillRect(FX - 62, ay, 124, 34);
        ctx.strokeStyle = accCol;
        ctx.lineWidth = 4;
        ctx.strokeRect(FX - 62, ay, 124, 34);
      }
      // Golden Wayang shoulder collar & royal crimson-gold Dodot hem border
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, W, 54);
      ctx.fillStyle = '#9e1c24';
      ctx.fillRect(0, H - 72, W, 72);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 6;
      for (let gx = 0; gx < W; gx += 42) {
        ctx.beginPath();
        ctx.moveTo(gx, H - 72);
        ctx.lineTo(gx + 21, H - 36);
        ctx.lineTo(gx + 42, H - 72);
        ctx.stroke();
      }
      // Back spine armor plates
      ctx.fillStyle = accCol;
      ctx.fillRect(BX - 18, 96, 36, 260);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4;
      ctx.strokeRect(BX - 18, 96, 36, 260);
      // Sleeve with golden Wayang bracer gauntlets!
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 152, 256, 104);
      ctxS.strokeStyle = '#0d0e12';
      ctxS.lineWidth = 5;
      ctxS.strokeRect(0, 152, 256, 104);
      ctxS.fillStyle = '#4ef2ff';
      ctxS.fillRect(96, 184, 64, 18);
      drawMangaSeams(0.35);
      break;
    }

    case 'samurai': {
      // Cyber Oni Shogun: Layered Obsidian Lamellar Samurai Armor (Oyoroi) + Crimson Lacing & Neon Cyan!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Horizontal overlapping samurai armor lames (Kozane)
      for (let ly = 72; ly < H - 36; ly += 44) {
        ctx.fillStyle = ly % 88 === 0 ? shadeHex(mainCol, 1.24) : mainCol;
        ctx.fillRect(0, ly, W, 38);
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, ly + 36, W, 5);
        // Crimson silk armor lacing (Odoshi) vertical cords!
        ctx.fillStyle = '#c41c28';
        for (let lx = 20; lx < W; lx += 38) {
          ctx.fillRect(lx, ly + 4, 10, 30);
        }
      }
      // Glowing electric-cyan cyber chest chevron & Oni crest on back
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(FX - 88, 118);
      ctx.lineTo(FX, 188);
      ctx.lineTo(FX + 88, 118);
      ctx.stroke();
      // Back Samurai Mon (Clan Crest) in gold + cyan ring
      ctx.beginPath();
      ctx.arc(BX, 212, 54, 0, Math.PI * 2);
      ctx.strokeStyle = '#f4c438';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(BX, 212, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#c41c28';
      ctx.fill();
      // Sleeve with armored kote forearm plates + neon cyan cuff
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = '#c41c28';
      ctxS.fillRect(0, 86, 256, 18);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 178, 256, 14);
      ctxS.fillStyle = '#f4c438';
      ctxS.fillRect(0, 216, 256, 40);
      drawMangaSeams(0.36);
      break;
    }

    case 'gold24k': {
      // Sovereign 24K: Pure Solid Gold Bullion Armor with Gleaming Diagonal Light Sheen!
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#ffe885');
      grad.addColorStop(0.28, '#f5c230');
      grad.addColorStop(0.55, '#d49412');
      grad.addColorStop(0.78, '#ffe27a');
      grad.addColorStop(1, '#e8ad20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Gleaming specular metallic light bands across torso
      ctx.fillStyle = 'rgba(255, 252, 224, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, 120); ctx.lineTo(W, 18); ctx.lineTo(W, 64); ctx.lineTo(0, 166);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 340); ctx.lineTo(W, 238); ctx.lineTo(W, 276); ctx.lineTo(0, 378);
      ctx.closePath(); ctx.fill();

      // Engraved golden sovereign armor plates & double-breasted royal lapel lines
      ctx.strokeStyle = '#7a4f04';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 88, 96, 176, 128);
      ctx.strokeRect(FX - 62, 238, 124, 150);
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 3;
      ctx.strokeRect(FX - 82, 102, 164, 116);

      // Imperial 24K sunburst emblem on back
      ctx.beginPath();
      ctx.arc(BX, 224, 58, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#7a4f04';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(BX, 224, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#e3a318';
      ctx.fill();

      // Gleaming 24K solid gold sleeves with white-gold cuffs
      const sGrad = ctxS.createLinearGradient(0, 0, 256, 256);
      sGrad.addColorStop(0, '#ffe885');
      sGrad.addColorStop(0.5, '#f2bc2c');
      sGrad.addColorStop(1, '#d69712');
      ctxS.fillStyle = sGrad;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = '#fff7cc';
      ctxS.fillRect(0, 198, 256, 58);
      ctxS.fillStyle = '#7a4f04';
      ctxS.fillRect(0, 194, 256, 5);
      drawMangaSeams(0.24);
      break;
    }

    case 'iron_armor': {
      // Crimson Armor MK-88: High-tech segmented crimson & gold titanium plates + glowing cyan conduits!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Gold metallic side flank & abdominal armor segments
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 78, 250, 156, 150);
      ctx.fillRect(BX - 72, 240, 144, 140);
      // Crimson center V-plate over gold abs
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(FX - 48, 232);
      ctx.lineTo(FX + 48, 232);
      ctx.lineTo(FX + 26, 405);
      ctx.lineTo(FX - 26, 405);
      ctx.closePath();
      ctx.fill();
      // Mechanical panel seam lines
      ctx.strokeStyle = '#0e1015';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 96, 86, 192, 134);
      ctx.strokeRect(FX - 78, 250, 156, 150);
      for (let ry = 282; ry <= 372; ry += 30) {
        ctx.beginPath();
        ctx.moveTo(FX - 76, ry);
        ctx.lineTo(FX + 76, ry);
        ctx.stroke();
      }
      // Glowing cyan repulsor halo & side tech conduits
      ctx.beginPath();
      ctx.arc(FX, 152, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#9ef8ff';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#f4c438';
      ctx.stroke();
      ctx.fillStyle = '#5ef2ff';
      ctx.fillRect(FX - 110, 145, 22, 10);
      ctx.fillRect(FX + 88, 145, 22, 10);
      // Armored sleeves: crimson upper + golden biceps + crimson-gold gauntlet cuffs
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 48, 256, 88);
      ctxS.fillStyle = '#0e1015';
      ctxS.fillRect(0, 46, 256, 5);
      ctxS.fillRect(0, 136, 256, 5);
      ctxS.fillStyle = '#8ef7ff';
      ctxS.fillRect(0, 222, 256, 10);
      drawMangaSeams(0.28);
      break;
    }

    case 'arachnid_web': {
      // Street Arachnid: Classic cobalt-blue athletic body + crimson webbed upper chest & shoulders!
      ctx.fillStyle = underCol; // Royal cobalt blue base
      ctx.fillRect(0, 0, W, H);
      // Crimson chest/shoulder/center V-panel (front & back)
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, 168);
      ctx.beginPath();
      ctx.moveTo(FX - 96, 164);
      ctx.lineTo(FX + 96, 164);
      ctx.lineTo(FX + 48, 456);
      ctx.lineTo(FX - 48, 456);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(BX - 96, 164);
      ctx.lineTo(BX + 96, 164);
      ctx.lineTo(BX + 48, 456);
      ctx.lineTo(BX - 48, 456);
      ctx.closePath();
      ctx.fill();
      // Crisp comic spiderweb grid lines on crimson areas!
      ctx.strokeStyle = '#111218';
      ctx.lineWidth = 3;
      for (const cx of [FX, BX]) {
        for (let r = 34; r <= 200; r += 34) {
          ctx.beginPath();
          ctx.arc(cx, 152, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, 152);
          ctx.lineTo(cx + Math.cos(ang) * 190, 152 + Math.sin(ang) * 210);
          ctx.stroke();
        }
      }
      // Bold ink borders separating crimson & cobalt blue
      ctx.fillStyle = '#0c0d12';
      ctx.fillRect(0, 442, W, 8);
      // Sleeves: cobalt underside + crimson webbed outer arm & wrist web-shooters
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 95);
      ctxS.fillRect(0, 185, 256, 71);
      ctxS.strokeStyle = '#111218';
      ctxS.lineWidth = 3;
      for (let wy = 18; wy < 95; wy += 24) {
        ctxS.beginPath(); ctxS.moveTo(0, wy); ctxS.lineTo(256, wy); ctxS.stroke();
      }
      for (let wy = 198; wy < 256; wy += 20) {
        ctxS.beginPath(); ctxS.moveTo(0, wy); ctxS.lineTo(256, wy); ctxS.stroke();
      }
      for (let wx = 0; wx < 256; wx += 42) {
        ctxS.beginPath(); ctxS.moveTo(wx, 0); ctxS.lineTo(wx, 95); ctxS.stroke();
        ctxS.beginPath(); ctxS.moveTo(wx, 185); ctxS.lineTo(wx, 256); ctxS.stroke();
      }
      drawMangaSeams(0.26);
      break;
    }

    case 'sentinel_hero': {
      // Captain Sentinel: Tactical cobalt-navy scale armor upper + bold crimson & white abdominal stripes!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Subtle tactical hexagon/scale weave lines on upper chest
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      for (let sy = 26; sy < 245; sy += 20) {
        for (let sx = (sy % 40 === 0 ? 0 : 12); sx < W; sx += 24) {
          ctx.beginPath();
          ctx.arc(sx, sy, 9, 0, Math.PI);
          ctx.stroke();
        }
      }
      // Iconic vertical crimson & crisp white patriot stripes on abdomen (front & back!)
      const stripeTop = 250;
      const stripeH = 190;
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f6f8fc' : accCol;
        ctx.fillRect(i * (W / 16), stripeTop, W / 16 + 1, stripeH);
      }
      ctx.fillStyle = '#0d0e14';
      ctx.fillRect(0, stripeTop - 5, W, 6);
      ctx.fillRect(0, stripeTop + stripeH, W, 6);
      // Tactical brown utility belt band at waist
      ctx.fillStyle = '#52311d';
      ctx.fillRect(0, stripeTop + stripeH + 4, W, 56);
      ctx.strokeStyle = '#121318';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 24, stripeTop + stripeH + 10, 48, 36);
      // Sleeves: tactical navy with crisp white-red bicep bands & crimson cuff trim
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = '#f6f8fc';
      ctxS.fillRect(0, 92, 256, 20);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 114, 256, 16);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 208, 256, 48);
      ctxS.fillStyle = '#0d0e14';
      ctxS.fillRect(0, 90, 256, 4);
      ctxS.fillRect(0, 130, 256, 4);
      ctxS.fillRect(0, 204, 256, 5);
      drawMangaSeams(0.3);
      break;
    }

    case 'bakso_apron': {
      // Juragan Bakso Keliling: Crisp white warung tee + red-white checkered warung apron + "BAKSO URAT" badge!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Collar rim
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, W, 42);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 42, W, 5);
      // Front apron bib + neck strap
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 78, 126, 156, H - 126);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 5;
      ctx.strokeRect(FX - 78, 126, 156, H - 126);
      // Checkered warung pattern across lower apron!
      ctx.fillStyle = 'rgba(255, 248, 232, 0.26)';
      for (let ay = 264; ay < H; ay += 32) {
        for (let ax = FX - 76; ax < FX + 76; ax += 32) {
          if (((ax + ay) / 32) % 2 === 0) ctx.fillRect(ax, ay, 16, 16);
        }
      }
      // Apron neck straps & waist tie wrapping around back
      ctx.fillStyle = '#f6efe2';
      ctx.fillRect(FX - 66, 42, 16, 86);
      ctx.fillRect(FX + 50, 42, 16, 86);
      ctx.fillRect(0, 316, W, 20);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 314, W, 4);
      ctx.fillRect(0, 336, W, 4);
      // Funny "BAKSO URAT" chest emblem
      ctx.fillStyle = '#fff7e2';
      ctx.fillRect(FX - 62, 156, 124, 72);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 62, 156, 124, 72);
      ctx.fillStyle = accCol;
      ctx.font = '900 28px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BAKSO', FX, 190);
      ctx.fillStyle = '#161820';
      ctx.font = '900 20px Impact, sans-serif';
      ctx.fillText('SUPER URAT', FX, 217);
      // Big front apron coin pocket
      ctx.fillStyle = shadeHex(accCol, 0.78);
      ctx.fillRect(FX - 54, 356, 108, 76);
      ctx.strokeRect(FX - 54, 356, 108, 76);
      // Back print
      ctx.fillStyle = accCol;
      ctx.font = '900 32px Impact, sans-serif';
      ctx.fillText('MANGKOK', BX, 196);
      ctx.fillStyle = '#181a22';
      ctx.font = '900 26px Impact, sans-serif';
      ctx.fillText('AYAM JAGO', BX, 232);
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 206, 256, 28);
      drawMangaSeams(0.3);
      break;
    }

    case 'sarung_koko': {
      // Sultan Sarung & Peci: Crisp embroidered Baju Koko with golden geometric chest panel!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Mandarin koko collar trim
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, W, 52);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 50, W, 5);
      // Vertical golden embroidered front placket!
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 34, 54, 68, 258);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 34, 54, 68, 258);
      // Geometric Indonesian embroidery diamonds down placket
      ctx.fillStyle = mainCol;
      for (let py = 84; py <= 284; py += 40) {
        ctx.beginPath();
        ctx.moveTo(FX, py - 14);
        ctx.lineTo(FX + 14, py);
        ctx.lineTo(FX, py + 14);
        ctx.lineTo(FX - 14, py);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = underCol;
        ctx.beginPath(); ctx.arc(FX, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = mainCol;
      }
      // Subtle vertical embroidery strips flanking placket
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(FX - 52, 64); ctx.lineTo(FX - 52, 300);
      ctx.moveTo(FX + 52, 64); ctx.lineTo(FX + 52, 300);
      ctx.stroke();
      // Gold cuff embroidery on sleeves
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 198, 256, 36);
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 212, 256, 10);
      ctxS.fillStyle = '#0d0e12';
      ctxS.fillRect(0, 196, 256, 4);
      drawMangaSeams(0.28);
      break;
    }

    case 'pawang_robe': {
      // Dukun Pawang Hujan: Mystical indigo-gold Nusantara shaman tunic with lightning & cloud motifs!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Diagonal wrap robe collar in crimson & gold!
      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 46, 32);
      ctx.lineTo(FX + 46, 32);
      ctx.lineTo(FX + 74, 240);
      ctx.lineTo(FX - 74, 240);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(FX - 54, 34); ctx.lineTo(FX + 42, 260); ctx.lineTo(FX + 42, H);
      ctx.moveTo(FX + 54, 34); ctx.lineTo(FX - 18, 178);
      ctx.stroke();
      // Stylized Mega Mendung / rain-cloud golden waves across lower hem!
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 5;
      for (let x = 0; x < W; x += 48) {
        ctx.beginPath();
        ctx.arc(x + 24, 392, 22, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 24, 428, 22, Math.PI, 0);
        ctx.stroke();
      }
      // Mystic sun-rain sigil on back!
      ctx.beginPath();
      ctx.arc(BX, 206, 52, 0, Math.PI * 2);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = underCol;
      ctx.beginPath(); ctx.arc(BX, 206, 26, 0, Math.PI * 2); ctx.fill();
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 186, 256, 70);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 182, 256, 12);
      ctxS.fillRect(0, 226, 256, 10);
      drawMangaSeams(0.32);
      break;
    }

    case 'oyen_hoodie': {
      // Maskot Kucing Oyen: Chunky orange tabby stripes + fluffy cream cat belly patch + cute paw print!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Tabby tiger stripes wrapping sides & back!
      ctx.fillStyle = underCol;
      for (let sy = 86; sy <= 426; sy += 64) {
        ctx.fillRect(0, sy, 92, 22);
        ctx.fillRect(W - 92, sy, 92, 22);
        ctx.fillRect(BX - 90, sy, 180, 24);
      }
      // Big adorable cream cat belly oval on front!
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.ellipse(FX, 286, 86, 148, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Cute pink paw-print emblem right in center of belly!
      ctx.fillStyle = '#ff7da0';
      ctx.beginPath(); ctx.ellipse(FX, 250, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
      for (const [px, py] of [[-24, 218], [-8, 208], [8, 208], [24, 218]]) {
        ctx.beginPath(); ctx.arc(FX + px, py, 8.5, 0, Math.PI * 2); ctx.fill();
      }
      // Tabby striped sleeves with cute cream cat-paw cuffs!
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 48, 256, 24);
      ctxS.fillRect(0, 114, 256, 24);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 194, 256, 62);
      ctxS.fillStyle = '#0d0e12';
      ctxS.fillRect(0, 192, 256, 5);
      drawMangaSeams(0.28);
      break;
    }

    case 'hansip_tactical': {
      // Komandan Hansip 3000: Iconic olive-green Indonesian Linmas/Hansip uniform with pockets, lanyard & "SIAGA 24J"!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Button placket
      ctx.fillStyle = darkCol;
      ctx.fillRect(FX - 11, 42, 22, H - 42);
      ctx.fillStyle = accCol;
      for (let by = 92; by <= 390; by += 62) {
        ctx.beginPath(); ctx.arc(FX, by, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      // Twin buttoned chest utility pockets + golden name tag ("PAK RT")!
      for (const sgn of [-1, 1]) {
        const px = FX + sgn * 56;
        ctx.fillStyle = darkCol;
        ctx.fillRect(px - 26, 146, 52, 60);
        ctx.strokeStyle = '#0d0e12';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(px - 26, 146, 52, 60);
        ctx.fillStyle = lightCol;
        ctx.fillRect(px - 26, 146, 52, 18);
        ctx.strokeRect(px - 26, 146, 52, 18);
      }
      // Black-gold name tag above right pocket
      ctx.fillStyle = '#14161c';
      ctx.fillRect(FX - 82, 116, 54, 20);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(FX - 82, 116, 54, 20);
      ctx.fillStyle = accCol;
      ctx.font = '900 12px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAK RT', FX - 55, 130);
      // Shiny gold whistle cord swooping from shoulder to pocket
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(FX - 92, 48);
      ctx.quadraticCurveTo(FX - 62, 128, FX - 42, 152);
      ctx.stroke();
      // Reflective tactical belt stripe at waist
      ctx.fillStyle = '#14161c';
      ctx.fillRect(0, 428, W, 44);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 22, 434, 44, 32);
      // Bold iconic back stencil: "HANSIP / SIAGA 24J"!
      ctx.fillStyle = accCol;
      ctx.font = '900 40px Impact, sans-serif';
      ctx.fillText('HANSIP', BX, 198);
      ctx.fillStyle = '#f6efe2';
      ctx.font = '900 24px Impact, sans-serif';
      ctx.fillText('SIAGA 24 JAM', BX, 234);
      // Sleeve rank chevrons!
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.strokeStyle = accCol;
      ctxS.lineWidth = 10;
      for (const cy of [86, 110, 134]) {
        ctxS.beginPath();
        ctxS.moveTo(92, cy + 16);
        ctxS.lineTo(128, cy);
        ctxS.lineTo(164, cy + 16);
        ctxS.stroke();
      }
      ctxS.fillStyle = darkCol;
      ctxS.fillRect(0, 206, 256, 50);
      drawMangaSeams(0.34);
      break;
    }

    case 'jukir_vest': {
      // Jukir Sakti: Neon-Orange High-Vis Parking Safety Vest with Silver Reflective Strips & "PARKIR RESMI"!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Dark undershirt V-neck & side armholes
      ctx.fillStyle = underCol;
      ctx.beginPath();
      ctx.moveTo(FX - 46, 0); ctx.lineTo(FX + 46, 0); ctx.lineTo(FX, 148); ctx.closePath();
      ctx.fill();
      ctx.fillRect(0, 0, 32, 230);
      ctx.fillRect(W - 32, 0, 32, 230);
      ctx.fillRect(228, 0, 56, 230);
      // Center zip line
      ctx.fillStyle = '#14161c';
      ctx.fillRect(FX - 5, 140, 10, H - 140);
      // Iconic horizontal & vertical silver-lime reflective safety strips!
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 240, W, 28);
      ctx.fillRect(0, 355, W, 28);
      ctx.fillRect(FX - 62, 52, 24, 210);
      ctx.fillRect(FX + 38, 52, 24, 210);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 238, W, 4);
      ctx.fillRect(0, 268, W, 4);
      ctx.fillRect(0, 353, W, 4);
      ctx.fillRect(0, 383, W, 4);
      // Bold iconic back stencil: "PARKIR / TERUS MAS"!
      ctx.fillStyle = '#14161c';
      ctx.fillRect(BX - 78, 126, 156, 92);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 4;
      ctx.strokeRect(BX - 78, 126, 156, 92);
      ctx.fillStyle = accCol;
      ctx.font = '900 32px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PARKIR', BX, 166);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px Impact, sans-serif';
      ctx.fillText('TERUS MAS!', BX, 202);
      // Sleeves use dark undershirt tee color
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 224, 256, 14);
      drawMangaSeams(0.32);
      break;
    }

    case 'warkop_apron': {
      // Barista Warkop 24 Jam: Cream flannel shirt + espresso-brown canvas barista apron + coffee cup crest!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Subtle warm shirt plaid lines
      ctx.strokeStyle = 'rgba(92, 54, 32, 0.16)';
      ctx.lineWidth = 4;
      for (let gx = 0; gx < W; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      // Espresso barista apron bib & cross straps
      ctx.fillStyle = underCol;
      ctx.fillRect(FX - 78, 128, 156, H - 128);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 5;
      ctx.strokeRect(FX - 78, 128, 156, H - 128);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 62, 36, 14, 96);
      ctx.fillRect(FX + 48, 36, 14, 96);
      ctx.fillRect(0, 324, W, 18);
      // Golden "WARKOP 24H" coffee badge on apron!
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 58, 164, 116, 62);
      ctx.strokeRect(FX - 58, 164, 116, 62);
      ctx.fillStyle = '#1d1410';
      ctx.font = '900 24px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARKOP', FX, 193);
      ctx.font = '900 18px Impact, sans-serif';
      ctx.fillText('KOPI 24H', FX, 217);
      // Back print
      ctx.fillStyle = underCol;
      ctx.font = '900 32px Impact, sans-serif';
      ctx.fillText('KOPI TUBRUK', BX, 196);
      ctx.fillStyle = accCol;
      ctx.font = '900 22px Impact, sans-serif';
      ctx.fillText('ANTI NGANTUK', BX, 230);
      // Rolled coffee-shirt sleeves
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 198, 256, 58);
      drawMangaSeams(0.3);
      break;
    }

    case 'pocong_hoodie': {
      // Hypebeast Pocong Street: Distressed wrapped cream-white cloth hoodie + crimson tie straps + "BOO! 24H"!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Diagonal cloth wrap folds across torso
      ctx.strokeStyle = 'rgba(30, 28, 24, 0.28)';
      ctx.lineWidth = 4;
      for (let wy = 72; wy < H; wy += 52) {
        ctx.beginPath();
        ctx.moveTo(0, wy);
        ctx.quadraticCurveTo(W * 0.5, wy + 24, W, wy - 8);
        ctx.stroke();
      }
      // Iconic crimson street-kafan waist & chest tie cords!
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 342, W, 24);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 340, W, 4);
      ctx.fillRect(0, 366, W, 4);
      // Bold hypebeast chest box logo ("BOO!")
      ctx.fillStyle = '#14151a';
      ctx.fillRect(FX - 62, 152, 124, 58);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 4;
      ctx.strokeRect(FX - 62, 152, 124, 58);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOO!', FX, 194);
      // Back street graphic
      ctx.fillStyle = accCol;
      ctx.font = '900 44px Impact, sans-serif';
      ctx.fillText('POCI', BX, 206);
      ctx.fillStyle = '#14151a';
      ctx.font = '900 22px Impact, sans-serif';
      ctx.fillText('GANG KUBURAN', BX, 240);
      // Bandage-wrapped sleeves
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 194, 256, 22);
      ctxS.strokeStyle = 'rgba(20, 20, 24, 0.32)';
      ctxS.lineWidth = 4;
      for (let sy = 40; sy < 190; sy += 42) {
        ctxS.beginPath(); ctxS.moveTo(0, sy); ctxS.lineTo(256, sy + 14); ctxS.stroke();
      }
      drawMangaSeams(0.32);
      break;
    }

    case 'warteg_apron': {
      // Raja Warteg Bahari: Iconic Blue-Yellow Warteg Polo & Striped Kitchen Apron!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Classic yellow Warteg collar & shoulder stripes
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 0, W, 56);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 56, W, 5);
      // White kitchen apron on front with Warteg Bahari logo!
      ctx.fillStyle = '#f7f4ec';
      ctx.fillRect(FX - 74, 134, 148, H - 134);
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(FX - 74, 134, 148, H - 134);
      ctx.fillStyle = mainCol;
      ctx.fillRect(FX - 62, 162, 124, 62);
      ctx.fillStyle = accCol;
      ctx.font = '900 24px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARTEG', FX, 190);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 18px Impact, sans-serif';
      ctx.fillText('BAHARI 24H', FX, 214);
      // Apron waist tie
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 326, W, 20);
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(0, 324, W, 4);
      ctx.fillRect(0, 346, W, 4);
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 204, 256, 32);
      drawMangaSeams(0.32);
      break;
    }

    case 'sultan_fest': {
      // Stage 20 Grand Boss: Royal Crimson-Indigo-Gold Nusantara Festival Embroidered Coat!
      ctx.fillStyle = mainCol;
      ctx.fillRect(0, 0, W, H);
      // Royal crimson inner vest + gleaming 24K gold lapel embroidery!
      ctx.fillStyle = underCol;
      ctx.fillRect(FX - 46, 42, 92, H - 42);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX - 62, 42, 16, H - 42);
      ctx.fillRect(FX + 46, 42, 16, H - 42);
      ctx.fillRect(0, 0, W, 56);
      ctx.fillRect(0, H - 56, W, 56);
      // Festive golden diamond brocade & cyan accents along waist!
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 4;
      for (let dx = 24; dx < W; dx += 48) {
        ctx.beginPath();
        ctx.moveTo(dx, H - 96);
        ctx.lineTo(dx + 16, H - 76);
        ctx.lineTo(dx, H - 56);
        ctx.lineTo(dx - 16, H - 76);
        ctx.closePath();
        ctx.stroke();
      }
      // Glowing cyan festival buttons down front vest
      ctx.fillStyle = '#4cf7ff';
      for (let by = 112; by <= 352; by += 60) {
        ctx.beginPath(); ctx.arc(FX, by, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = accCol; ctx.lineWidth = 3; ctx.stroke();
      }
      // Royal gold-crimson gauntleted sleeves
      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = underCol;
      ctxS.fillRect(0, 178, 256, 78);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 172, 256, 14);
      ctxS.fillRect(0, 234, 256, 14);
      drawMangaSeams(0.32);
      break;
    }

    default: {
      // Polished Heavyweight Street Tee: ribbed crewneck + chest pocket + KS tag + bold street back graphic!
      ctx.fillStyle = darkCol;
      ctx.fillRect(0, 0, W, 48);
      ctx.fillStyle = accCol;
      ctx.fillRect(0, 44, W, 6);
      ctx.fillStyle = '#0e1014';
      ctx.fillRect(0, 50, W, 4);

      ctx.strokeStyle = '#0e1014';
      ctx.lineWidth = 4;
      ctx.fillStyle = lightCol;
      ctx.fillRect(FX + 26, 150, 48, 52);
      ctx.strokeRect(FX + 26, 150, 48, 52);
      ctx.fillStyle = accCol;
      ctx.fillRect(FX + 26, 150, 48, 12);
      ctx.strokeRect(FX + 26, 150, 48, 12);

      // Subtle bold street-wear stamp on back so starter outfit looks genuinely cool!
      ctx.strokeStyle = accCol;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 5;
      ctx.strokeRect(BX - 60, 168, 120, 74);
      ctx.fillStyle = accCol;
      ctx.font = '900 30px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEYSTRIKE', BX, 216);
      ctx.globalAlpha = 1;

      ctxS.fillStyle = mainCol;
      ctxS.fillRect(0, 0, 256, 256);
      ctxS.fillStyle = accCol;
      ctxS.fillRect(0, 224, 256, 10);
      ctxS.strokeStyle = 'rgba(12,13,18,0.55)';
      ctxS.lineWidth = 5;
      ctxS.beginPath(); ctxS.moveTo(0, 234); ctxS.lineTo(256, 234); ctxS.stroke();
      drawMangaSeams(0.32);
      break;
    }
  }

  // ============================================================================
  // PANTS / SHORTS / BOXER TRUNKS TEXTURE (Height-normalized UV: y=0 waist -> y=256 ankle!)
  // ============================================================================
  const pantsDark = shadeHex(costume.pantsColor, 0.74);
  const pantsLight = shadeHex(costume.pantsColor, 1.18);
  const skinShadow = shadeHex(skinTone, 0.84);

  if (pantsStyle === 'boxer' || pantsStyle === 'muaythai' || pantsStyle === 'shorts') {
    const hemY = pantsStyle === 'muaythai' ? 104 : pantsStyle === 'boxer' ? 122 : 134;

    // 1. Bare skin below shorts hem (exact live fighter skinTone!)
    ctxP.fillStyle = skinTone;
    ctxP.fillRect(0, hemY, 256, 256 - hemY);
    // Subtle knee & shin ink contour lines on bare skin
    ctxP.strokeStyle = skinShadow;
    ctxP.lineWidth = 3;
    ctxP.beginPath();
    ctxP.moveTo(42, hemY + 20);
    ctxP.quadraticCurveTo(128, hemY + 29, 214, hemY + 20);
    ctxP.stroke();
    ctxP.strokeStyle = 'rgba(12, 13, 18, 0.25)';
    ctxP.lineWidth = 2;
    ctxP.beginPath();
    ctxP.moveTo(86, hemY + 38);
    ctxP.lineTo(86, 224);
    ctxP.moveTo(170, hemY + 38);
    ctxP.lineTo(170, 224);
    ctxP.stroke();

    // 2. Shorts fabric body (y = 0 .. hemY)
    ctxP.fillStyle = costume.pantsColor;
    ctxP.fillRect(0, 0, 256, hemY);

    if (pantsStyle === 'boxer') {
      // Classic Satin Championship Boxing Trunks!
      // Wide ribbed elastic waistband (y = 0..38) + center satin label
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 0, 256, 36);
      ctxP.strokeStyle = 'rgba(12, 13, 18, 0.42)';
      ctxP.lineWidth = 2;
      for (const wy of [9, 18, 27]) {
        ctxP.beginPath(); ctxP.moveTo(0, wy); ctxP.lineTo(256, wy); ctxP.stroke();
      }
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 35, 256, 4);
      // Center satin fight patch on waist
      ctxP.fillStyle = '#14161c';
      ctxP.fillRect(92, 6, 72, 24);
      ctxP.strokeStyle = '#f2ede0';
      ctxP.lineWidth = 2;
      ctxP.strokeRect(92, 6, 72, 24);
      ctxP.fillStyle = '#f2ede0';
      ctxP.font = '900 14px Impact, sans-serif';
      ctxP.textAlign = 'center';
      ctxP.fillText('CHAMP', 128, 23);

      // Bold vertical satin side stripes + hem border trim
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 38, 24, hemY - 38);
      ctxP.fillRect(232, 38, 24, hemY - 38);
      ctxP.fillRect(116, 38, 24, hemY - 38);
      ctxP.fillStyle = '#f4efe2';
      ctxP.fillRect(24, 38, 5, hemY - 38);
      ctxP.fillRect(227, 38, 5, hemY - 38);
      ctxP.fillRect(0, hemY - 12, 256, 10);
    } else if (pantsStyle === 'muaythai') {
      // Authentic Muay Thai Satin Fight Shorts!
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 0, 256, 34);
      ctxP.strokeStyle = '#0d0e12';
      ctxP.lineWidth = 2;
      for (const wy of [8, 16, 24]) {
        ctxP.beginPath(); ctxP.moveTo(0, wy); ctxP.lineTo(256, wy); ctxP.stroke();
      }
      // Gold geometric Thai border along bottom hem + athletic side V-slit notches
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, hemY - 14, 256, 12);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, hemY - 16, 256, 3);
      // Side V-slits showing bare outer thigh!
      ctxP.fillStyle = skinTone;
      for (const sx of [0, 128, 256]) {
        ctxP.beginPath();
        ctxP.moveTo(sx - 18, hemY);
        ctxP.lineTo(sx, hemY - 26);
        ctxP.lineTo(sx + 18, hemY);
        ctxP.closePath();
        ctxP.fill();
        ctxP.strokeStyle = accCol;
        ctxP.lineWidth = 4;
        ctxP.stroke();
      }
    } else {
      // Street Cargo / Futsal Shorts
      ctxP.fillStyle = pantsDark;
      ctxP.fillRect(0, 0, 256, 22);
      // Side stripe & pocket flap
      ctxP.fillStyle = accCol;
      ctxP.fillRect(118, 0, 20, hemY);
      ctxP.fillStyle = 'rgba(0,0,0,0.22)';
      ctxP.fillRect(20, 48, 62, 54);
      ctxP.strokeStyle = '#0d0e12';
      ctxP.lineWidth = 3;
      ctxP.strokeRect(20, 48, 62, 54);
      ctxP.fillRect(174, 48, 62, 54);
      ctxP.strokeRect(174, 48, 62, 54);
    }

    // Crisp comic ink shadow line under shorts hem!
    ctxP.fillStyle = '#0d0e12';
    ctxP.fillRect(0, hemY - 3, 256, 5);
    ctxP.fillStyle = 'rgba(10, 12, 16, 0.22)';
    ctxP.fillRect(0, hemY + 2, 256, 8);

    // 3. Lower calf footwear continuation (High-top Boxing Boots / Muay Thai Ankle Wraps / Crew Socks!)
    if (shoeStyle === 'boxing_boots') {
      // High-top laced boxing boot shaft extending up lower calf (y = 186..256)!
      ctxP.fillStyle = costume.shoeColor;
      ctxP.fillRect(0, 186, 256, 70);
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 186, 256, 12);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 184, 256, 4);
      // Criss-cross white boxing boot laces on front!
      ctxP.strokeStyle = '#f3eee2';
      ctxP.lineWidth = 3;
      for (let ly = 204; ly <= 246; ly += 12) {
        ctxP.beginPath();
        ctxP.moveTo(106, ly);
        ctxP.lineTo(150, ly + 6);
        ctxP.moveTo(150, ly);
        ctxP.lineTo(106, ly + 6);
        ctxP.stroke();
      }
    } else if (shoeStyle === 'barefoot') {
      // Muay Thai athletic ankle wrap support band!
      ctxP.fillStyle = costume.extras.handWraps ?? '#ece7dc';
      ctxP.fillRect(0, 214, 256, 42);
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 214, 256, 7);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 212, 256, 3);
    } else if (shoeStyle === 'sneakers' || shoeStyle === 'runners') {
      // Crisp athletic street crew socks with twin varsity stripes!
      ctxP.fillStyle = '#f1ede4';
      ctxP.fillRect(0, 216, 256, 40);
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 224, 256, 5);
      ctxP.fillRect(0, 234, 256, 5);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 214, 256, 3);
    }
  } else {
    // Full-length trousers (cargo / long / jeans / track)
    ctxP.strokeStyle = 'rgba(12, 13, 18, 0.45)';
    ctxP.lineWidth = 4;
    ctxP.beginPath(); ctxP.moveTo(128, 0); ctxP.lineTo(128, 256); ctxP.stroke();
    ctxP.beginPath(); ctxP.moveTo(2, 0); ctxP.lineTo(2, 256); ctxP.stroke();

    if (pantsStyle === 'cargo') {
      ctxP.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctxP.fillRect(18, 86, 68, 72);
      ctxP.strokeRect(18, 86, 68, 72);
      ctxP.fillRect(170, 86, 68, 72);
      ctxP.strokeRect(170, 86, 68, 72);
      // Ankle cuff strap
      ctxP.fillStyle = pantsDark;
      ctxP.fillRect(0, 232, 256, 24);
    } else if (pantsStyle === 'jeans') {
      // Denim diagonal twill + amber selvedge contrast stitching + cuffed hem!
      ctxP.strokeStyle = 'rgba(210, 230, 255, 0.08)';
      ctxP.lineWidth = 2;
      for (let i = -256; i < 512; i += 10) {
        ctxP.beginPath(); ctxP.moveTo(i, 0); ctxP.lineTo(i + 256, 256); ctxP.stroke();
      }
      ctxP.strokeStyle = '#d69f4c';
      ctxP.setLineDash([6, 4]);
      ctxP.lineWidth = 2.5;
      ctxP.beginPath(); ctxP.moveTo(124, 0); ctxP.lineTo(124, 234); ctxP.stroke();
      ctxP.setLineDash([]);
      ctxP.fillStyle = pantsLight;
      ctxP.fillRect(0, 232, 256, 24);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 230, 256, 3);
    } else if (pantsStyle === 'track') {
      // Tri-stripe athletic joggers!
      ctxP.fillStyle = accCol;
      ctxP.fillRect(112, 0, 9, 256);
      ctxP.fillRect(126, 0, 9, 256);
      ctxP.fillRect(140, 0, 9, 256);
      ctxP.fillStyle = pantsDark;
      ctxP.fillRect(0, 234, 256, 22);
    } else if (costume.pattern === 'ojol') {
      ctxP.fillStyle = '#14171c';
      ctxP.fillRect(42, 112, 68, 48);
      ctxP.strokeRect(42, 112, 68, 48);
    } else if (costume.pattern === 'gold24k') {
      // Shimmering 24K solid gold trouser sheen & white-gold royal stripes!
      ctxP.fillStyle = 'rgba(255, 250, 210, 0.5)';
      ctxP.fillRect(114, 0, 28, 256);
      ctxP.fillStyle = 'rgba(255, 255, 232, 0.45)';
      ctxP.beginPath();
      ctxP.moveTo(0, 62); ctxP.lineTo(256, 12); ctxP.lineTo(256, 42); ctxP.lineTo(0, 92);
      ctxP.closePath(); ctxP.fill();
      ctxP.fillStyle = '#fff5bd';
      ctxP.fillRect(0, 224, 256, 32);
      ctxP.fillStyle = '#7a4f04';
      ctxP.fillRect(0, 222, 256, 4);
    } else if (costume.pattern === 'iron_armor') {
      // Segmented crimson & gold metallic thigh/shin armor plates!
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 32, 256, 68);
      ctxP.fillStyle = '#0d0e14';
      ctxP.fillRect(0, 30, 256, 4);
      ctxP.fillRect(0, 100, 256, 4);
      ctxP.fillStyle = '#8ef7ff';
      ctxP.fillRect(114, 140, 28, 12);
    } else if (costume.pattern === 'arachnid_web') {
      // Cobalt legs + iconic crimson webbed boots up lower shin!
      ctxP.fillStyle = mainCol;
      ctxP.fillRect(0, 172, 256, 84);
      ctxP.strokeStyle = '#111218';
      ctxP.lineWidth = 3;
      ctxP.fillStyle = '#0d0e14';
      ctxP.fillRect(0, 170, 256, 5);
      for (let wy = 192; wy < 256; wy += 22) {
        ctxP.beginPath(); ctxP.moveTo(0, wy); ctxP.lineTo(256, wy); ctxP.stroke();
      }
      for (let wx = 0; wx < 256; wx += 42) {
        ctxP.beginPath(); ctxP.moveTo(wx, 172); ctxP.lineTo(wx, 256); ctxP.stroke();
      }
    } else if (costume.pattern === 'sentinel_hero') {
      // Tactical navy combat pants with crimson knee/boot gaiter stripes
      ctxP.fillStyle = '#52311d';
      ctxP.fillRect(0, 74, 256, 14);
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 194, 256, 62);
      ctxP.fillStyle = '#0d0e14';
      ctxP.fillRect(0, 192, 256, 4);
    } else if (costume.pattern === 'sarung_koko') {
      // Iconic Indonesian Wadimor Checkered Plaid Sarung pattern on legs!
      ctxP.fillStyle = '#0e3f29';
      for (let sx = 0; sx < 256; sx += 32) ctxP.fillRect(sx, 0, 14, 256);
      for (let sy = 0; sy < 256; sy += 32) ctxP.fillRect(0, sy, 256, 12);
      ctxP.fillStyle = accCol;
      for (let sx = 16; sx < 256; sx += 64) ctxP.fillRect(sx, 0, 5, 256);
      for (let sy = 16; sy < 256; sy += 64) ctxP.fillRect(0, sy, 256, 5);
      // Tumpal woven border near ankle hem!
      ctxP.fillStyle = accCol;
      ctxP.fillRect(0, 224, 256, 12);
      ctxP.fillStyle = '#0d0e12';
      ctxP.fillRect(0, 222, 256, 3);
    } else if (costume.pattern === 'oyen_hoodie') {
      // Tabby orange stripes down legs!
      ctxP.fillStyle = underCol;
      for (let sy = 28; sy < 220; sy += 46) {
        ctxP.fillRect(0, sy, 256, 14);
      }
    }

    // Natural knee fold creases
    ctxP.strokeStyle = 'rgba(12, 13, 18, 0.32)';
    ctxP.lineWidth = 3;
    for (const ky of [120, 142, 218]) {
      ctxP.beginPath();
      ctxP.moveTo(16, ky);
      ctxP.quadraticCurveTo(128, ky + 10, 240, ky);
      ctxP.stroke();
    }
  }

  // ============================================================================
  // POLISHED 512x512 MANGA-INKED FOOTWEAR TEXTURE SYSTEM
  // UV Layout on fighter_base.glb Mat_Shoe:
  //   y=0..85 ankle collar -> y=85..355 upper/vamp -> y=355..445 mudguard/toecap -> y=445..512 foxing/midsole
  //   x≈354 front vamp/tongue/laces, x≈60..170 heel counter, flanks on both sides!
  // ============================================================================
  const SW = 512;
  const SH = 512;
  const shoeMain = costume.shoeColor;
  const shoeDark = shadeHex(shoeMain, 0.68);
  const shoeMid = shadeHex(shoeMain, 0.85);
  const shoeLight = shadeHex(shoeMain, 1.24);
  const soleDark = shadeHex(soleCol, 0.78);

  const drawShoeShading = (gloss = false) => {
    // Soft cel-highlight across upper vamp + subtle AO gradient near sole & collar
    const topHi = ctxSh.createLinearGradient(0, 0, 0, 180);
    topHi.addColorStop(0, gloss ? 'rgba(255,255,255,0.28)' : 'rgba(255,250,242,0.13)');
    topHi.addColorStop(1, 'rgba(255,255,255,0)');
    ctxSh.fillStyle = topHi;
    ctxSh.fillRect(0, 0, SW, 180);

    const botAo = ctxSh.createLinearGradient(0, 390, 0, SH);
    botAo.addColorStop(0, 'rgba(10,11,16,0)');
    botAo.addColorStop(1, 'rgba(10,11,16,0.26)');
    ctxSh.fillStyle = botAo;
    ctxSh.fillRect(0, 390, SW, 122);
  };

  const drawShoeLaces = (
    laceColor: string,
    yStart: number,
    yEnd: number,
    rows: number,
    crissCross = true,
    eyeletColor = '#d2dae4'
  ) => {
    const cx = 354;
    const halfW = 54;
    // Recessed tongue backing
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(cx - halfW - 10, yStart - 22, (halfW + 10) * 2, yEnd - yStart + 42);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 4;
    ctxSh.strokeRect(cx - halfW - 10, yStart - 22, (halfW + 10) * 2, yEnd - yStart + 42);

    // Eyestay panels left & right
    ctxSh.fillStyle = shoeMid;
    ctxSh.fillRect(cx - halfW - 22, yStart - 16, 24, yEnd - yStart + 32);
    ctxSh.fillRect(cx + halfW - 2, yStart - 16, 24, yEnd - yStart + 32);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 3.5;
    ctxSh.strokeRect(cx - halfW - 22, yStart - 16, 24, yEnd - yStart + 32);
    ctxSh.strokeRect(cx + halfW - 2, yStart - 16, 24, yEnd - yStart + 32);

    const step = (yEnd - yStart) / Math.max(1, rows - 1);
    for (let i = 0; i < rows; i++) {
      const y = yStart + i * step;
      // Metallic eyelet grommets
      for (const ex of [cx - halfW - 9, cx + halfW + 9]) {
        ctxSh.beginPath();
        ctxSh.arc(ex, y, 6.5, 0, Math.PI * 2);
        ctxSh.fillStyle = eyeletColor;
        ctxSh.fill();
        ctxSh.strokeStyle = '#0c0d12';
        ctxSh.lineWidth = 2.5;
        ctxSh.stroke();
      }
      // Crisp inked laces
      if (crissCross && i < rows - 1) {
        const y2 = y + step;
        for (const [x1, ya, x2, yb] of [
          [cx - halfW, y, cx + halfW, y2],
          [cx + halfW, y, cx - halfW, y2],
        ]) {
          ctxSh.strokeStyle = '#0c0d12';
          ctxSh.lineWidth = 11;
          ctxSh.lineCap = 'round';
          ctxSh.beginPath(); ctxSh.moveTo(x1, ya); ctxSh.lineTo(x2, yb); ctxSh.stroke();
          ctxSh.strokeStyle = laceColor;
          ctxSh.lineWidth = 6.5;
          ctxSh.beginPath(); ctxSh.moveTo(x1, ya); ctxSh.lineTo(x2, yb); ctxSh.stroke();
        }
      } else {
        ctxSh.strokeStyle = '#0c0d12';
        ctxSh.lineWidth = 12;
        ctxSh.lineCap = 'round';
        ctxSh.beginPath(); ctxSh.moveTo(cx - halfW, y); ctxSh.lineTo(cx + halfW, y); ctxSh.stroke();
        ctxSh.strokeStyle = laceColor;
        ctxSh.lineWidth = 7.5;
        ctxSh.beginPath(); ctxSh.moveTo(cx - halfW, y); ctxSh.lineTo(cx + halfW, y); ctxSh.stroke();
      }
    }
  };

  const drawFoxingMidsole = (foxColor: string, stripeColor: string, height = 74) => {
    const y0 = SH - height;
    ctxSh.fillStyle = foxColor;
    ctxSh.fillRect(0, y0, SW, height);
    // Subtle vertical toe-bumper ribbing around front vamp
    ctxSh.strokeStyle = 'rgba(12, 13, 18, 0.22)';
    ctxSh.lineWidth = 2.5;
    for (let rx = 264; rx <= 444; rx += 12) {
      ctxSh.beginPath(); ctxSh.moveTo(rx, y0 + 6); ctxSh.lineTo(rx, SH - 14); ctxSh.stroke();
    }
    // Crisp foxing pin-stripe
    ctxSh.fillStyle = stripeColor;
    ctxSh.fillRect(0, y0 + 18, SW, 10);
    // Bottom tread notch bar
    ctxSh.fillStyle = soleDark;
    ctxSh.fillRect(0, SH - 16, SW, 16);
    // Heavy manga ink rim
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, y0 - 4, SW, 7);
  };

  if (shoeStyle === 'barefoot') {
    // Martial Arts Muay Thai / Silat Foot Wraps: realistic skin shading + layered diagonal athletic bandages!
    ctxSh.fillStyle = skinTone;
    ctxSh.fillRect(0, 0, SW, SH);
    const skinDark = shadeHex(skinTone, 0.8);
    // Subtle foot contour & toe crease details
    ctxSh.fillStyle = skinDark;
    ctxSh.fillRect(0, 466, SW, 46);
    ctxSh.strokeStyle = 'rgba(20,12,8,0.45)';
    ctxSh.lineWidth = 3.5;
    for (const tx of [318, 342, 366, 390]) {
      ctxSh.beginPath(); ctxSh.moveTo(tx, 412); ctxSh.lineTo(tx, 456); ctxSh.stroke();
    }
    // Layered athletic cloth ankle/instep wrap
    const wrapCol = costume.extras.handWraps ?? '#ece7dc';
    const wrapShade = shadeHex(wrapCol, 0.85);
    ctxSh.fillStyle = wrapCol;
    ctxSh.fillRect(0, 0, SW, 245);
    // Overlapping angled wrap bands
    ctxSh.strokeStyle = '#0d0e12';
    ctxSh.lineWidth = 4;
    for (let wy = 34; wy <= 228; wy += 36) {
      ctxSh.fillStyle = wy % 72 === 34 ? wrapCol : wrapShade;
      ctxSh.fillRect(0, wy, SW, 34);
      ctxSh.beginPath();
      ctxSh.moveTo(0, wy);
      ctxSh.lineTo(SW, wy + 12);
      ctxSh.stroke();
    }
    // Accent championship ankle trim
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(0, 0, SW, 28);
    ctxSh.fillStyle = '#0d0e12';
    ctxSh.fillRect(0, 26, SW, 5);
    ctxSh.fillRect(0, 242, SW, 6);
    drawShoeShading(false);
  } else if (shoeStyle === 'sandals') {
    // Polished Street Slides / Sendal Hype: shaded foot + contoured thick slide strap + embossed stripes + cast shadow!
    ctxSh.fillStyle = skinTone;
    ctxSh.fillRect(0, 0, SW, SH);
    const skinDark = shadeHex(skinTone, 0.78);
    // Subtle toe lines at front & heel contour
    ctxSh.strokeStyle = 'rgba(20,12,8,0.42)';
    ctxSh.lineWidth = 3.5;
    for (const tx of [316, 340, 364, 388]) {
      ctxSh.beginPath(); ctxSh.moveTo(tx, 405); ctxSh.lineTo(tx, 444); ctxSh.stroke();
    }
    // Soft cast shadow under slide strap onto skin
    ctxSh.fillStyle = 'rgba(10,11,16,0.28)';
    ctxSh.fillRect(0, 362, SW, 22);
    // Thick cushioned street slide strap across midfoot
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 184, SW, 178);
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(0, 184, SW, 30);
    // Triple embossed sporty slide stripes
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(0, 232, SW, 22);
    ctxSh.fillRect(0, 268, SW, 22);
    ctxSh.fillRect(0, 304, SW, 22);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 182, SW, 7);
    ctxSh.fillRect(0, 358, SW, 7);
    // Contoured foam footbed rim
    ctxSh.fillStyle = skinDark;
    ctxSh.fillRect(0, 446, SW, 14);
    ctxSh.fillStyle = soleCol;
    ctxSh.fillRect(0, 458, SW, 54);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 456, SW, 6);
    drawShoeShading(false);
  } else if (shoeStyle === 'combat_boots') {
    // Heavy Tactical Leather Combat Boots: reinforced toe-cap, heel counter, double buckle strap, brass eyelets & rugged welt!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Padded ballistic collar roll
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(0, 0, SW, 74);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.beginPath(); ctxSh.moveTo(0, 74); ctxSh.lineTo(SW, 74); ctxSh.stroke();
    // Reinforced heel counter & side quarter seam
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(28, 176, 174, 240);
    ctxSh.strokeRect(28, 176, 174, 240);
    // Reinforced heavy leather toe-cap
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(0, 368, SW, 84);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 366, SW, 6);
    // Double stitched leather ankle strap + 3D shaded silver buckle
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(0, 102, SW, 48);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.strokeRect(0, 102, SW, 48);
    ctxSh.fillStyle = '#bcc6d4';
    ctxSh.fillRect(204, 106, 56, 40);
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(216, 116, 32, 20);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 4;
    ctxSh.strokeRect(204, 106, 56, 40);
    // Criss-cross waxed boot laces + brass eyelets
    drawShoeLaces('#23252c', 178, 344, 5, true, '#d8b464');
    // Rugged yellow/contrast welt stitching + chunky lug sole
    drawFoxingMidsole(soleCol, accCol, 66);
    ctxSh.setLineDash([12, 8]);
    ctxSh.strokeStyle = accCol;
    ctxSh.lineWidth = 4;
    ctxSh.beginPath(); ctxSh.moveTo(0, 444); ctxSh.lineTo(SW, 444); ctxSh.stroke();
    ctxSh.setLineDash([]);
    drawShoeShading(true);
  } else if (shoeStyle === 'boxing_boots') {
    // Championship Laced Pro Boxing Boots: glossy satin/leather flanks, bold racing stripes, crown trim & tight laces!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Gold/accent championship top cuff + vertical side stripes
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(0, 0, SW, 54);
    ctxSh.fillRect(92, 54, 24, 376);
    ctxSh.fillRect(130, 54, 14, 376);
    ctxSh.fillRect(466, 54, 24, 376);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 52, SW, 6);
    // Satin heel cup
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(36, 260, 148, 174);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 4;
    ctxSh.strokeRect(36, 260, 148, 174);
    // Sleek crisp white pro boxing laces all the way down
    drawShoeLaces('#f7f3e8', 82, 358, 7, true, '#f0d27a');
    // Sleek low-profile ring sole
    drawFoxingMidsole(soleCol, accCol, 64);
    drawShoeShading(true);
  } else if (shoeStyle === 'hightops') {
    // Retro Basketball High-Tops (Jordan 1 / Dunk vibe!): iconic color-blocked leather overlays + perforated toe + wing collar!
    ctxSh.fillStyle = '#f3efe6'; // crisp cream/white base quarter panel
    ctxSh.fillRect(0, 0, SW, SH);
    // Bold colored ankle wing collar overlay
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, 96);
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(0, 0, SW, 32);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 30, SW, 5);
    ctxSh.fillRect(0, 94, SW, 6);
    // Sculpted colored heel wrap overlay
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(24, 176, 170, 260);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.strokeRect(24, 176, 170, 260);
    // Iconic sleek side court swoosh on both flanks
    ctxSh.fillStyle = accCol;
    ctxSh.beginPath();
    ctxSh.moveTo(148, 286);
    ctxSh.quadraticCurveTo(212, 274, 274, 212);
    ctxSh.lineTo(286, 246);
    ctxSh.quadraticCurveTo(212, 324, 134, 322);
    ctxSh.closePath();
    ctxSh.fill();
    ctxSh.stroke();
    // Colored mudguard & perforated toe-box
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 366, SW, 76);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 364, SW, 6);
    // Toe-box breathable perforation dots
    ctxSh.fillStyle = 'rgba(12,13,18,0.45)';
    for (let row = 0; row < 3; row++) {
      for (let col = -2; col <= 2; col++) {
        ctxSh.beginPath();
        ctxSh.arc(354 + col * 18, 322 + row * 14, 3, 0, Math.PI * 2);
        ctxSh.fill();
      }
    }
    // Crisp flat basketball laces + tongue logo tag
    drawShoeLaces('#ffffff', 112, 298, 5, false, '#e4e8ee');
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(326, 46, 56, 36);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 4;
    ctxSh.strokeRect(326, 46, 56, 36);
    // Retro cupsole with contrast outsole rim
    drawFoxingMidsole(soleCol, shoeMain, 74);
    drawShoeShading(false);
  } else if (shoeStyle === 'skate') {
    // Classic Skate Low-Tops (Vans Old Skool vibe!): suede toe/heel + flowing white jazz-stripe + double stitch + waffle foxing!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Padded leather low-top collar
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(0, 0, SW, 62);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 60, SW, 5);
    // Suede heel counter & toe-cap panels
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(28, 174, 160, 260);
    ctxSh.fillRect(272, 346, 166, 94);
    // Iconic flowing curved side jazz wave stripe
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 30;
    ctxSh.lineCap = 'round';
    ctxSh.beginPath();
    ctxSh.moveTo(40, 286);
    ctxSh.bezierCurveTo(130, 296, 196, 210, 288, 224);
    ctxSh.stroke();
    ctxSh.strokeStyle = accCol;
    ctxSh.lineWidth = 20;
    ctxSh.beginPath();
    ctxSh.moveTo(40, 286);
    ctxSh.bezierCurveTo(130, 296, 196, 210, 288, 224);
    ctxSh.stroke();
    // Mirror wave on opposite flank
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 30;
    ctxSh.beginPath();
    ctxSh.moveTo(426, 224);
    ctxSh.bezierCurveTo(466, 226, 492, 268, 512, 286);
    ctxSh.stroke();
    ctxSh.strokeStyle = accCol;
    ctxSh.lineWidth = 20;
    ctxSh.beginPath();
    ctxSh.moveTo(426, 224);
    ctxSh.bezierCurveTo(466, 226, 492, 268, 512, 286);
    ctxSh.stroke();
    // Crisp white flat skate laces
    drawShoeLaces('#f5f2ea', 98, 310, 5, false, '#dce2ea');
    // Thick vulcanized white foxing with classic black pin-stripe & red heel badge
    drawFoxingMidsole(soleCol, '#14161c', 82);
    ctxSh.fillStyle = '#d1262c';
    ctxSh.fillRect(88, 452, 48, 24);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 3;
    ctxSh.strokeRect(88, 452, 48, 24);
    drawShoeShading(false);
  } else if (shoeStyle === 'cyber_kicks') {
    // Futuristic Cyber Neon Kicks: matte tactical armor panels + glowing neon lightbars + diagonal instep buckle!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Hex-tech breathable side mesh pattern
    ctxSh.strokeStyle = 'rgba(255,255,255,0.1)';
    ctxSh.lineWidth = 2;
    for (let y = 76; y < 370; y += 22) {
      for (let x = 0; x < SW; x += 26) {
        ctxSh.strokeRect(x + ((y / 22) % 2) * 13, y, 16, 14);
      }
    }
    // Matte armored heel stabilizer cage
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(24, 118, 174, 300);
    ctxSh.strokeStyle = '#090a10';
    ctxSh.lineWidth = 5;
    ctxSh.strokeRect(24, 118, 174, 300);
    // Glowing neon cyber energy strips along collar & sides
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(0, 44, SW, 14);
    ctxSh.beginPath();
    ctxSh.moveTo(48, 288); ctxSh.lineTo(268, 198); ctxSh.lineTo(276, 224); ctxSh.lineTo(54, 316);
    ctxSh.closePath();
    ctxSh.fill();
    ctxSh.strokeStyle = '#090a10';
    ctxSh.lineWidth = 4;
    ctxSh.stroke();
    // Diagonal tactical Velcro buckle strap across vamp
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(268, 184, 176, 56);
    ctxSh.strokeStyle = '#090a10';
    ctxSh.lineWidth = 5;
    ctxSh.strokeRect(268, 184, 176, 56);
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(326, 198, 60, 28);
    ctxSh.strokeRect(326, 198, 60, 28);
    // Glowing sci-fi split midsole with neon core line
    drawFoxingMidsole('#161922', accCol, 82);
    ctxSh.fillStyle = soleCol;
    ctxSh.fillRect(0, 468, SW, 14);
    drawShoeShading(true);
  } else if (shoeStyle === 'loafers') {
    // Boss Dress Loafers / Pantofel: polished glossy leather + stitched apron + golden penny/horsebit bar!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Subtle dark leather burnished heel & toe gradient
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(0, 376, SW, 76);
    ctxSh.fillRect(24, 190, 168, 250);
    // Crisp stitched apron U-seam on vamp
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.beginPath();
    ctxSh.moveTo(286, 118);
    ctxSh.lineTo(286, 336);
    ctxSh.quadraticCurveTo(354, 368, 422, 336);
    ctxSh.lineTo(422, 118);
    ctxSh.stroke();
    // Sleek leather keeper strap + gleaming metallic gold horsebit bar across instep!
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(264, 182, 180, 46);
    ctxSh.strokeRect(264, 182, 180, 46);
    ctxSh.fillStyle = '#f2c84b';
    ctxSh.fillRect(310, 196, 88, 18);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 3.5;
    ctxSh.strokeRect(310, 196, 88, 18);
    // Polished leather collar piping
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(0, 0, SW, 44);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 42, SW, 5);
    // Stacked dress welt sole
    drawFoxingMidsole(soleCol, '#7a542e', 56);
    drawShoeShading(true);
  } else if (shoeStyle === 'runners') {
    // Polished Modern Tech Runners: breathable mesh upper + molded heel clip + dual aerodynamic speed swoosh + foam midsole!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Breathable athletic knit micro-dot pattern
    ctxSh.fillStyle = 'rgba(255,255,255,0.12)';
    for (let y = 78; y < 380; y += 16) {
      for (let x = 0; x < SW; x += 18) {
        ctxSh.fillRect(x + ((y / 16) % 2) * 9, y, 5, 5);
      }
    }
    // Molded heel counter & reflective heel pull-tab
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(22, 134, 168, 286);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.strokeRect(22, 134, 168, 286);
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(96, 12, 26, 92);
    ctxSh.strokeRect(96, 12, 26, 92);
    // Dual aerodynamic speed swoosh on side flank
    ctxSh.fillStyle = accCol;
    ctxSh.beginPath();
    ctxSh.moveTo(54, 336);
    ctxSh.quadraticCurveTo(174, 282, 286, 196);
    ctxSh.lineTo(298, 232);
    ctxSh.quadraticCurveTo(186, 334, 68, 376);
    ctxSh.closePath();
    ctxSh.fill();
    ctxSh.stroke();
    // Padded collar + athletic laces
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(0, 0, SW, 58);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 56, SW, 5);
    drawShoeLaces('#f5f2eb', 94, 304, 5, true, '#eef2f7');
    // Sculpted chunky foam midsole with colored air-cushion pod!
    drawFoxingMidsole(soleCol, accCol, 84);
    ctxSh.fillStyle = accCol;
    ctxSh.fillRect(72, 456, 76, 26);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 3.5;
    ctxSh.strokeRect(72, 456, 76, 26);
    drawShoeShading(false);
  } else {
    // Classic Street Sneakers (Polished High-Craft Canvas/Leather Sneakers!):
    // Padded collar, quarter stitching, side star-emblem chevron, recessed laced vamp, curved rubber toe-cap & foxing!
    ctxSh.fillStyle = shoeMain;
    ctxSh.fillRect(0, 0, SW, SH);
    // Padded ankle collar + back heel seam tape
    ctxSh.fillStyle = shoeLight;
    ctxSh.fillRect(0, 0, SW, 64);
    ctxSh.fillStyle = '#0c0d12';
    ctxSh.fillRect(0, 62, SW, 5);
    ctxSh.fillStyle = shoeDark;
    ctxSh.fillRect(94, 64, 34, 370);
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 4;
    ctxSh.strokeRect(94, 64, 34, 370);
    // Crisp contrast side racing chevron + circular ankle patch
    ctxSh.fillStyle = accCol;
    ctxSh.beginPath();
    ctxSh.moveTo(128, 294);
    ctxSh.lineTo(276, 224);
    ctxSh.lineTo(282, 266);
    ctxSh.lineTo(128, 336);
    ctxSh.closePath();
    ctxSh.fill();
    ctxSh.stroke();
    ctxSh.beginPath();
    ctxSh.arc(198, 146, 32, 0, Math.PI * 2);
    ctxSh.fillStyle = '#f5f2ea';
    ctxSh.fill();
    ctxSh.stroke();
    ctxSh.beginPath();
    ctxSh.arc(198, 146, 14, 0, Math.PI * 2);
    ctxSh.fillStyle = accCol;
    ctxSh.fill();
    // Stitched canvas quarter seam line
    ctxSh.setLineDash([10, 7]);
    ctxSh.strokeStyle = 'rgba(255,255,255,0.45)';
    ctxSh.lineWidth = 3;
    ctxSh.beginPath(); ctxSh.moveTo(128, 198); ctxSh.lineTo(280, 198); ctxSh.stroke();
    ctxSh.setLineDash([]);
    // Recessed tongue + classic criss-cross sneaker laces
    drawShoeLaces('#f5f1e6', 92, 310, 5, true, '#dfe5ec');
    // Iconic rounded rubber toe-cap overlay at front vamp
    ctxSh.fillStyle = soleCol;
    ctxSh.beginPath();
    ctxSh.ellipse(354, 424, 96, 62, 0, Math.PI, Math.PI * 2);
    ctxSh.fill();
    ctxSh.strokeStyle = '#0c0d12';
    ctxSh.lineWidth = 5;
    ctxSh.stroke();
    // Crisp vulcanized foxing midsole with accent pin-stripe
    drawFoxingMidsole(soleCol, accCol, 76);
    drawShoeShading(false);
  }

  const makeTex = (canvas: HTMLCanvasElement, flipY = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = flipY;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1, 1);
    tex.anisotropy = 4;
    return tex;
  };

  const out: GarmentTextureSet = {
    torsoMap: makeTex(cT, false),
    sleeveMap: makeTex(cS),
    pantsMap: makeTex(cP),
    shoeMap: makeTex(cSh, false),
  };
  garmentCache.set(cacheKey, out);
  return out;
}

let songketSashTex: THREE.CanvasTexture | null = null;

/** Crimson songket weave with gold borders + diamonds for the silat waist sash. */
export function getSongketSashTexture(): THREE.CanvasTexture {
  if (songketSashTex) return songketSashTex;
  const [c, ctx] = createCanvas(256, 64);
  ctx.fillStyle = '#8f1d1d';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#e5b856';
  ctx.fillRect(0, 5, 256, 5);
  ctx.fillRect(0, 54, 256, 5);
  for (let x = 16; x < 256; x += 32) {
    ctx.fillStyle = '#e5b856';
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x + 11, 32);
    ctx.lineTo(x, 46);
    ctx.lineTo(x - 11, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e1212';
    ctx.beginPath();
    ctx.arc(x, 32, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10, 11, 15, 0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 52);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  songketSashTex = tex;
  return tex;
}

export function getToonFabricTexture(
  pattern: CostumeDefinition['pattern'],
  baseHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `crowd_${pattern}_${baseHex}_${accentHex}`;
  const existing = garmentCache.get(key);
  if (existing) return existing.torsoMap;

  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  if (pattern === 'batik') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    for (let off = -256; off < 512; off += 38) {
      ctx.beginPath();
      for (let t = 0; t <= 256; t += 12) {
        const x = off + t * 0.85 + Math.sin(t * 0.16) * 6;
        if (t === 0) ctx.moveTo(x, t);
        else ctx.lineTo(x, t);
      }
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(12,13,18,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 256); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  garmentCache.set(key, { torsoMap: tex, sleeveMap: tex, pantsMap: tex, shoeMap: tex });
  return tex;
}
