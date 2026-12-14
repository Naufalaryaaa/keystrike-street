import * as THREE from 'three';

export type AuthenticSignId =
  // Street Alley (14 bespoke Indonesian street signs)
  | 'warkop'
  | 'bengkel'
  | 'minimarket'
  | 'fotocopy'
  | 'bakmi'
  | 'warteg'
  | 'warnet'
  | 'pangkas'
  | 'pulsa'
  | 'apotek'
  | 'laundry'
  | 'padang'
  | 'bangunan'
  | 'jpo_west'
  | 'jpo_east'
  // Pasar Malam (12 bespoke Indonesian night-market signs)
  | 'sate_madura'
  | 'bakso_urat'
  | 'martabak'
  | 'es_campur'
  | 'lempar_gelang'
  | 'takoyaki'
  | 'kerak_telor'
  | 'boneka_capit'
  | 'kopi_keliling'
  | 'gapura'
  | 'tong_setan'
  | 'rumah_hantu';

const signCache = new Map<AuthenticSignId, THREE.CanvasTexture>();

function makeCanvas(w = 512, h = 144): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalize(id: AuthenticSignId, c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  signCache.set(id, tex);
  return tex;
}

function strokeOutlineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  stroke: string,
  lineWidth = 7
): void {
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number, col = '#0d0e12', lw = 7): void {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
}

/**
 * Generates an authentic, hand-crafted real-world Indonesian shop/stall banner texture
 * for EVERY single ruko & pasar malam booth — zero generic copy-paste templates!
 */
export function getAuthenticSignTexture(id: AuthenticSignId): THREE.CanvasTexture {
  const cached = signCache.get(id);
  if (cached) return cached;

  const W = 512;
  const H = 144;
  const [c, ctx] = makeCanvas(W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  switch (id) {
    // =========================================================================
    // STREET ALLEY — 14 BESPOKE REAL INDONESIAN RUKO BANNERS
    // =========================================================================

    case 'warteg': {
      // Iconic Warteg Kharisma Bahari: bright yellow + emerald green + red bold white-outlined title + WB oval emblem!
      const bg = ctx.createLinearGradient(0, 0, 0, 100);
      bg.addColorStop(0, '#fff228');
      bg.addColorStop(1, '#f7cf16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, 100);
      ctx.fillStyle = '#0d9c46';
      ctx.fillRect(0, 0, W, 12);
      ctx.fillRect(0, 100, W, 44);
      ctx.fillStyle = '#df1f1f';
      ctx.fillRect(0, 12, W, 5);
      ctx.fillRect(0, 96, W, 5);

      // Left iconic oval crest ("WB")
      ctx.save();
      ctx.translate(60, 56);
      ctx.fillStyle = '#0d9c46';
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#df1f1f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff228';
      ctx.font = '900 28px "Chakra Petch", Impact, sans-serif';
      ctx.fillText('WB', 0, 2);
      ctx.restore();

      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'WARTEG BAHARI', 292, 56, '#e01b1b', '#ffffff', 10);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0b5c28';
      ctx.strokeText('WARTEG BAHARI', 292, 56);
      ctx.fillStyle = '#e01b1b';
      ctx.fillText('WARTEG BAHARI', 292, 56);

      ctx.fillStyle = '#fff9d6';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('WARTEG MODERN • NASI RAMES • OREK TEMPE • 24 JAM', 256, 122);
      drawFrame(ctx, W, H);
      break;
    }

    case 'warkop': {
      // Authentic Indonesian Warkop Indomie Spanduk: emerald green + warm yellow swoosh + steaming cup + FREE WIFI pill!
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0f5c32');
      bg.addColorStop(1, '#187842');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Indomie-inspired red-yellow curved ribbon along bottom
      ctx.fillStyle = '#e02424';
      ctx.fillRect(0, 96, W, 48);
      ctx.fillStyle = '#ffd629';
      ctx.fillRect(0, 92, W, 8);
      // Warm steaming coffee cup emblem on left
      ctx.fillStyle = '#fff6df';
      ctx.fillRect(28, 38, 44, 34);
      ctx.strokeStyle = '#fff6df';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(72, 55, 11, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd629';
      ctx.lineWidth = 4;
      for (const sx of [40, 52, 64]) {
        ctx.beginPath();
        ctx.moveTo(sx, 32);
        ctx.quadraticCurveTo(sx + 5, 22, sx, 14);
        ctx.stroke();
      }
      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'WARKOP 24 JAM', 274, 48, '#ffe038', '#0c2918', 8);
      // "FREE WIFI" badge on right
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(422, 16, 74, 28);
      ctx.fillStyle = '#0f5c32';
      ctx.font = '900 14px "Space Grotesk", sans-serif';
      ctx.fillText('FREE WIFI', 459, 31);

      ctx.fillStyle = '#fff7e0';
      ctx.font = '800 20px "Space Grotesk", sans-serif';
      ctx.fillText('INDOMIE • KOPI TUBRUK • ES TEH • GORENGAN', 256, 120);
      drawFrame(ctx, W, H);
      break;
    }

    case 'bengkel': {
      // Gritty Indonesian Motor Workshop Banner: red/black diagonal oil-brand stripes + checkered racing edge + gear icon!
      ctx.fillStyle = '#181b22';
      ctx.fillRect(0, 0, W, H);
      // Diagonal racing crimson stripe across center
      ctx.fillStyle = '#c81e1e';
      ctx.beginPath();
      ctx.moveTo(64, 0);
      ctx.lineTo(W - 44, 0);
      ctx.lineTo(W - 84, 96);
      ctx.lineTo(24, 96);
      ctx.closePath();
      ctx.fill();
      // Checkered racing flags on far left & right
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#ffffff' : '#111318';
          ctx.fillRect(6 + col * 14, 6 + r * 15, 14, 15);
          ctx.fillRect(W - 34 + col * 14, 6 + r * 15, 14, 15);
        }
      }
      ctx.fillStyle = '#f5c22c';
      ctx.fillRect(0, 96, W, 48);
      ctx.font = 'italic 900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'BENGKEL JAYA', 256, 50, '#ffffff', '#101218', 8);
      ctx.fillStyle = '#14161c';
      ctx.font = '900 20px "Space Grotesk", sans-serif';
      ctx.fillText('SERVIS MOTOR • GANTI OLI • TAMBAL BAN TUBELESS', 256, 120);
      drawFrame(ctx, W, H);
      break;
    }

    case 'minimarket': {
      // Iconic 3-Stripe Indonesian Minimarket Fascia (Blue / Red / Yellow!)
      ctx.fillStyle = '#0f4fa8';
      ctx.fillRect(0, 0, W, 48);
      ctx.fillStyle = '#e02828';
      ctx.fillRect(0, 48, W, 50);
      ctx.fillStyle = '#f5c22c';
      ctx.fillRect(0, 98, W, 46);
      ctx.font = '900 46px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'MAKMUR MART', 256, 56, '#ffffff', '#0d0e12', 8);
      ctx.fillStyle = '#141822';
      ctx.font = '900 20px "Space Grotesk", sans-serif';
      ctx.fillText('MINIMARKET • KELONTONG • ATM • BUKA 24 JAM', 256, 120);
      drawFrame(ctx, W, H);
      break;
    }

    case 'fotocopy': {
      // Classic Campus Indonesian Fotocopy Banner: royal blue + crisp white + bright yellow + red RP 200 starburst!
      ctx.fillStyle = '#154ea6';
      ctx.fillRect(0, 0, W, 94);
      ctx.fillStyle = '#ffd92e';
      ctx.fillRect(0, 94, W, 50);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(16, 14, 72, 66);
      ctx.fillStyle = '#154ea6';
      ctx.fillRect(26, 28, 52, 12);
      ctx.fillRect(26, 48, 52, 20);
      // Red starburst promo badge on right ("MURAH!")
      ctx.save();
      ctx.translate(454, 48);
      ctx.fillStyle = '#e02424';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 === 0 ? 34 : 24;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff599';
      ctx.font = '900 15px "Space Grotesk", sans-serif';
      ctx.fillText('RP 200', 0, 1);
      ctx.restore();

      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'FOTOCOPY & ATK', 258, 50, '#ffffff', '#0a1f47', 8);
      ctx.fillStyle = '#111d38';
      ctx.font = '900 20px "Space Grotesk", sans-serif';
      ctx.fillText('PRINT WARNA • JILID SKRIPSI • SCAN • LAMINATING', 256, 118);
      drawFrame(ctx, W, H);
      break;
    }

    case 'bakmi': {
      // Heritage Pecinan Bakmi Signboard: deep crimson lacquer + gold ornate inner frame + red/gold circular seal!
      ctx.fillStyle = '#6b0f14';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#f5c238';
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, W - 28, H - 28);
      ctx.strokeStyle = '#ffd978';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, W - 44, H - 44);
      // Gold circular heritage seal on left
      ctx.fillStyle = '#f5c238';
      ctx.beginPath();
      ctx.arc(68, 72, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b0f14';
      ctx.font = '900 32px serif';
      ctx.fillText('麵', 68, 74);

      ctx.font = '900 42px "Chakra Petch", Georgia, serif';
      strokeOutlineText(ctx, 'BAKMI KO ACIANG', 292, 54, '#ffe58a', '#2b0608', 7);
      ctx.fillStyle = '#fff2d6';
      ctx.font = '700 19px "Space Grotesk", sans-serif';
      ctx.fillText('BAKMI AYAM JAMUR • PANGSIT REBUS • BUKA MALAM', 292, 102);
      drawFrame(ctx, W, H);
      break;
    }

    case 'warnet': {
      // Futuristic Cyber Warnet 24H: dark slate grid + dual cyan/magenta neon tube border!
      ctx.fillStyle = '#0c1122';
      ctx.fillRect(0, 0, W, H);
      // Subtle cyber grid lines
      ctx.strokeStyle = 'rgba(56, 236, 255, 0.16)';
      ctx.lineWidth = 1.5;
      for (let gx = 0; gx < W; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ff48b0';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.strokeStyle = '#38ecff';
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'WARNET 24 JAM', 256, 54, '#5cf2ff', '#1b0b2e', 7);
      ctx.fillStyle = '#ff6ec7';
      ctx.font = '800 19px "Space Grotesk", sans-serif';
      ctx.fillText('RTX GAMING PC • FIBER OPTIC • VIP AC • PRINT', 256, 104);
      drawFrame(ctx, W, H);
      break;
    }

    case 'pangkas': {
      // Authentic Indonesian Pangkas Rambut Asli Garut: cream/navy center flanked by red-white-blue barber stripes!
      ctx.fillStyle = '#f8f3e8';
      ctx.fillRect(0, 0, W, H);
      // Diagonal red-white-blue barber stripe bars on left & right!
      const drawBarberBar = (ox: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, 8, 52, H - 16);
        ctx.clip();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox, 8, 52, H - 16);
        ctx.lineWidth = 14;
        for (let i = -2; i < 6; i++) {
          ctx.strokeStyle = i % 2 === 0 ? '#d92424' : '#184fa8';
          ctx.beginPath();
          ctx.moveTo(ox - 20, i * 32);
          ctx.lineTo(ox + 72, i * 32 + 52);
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = '#0d0e12';
        ctx.lineWidth = 3;
        ctx.strokeRect(ox, 8, 52, H - 16);
      };
      drawBarberBar(12);
      drawBarberBar(W - 64);

      ctx.fillStyle = '#183566';
      ctx.fillRect(72, 92, W - 144, 38);
      ctx.font = '900 38px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'PANGKAS RAMBUT', 256, 48, '#c91e1e', '#ffffff', 6);
      ctx.fillStyle = '#fff5e0';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('ASLI GARUT • FADE • CUKUR RAPI • PIJAT', 256, 112);
      drawFrame(ctx, W, H);
      break;
    }

    case 'pulsa': {
      // Authentic Indonesian Konter HP & Pulsa: loud bright red & yellow sunburst blocks!
      ctx.fillStyle = '#e01b1b';
      ctx.fillRect(0, 0, W, 94);
      ctx.fillStyle = '#ffe01b';
      ctx.fillRect(0, 94, W, 50);
      // Signal bars icon on left
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#ffe01b';
        ctx.fillRect(22 + i * 13, 72 - i * 14, 9, 14 + i * 14);
      }
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'COUNTER PULSA', 278, 48, '#fff740', '#180c0c', 8);
      ctx.fillStyle = '#14151c';
      ctx.font = '900 20px "Space Grotesk", sans-serif';
      ctx.fillText('KUOTA ALL OPERATOR • TOP UP GAME • SERVIS HP', 256, 118);
      drawFrame(ctx, W, H);
      break;
    }

    case 'apotek': {
      // Crisp Indonesian Pharmacy Sign: pure white + emerald medical cross!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0e8f48';
      ctx.fillRect(0, 0, W, 14);
      ctx.fillRect(0, 96, W, 48);
      // Green Pharmacy Cross in circle on left
      ctx.fillStyle = '#0e8f48';
      ctx.beginPath();
      ctx.arc(62, 56, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(54, 34, 16, 44);
      ctx.fillRect(40, 48, 44, 16);

      ctx.fillStyle = '#0b6b36';
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      ctx.fillText('APOTEK SEHAT', 286, 56);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 19px "Space Grotesk", sans-serif';
      ctx.fillText('OBAT RESEP • VITAMIN • ALKES • BUKA 24 JAM', 256, 120);
      drawFrame(ctx, W, H);
      break;
    }

    case 'laundry': {
      // Fresh Sky-Blue & White Bubbly Indonesian Laundry Banner!
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#1678cf');
      bg.addColorStop(1, '#26a8e8');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Cute soap bubbles
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      for (const [bx, by, br] of [
        [44, 42, 22],
        [78, 76, 14],
        [456, 44, 24],
        [424, 82, 13],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe136';
      ctx.fillRect(0, 98, W, 46);
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'LAUNDRY KILAT', 256, 52, '#ffffff', '#0b3566', 8);
      ctx.fillStyle = '#0f2b52';
      ctx.font = '900 19px "Space Grotesk", sans-serif';
      ctx.fillText('CUCI KILOAN • SETRIKA UAP • WANGI • 3 JAM JADI', 256, 121);
      drawFrame(ctx, W, H);
      break;
    }

    case 'padang': {
      // Authentic RM Padang Sign: deep maroon/gold + stylized Rumah Gadang curved roof crest!
      ctx.fillStyle = '#781014';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f5c230';
      ctx.fillRect(0, 0, W, 12);
      ctx.fillRect(0, 98, W, 46);
      // Stylized Golden Minang Rumah Gadang curved horn silhouette on left
      ctx.fillStyle = '#f5c230';
      ctx.beginPath();
      ctx.moveTo(22, 34);
      ctx.quadraticCurveTo(56, 62, 92, 34);
      ctx.lineTo(80, 78);
      ctx.lineTo(34, 78);
      ctx.closePath();
      ctx.fill();

      ctx.font = '900 42px "Chakra Petch", Georgia, serif';
      strokeOutlineText(ctx, 'RM PADANG ASLI', 292, 54, '#ffe56e', '#260405', 8);
      ctx.fillStyle = '#520a0d';
      ctx.font = '900 19px "Space Grotesk", sans-serif';
      ctx.fillText('RENDANG • AYAM POP • GULAI TUNJANG • DENDENG', 256, 121);
      drawFrame(ctx, W, H);
      break;
    }

    case 'bangunan': {
      // Industrial Hardware Store Banner: bold orange/slate + yellow-black hazard strip!
      ctx.fillStyle = '#242933';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f26e1d';
      ctx.fillRect(0, 0, W, 94);
      // Hazard diagonal yellow/black strip along bottom border
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 124, W, 20);
      ctx.clip();
      ctx.fillStyle = '#ffd229';
      ctx.fillRect(0, 124, W, 20);
      ctx.fillStyle = '#14161c';
      for (let x = -20; x < W + 20; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 124);
        ctx.lineTo(x + 18, 124);
        ctx.lineTo(x + 6, 144);
        ctx.lineTo(x - 12, 144);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'TB MAJU JAYA', 256, 48, '#ffffff', '#1b1d24', 8);
      ctx.fillStyle = '#ffe599';
      ctx.font = '800 17px "Space Grotesk", sans-serif';
      ctx.fillText('SEMEN • CAT TEMBOK • BESI • PIPA • ALAT LISTRIK', 256, 109);
      drawFrame(ctx, W, H);
      break;
    }

    case 'jpo_west':
    case 'jpo_east': {
      // Authentic Jakarta Dishub / Highway Overhead Green Directional Sign!
      ctx.fillStyle = '#0d6b3b';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, W - 24, H - 24);
      // White upward highway arrow on left
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(64, 32);
      ctx.lineTo(94, 68);
      ctx.lineTo(76, 68);
      ctx.lineTo(76, 110);
      ctx.lineTo(52, 110);
      ctx.lineTo(52, 68);
      ctx.lineTo(34, 68);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px "Space Grotesk", Arial, sans-serif';
      ctx.fillText(id === 'jpo_west' ? 'HALTE BLOK M' : 'PASAR BARU', 292, 56);
      ctx.fillStyle = '#ffe35c';
      ctx.font = '800 20px "Space Grotesk", sans-serif';
      ctx.fillText('JPO PENYEBERANGAN • HATI-HATI DI JALAN', 292, 102);
      drawFrame(ctx, W, H, '#0c2116', 6);
      break;
    }

    // =========================================================================
    // PASAR MALAM FESTIVAL — 12 BESPOKE REAL INDONESIAN NIGHT-MARKET BANNERS
    // =========================================================================

    case 'sate_madura': {
      // Authentic Sate Madura Banner: iconic red-white Madura horizontal stripes + bright yellow + flame red title!
      ctx.fillStyle = '#ffe029';
      ctx.fillRect(0, 0, W, H);
      // Iconic Madura red-white striped left badge
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#d91e1e' : '#ffffff';
        ctx.fillRect(10, 10 + i * 20, 74, 20);
      }
      ctx.strokeStyle = '#0d0e12';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, 74, 120);
      ctx.fillStyle = '#c81818';
      ctx.fillRect(92, 96, W - 102, 38);
      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'SATE MADURA', 298, 52, '#d91818', '#ffffff', 9);
      ctx.fillStyle = '#fff5cc';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('SATE AYAM • SATE KAMBING • LONTONG BUMBU KACANG', 298, 115);
      drawFrame(ctx, W, H);
      break;
    }

    case 'bakso_urat': {
      // Authentic Indonesian Bakso Gerobak Banner: bright blue/yellow/red + steaming mangkok icon!
      ctx.fillStyle = '#1562b8';
      ctx.fillRect(0, 0, W, 94);
      ctx.fillStyle = '#ffe029';
      ctx.fillRect(0, 94, W, 50);
      // Steaming Bakso bowl icon on left
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(58, 56, 28, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#d92222';
      ctx.fillRect(30, 52, 56, 7);
      ctx.fillStyle = '#8c5a32';
      ctx.beginPath();
      ctx.arc(48, 46, 8, 0, Math.PI * 2);
      ctx.arc(64, 44, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'BAKSO URAT BOSS', 292, 50, '#ffe338', '#0a1f3d', 8);
      ctx.fillStyle = '#b81414';
      ctx.font = '900 19px "Space Grotesk", sans-serif';
      ctx.fillText('BAKSO BERANAK • MIE AYAM • TETELAN • SAMBEL RAWIT', 256, 119);
      drawFrame(ctx, W, H);
      break;
    }

    case 'martabak': {
      // Iconic Glowing Night Martabak Lightbox: bright yellow-gold top + royal blue bottom + red bold title!
      ctx.fillStyle = '#fff042';
      ctx.fillRect(0, 0, W, 94);
      ctx.fillStyle = '#103b8c';
      ctx.fillRect(0, 94, W, 50);
      ctx.fillStyle = '#e02424';
      ctx.fillRect(0, 0, W, 12);
      // Golden moon/martabak circle badge on left
      ctx.fillStyle = '#e8951a';
      ctx.beginPath();
      ctx.arc(58, 54, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff4b8';
      ctx.beginPath();
      ctx.arc(58, 54, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b3314';
      ctx.fillRect(45, 48, 26, 12);

      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'MARTABAK SULTAN', 292, 54, '#d91b1b', '#ffffff', 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('MANIS COKLAT KEJU • PANDAN • TELOR BEBEK WISJMAN', 256, 119);
      drawFrame(ctx, W, H);
      break;
    }

    case 'es_campur': {
      // Tropical Pink-Lime-Cyan Es Campur Splash Banner!
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#ff4896');
      bg.addColorStop(0.55, '#ff77b8');
      bg.addColorStop(1, '#26c97a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Cute watermelon slice on left
      ctx.fillStyle = '#149c46';
      ctx.beginPath();
      ctx.arc(56, 62, 32, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ff3848';
      ctx.beginPath();
      ctx.arc(56, 62, 24, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.fill();

      ctx.fillStyle = 'rgba(20, 66, 44, 0.86)';
      ctx.fillRect(12, 98, W - 24, 34);
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'ES CAMPUR SEGAR', 286, 52, '#ffffff', '#7a0f44', 8);
      ctx.fillStyle = '#fff599';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('ES BUAH • DURIAN • ALPUKAT KOCOK • SYRUP COCO', 256, 116);
      drawFrame(ctx, W, H);
      break;
    }

    case 'lempar_gelang': {
      // Carnival Marquee ringed with glowing golden circus light bulbs!
      ctx.fillStyle = '#381252';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c81c2e';
      ctx.fillRect(18, 18, W - 36, H - 36);
      // Glowing marquee bulb dots all around border!
      ctx.fillStyle = '#ffe866';
      for (let bx = 14; bx <= W - 14; bx += 26) {
        ctx.beginPath();
        ctx.arc(bx, 11, 5, 0, Math.PI * 2);
        ctx.arc(bx, H - 11, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'LEMPAR GELANG', 256, 56, '#ffe552', '#1d072b', 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('HADIAH BONEKA JUMBO & SNACK • CUMA 5K!', 256, 102);
      drawFrame(ctx, W, H);
      break;
    }

    case 'takoyaki': {
      // Warm Japanese-Indo Street Yatai Sign: cream paper + crimson sun circle + brush typography!
      ctx.fillStyle = '#f8f0dc';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#d42020';
      ctx.beginPath();
      ctx.arc(64, 72, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff7e2';
      ctx.font = '900 30px serif';
      ctx.fillText('蛸', 64, 74);

      ctx.fillStyle = '#1b1818';
      ctx.fillRect(114, 96, W - 128, 36);
      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'TAKOYAKI & CILOK', 302, 54, '#1b1818', '#ffffff', 6);
      ctx.fillStyle = '#ffd966';
      ctx.font = '800 17px "Space Grotesk", sans-serif';
      ctx.fillText('KATSUOBUSHI • SAUS PEDAS • MAYO MELTED', 302, 114);
      drawFrame(ctx, W, H, '#b81a1a', 8);
      break;
    }

    case 'kerak_telor': {
      // Authentic Betawi Kerak Telor Banner: emerald green + bright yellow + Gigi Balang triangle teeth trim!
      ctx.fillStyle = '#ffe029';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#11803c';
      ctx.fillRect(0, 0, W, 24);
      ctx.fillRect(0, 104, W, 40);
      // Authentic Betawi Gigi Balang triangle teeth along top!
      ctx.fillStyle = '#11803c';
      for (let gx = 0; gx < W; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 24);
        ctx.lineTo(gx + 14, 38);
        ctx.lineTo(gx + 28, 24);
        ctx.closePath();
        ctx.fill();
      }
      ctx.font = '900 44px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'KERAK TELOR', 256, 66, '#d61c1c', '#ffffff', 9);
      ctx.fillStyle = '#fff9d6';
      ctx.font = '800 18px "Space Grotesk", sans-serif';
      ctx.fillText('KHAS BETAWI ASLI • TELOR BEBEK • SERUNDENG', 256, 124);
      drawFrame(ctx, W, H);
      break;
    }

    case 'boneka_capit': {
      // Neon Pink-Purple-Cyan Claw Arcade Marquee!
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#36104a');
      bg.addColorStop(0.5, '#68146e');
      bg.addColorStop(1, '#261452');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#ff59be';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.strokeStyle = '#48f5ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, W - 36, H - 36);
      // Cute teddy silhouette on left
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(60, 74, 24, 0, Math.PI * 2);
      ctx.arc(42, 52, 10, 0, Math.PI * 2);
      ctx.arc(78, 52, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '900 42px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'BONEKA CAPIT', 286, 54, '#ff77d4', '#140620', 8);
      ctx.fillStyle = '#5cf5ff';
      ctx.font = '900 19px "Space Grotesk", sans-serif';
      ctx.fillText('ARCADE CLAW • RP 2.000 / KOIN • PASTI DAPET!', 286, 104);
      drawFrame(ctx, W, H);
      break;
    }

    case 'kopi_keliling': {
      // Trendy Indonesian Street-Coffee Chalkboard / Vintage Forest-Green Espresso Sign!
      ctx.fillStyle = '#152b22';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e8b954';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, W - 24, H - 24);
      // Coffee bean emblem on left
      ctx.fillStyle = '#e8b954';
      ctx.beginPath();
      ctx.ellipse(58, 72, 22, 30, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#152b22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(48, 46);
      ctx.quadraticCurveTo(64, 72, 68, 98);
      ctx.stroke();

      ctx.fillStyle = '#faf0d7';
      ctx.font = '900 42px "Chakra Petch", Georgia, serif';
      ctx.fillText('KOPI KELILING', 286, 54);
      ctx.fillStyle = '#e8b954';
      ctx.font = '800 19px "Space Grotesk", sans-serif';
      ctx.fillText('ES KOPI SUSU • GULA AREN • AMERICANO • 10K', 286, 104);
      drawFrame(ctx, W, H);
      break;
    }

    case 'gapura': {
      // Grand Nusantara Pasar Malam Entrance Banner!
      ctx.fillStyle = '#7a1018';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f5c230';
      ctx.fillRect(0, 0, W, 14);
      ctx.fillRect(0, H - 14, W, 14);
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 22, W - 36, H - 44);
      ctx.font = '900 46px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'PASAR MALAM', 256, 56, '#ffe46b', '#2b0508', 8);
      ctx.fillStyle = '#fff5de';
      ctx.font = '800 20px "Space Grotesk", sans-serif';
      ctx.fillText('★ FESTIVAL RAKYAT KEYSTRIKE STREET ★', 256, 104);
      drawFrame(ctx, W, H);
      break;
    }

    case 'tong_setan': {
      // Vintage Hand-Painted Indonesian Pasar Malam Tong Setan Sunburst Poster!
      ctx.fillStyle = '#a81414';
      ctx.fillRect(0, 0, W, H);
      // Fiery golden sunburst rays radiating from center!
      ctx.fillStyle = '#e8681c';
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = a0 + Math.PI / 16;
        ctx.beginPath();
        ctx.moveTo(W / 2, H / 2);
        ctx.lineTo(W / 2 + Math.cos(a0) * 360, H / 2 + Math.sin(a0) * 360);
        ctx.lineTo(W / 2 + Math.cos(a1) * 360, H / 2 + Math.sin(a1) * 360);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#181418';
      ctx.fillRect(14, 96, W - 28, 36);
      ctx.font = '900 48px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'TONG SETAN', 256, 52, '#ffe538', '#140808', 9);
      ctx.fillStyle = '#ffd966';
      ctx.font = '900 18px "Space Grotesk", sans-serif';
      ctx.fillText('ATRAKSI MOTOR TERBANG • NYALI TINGGI • TIKET 10K', 256, 114);
      drawFrame(ctx, W, H);
      break;
    }

    case 'rumah_hantu': {
      // Spooky Pasar Malam Haunted House Banner: midnight purple + eerie moon + slime-green/blood-red title!
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#120822');
      bg.addColorStop(1, '#2a0d3d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Eerie full moon on left
      ctx.fillStyle = '#fff2a6';
      ctx.beginPath();
      ctx.arc(62, 64, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0a2e';
      ctx.beginPath();
      ctx.arc(74, 58, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '900 46px "Chakra Petch", Impact, sans-serif';
      strokeOutlineText(ctx, 'RUMAH HANTU', 286, 54, '#5cff6e', '#0a0414', 9);
      ctx.fillStyle = '#ff4d6d';
      ctx.font = '900 19px "Space Grotesk", sans-serif';
      ctx.fillText('WAHANA UJI NYALI • BERANI MASUK? • 15K', 286, 106);
      drawFrame(ctx, W, H, '#4c1866', 8);
      break;
    }
  }

  return finalize(id, c);
}
