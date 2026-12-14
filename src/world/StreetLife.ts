import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TimeOfDay } from '../data/stages';
import { attachInkOutline, createToonMaterial } from './toon';
import {
  createIndonesianCar,
  createMotorMatic,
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

function createStandSignTexture(
  line1: string,
  line2: string,
  bg: string,
  accent: string,
  text: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#0d0e12';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 306);
  ctx.fillStyle = accent;
  ctx.fillRect(16, 18, 224, 90);
  ctx.fillStyle = '#111216';
  ctx.font = '700 34px "Chakra Petch", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 128, 76);
  ctx.fillStyle = text;
  ctx.font = '700 26px "Chakra Petch", Impact, sans-serif';
  ctx.fillText(line2, 128, 178);
  ctx.fillStyle = accent;
  ctx.fillRect(42, 222, 172, 10);
  ctx.fillStyle = text;
  ctx.font = '700 21px "Space Grotesk", sans-serif';
  ctx.fillText('BUKA 24 JAM', 128, 274);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface StreetBird {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  angle: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  speed: number;
  flapPhase: number;
}

/**
 * Adds living Indonesian street atmosphere across the full 360° block (especially filling
 * the south side by Warnet 24 Jam, Warteg Bahari, Pos Ronda & Pangkas Rambut) with ultra-low draw calls:
 * - Merged sidewalk street furniture (warteg tables, plastic stools, parked motor matic bikes,
 *   traffic cones, gallon stacks, trash bins, Pos Ronda bench & kentongan, A-frame shop boards)
 * - Overhead swaying street pennants & hanging warung string lights
 * - 2 animated passing scooters (including an Ojol rider) cruising the outer lane
 * - Flock of 8 circling street pigeons above the ruko rooftops
 */
export class StreetLife {
  public readonly group = new THREE.Group();

  private readonly vehicles: AnimatedVehicleHandle[] = [];
  private readonly birds: StreetBird[] = [];
  private readonly swayLines: { group: THREE.Group; phase: number }[] = [];
  private readonly nightBulbMat: THREE.MeshBasicMaterial;
  private readonly headlightMat: THREE.MeshBasicMaterial;
  private readonly taillightMat: THREE.MeshBasicMaterial;
  private elapsed = 0;

  constructor() {
    this.nightBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
    this.headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });
    this.taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });

    this.buildStaticSouthAndStreetProps();
    this.buildStandingBoards();
    this.buildOverheadPennantsAndLights();
    this.buildPassingTraffic();
    this.buildCirclingBirds();
  }

  private buildStaticSouthAndStreetProps(): void {
    const darkMetalGeos: THREE.BufferGeometry[] = [];
    const woodGeos: THREE.BufferGeometry[] = [];
    const redPlasticGeos: THREE.BufferGeometry[] = [];
    const bluePlasticGeos: THREE.BufferGeometry[] = [];
    const orangeConeGeos: THREE.BufferGeometry[] = [];
    const whiteAccentGeos: THREE.BufferGeometry[] = [];
    const greenBinGeos: THREE.BufferGeometry[] = [];

    const addStool = (bucket: THREE.BufferGeometry[], x: number, y: number, z: number) => {
      bucket.push(boxAt(0.36, 0.05, 0.36, x, y + 0.44, z));
      for (const sx of [-0.14, 0.14]) {
        for (const sz of [-0.14, 0.14]) {
          bucket.push(boxAt(0.045, 0.44, 0.045, x + sx, y + 0.22, z + sz));
        }
      }
    };

    const addWartegTable = (x: number, y: number, z: number) => {
      woodGeos.push(boxAt(1.32, 0.06, 0.72, x, y + 0.74, z));
      for (const sx of [-0.58, 0.58]) {
        for (const sz of [-0.28, 0.28]) {
          darkMetalGeos.push(boxAt(0.05, 0.74, 0.05, x + sx, y + 0.37, z + sz));
        }
      }
      // Condiment jars & tissue box on table
      redPlasticGeos.push(boxAt(0.16, 0.1, 0.12, x - 0.18, y + 0.82, z));
      whiteAccentGeos.push(cylAt(0.035, 0.04, 0.14, 7, x + 0.12, y + 0.84, z + 0.06));
      redPlasticGeos.push(cylAt(0.03, 0.035, 0.13, 7, x + 0.24, y + 0.835, z - 0.04));
    };

    const addParkedScooter = (
      bodyBucket: THREE.BufferGeometry[],
      x: number,
      y: number,
      z: number,
      yaw: number
    ) => {
      const localParts: [THREE.BufferGeometry[], THREE.BufferGeometry][] = [
        // Wheels
        [darkMetalGeos, cylAt(0.24, 0.24, 0.12, 10, 0, 0.24, 0.52, 0, 0, Math.PI / 2)],
        [darkMetalGeos, cylAt(0.24, 0.24, 0.12, 10, 0, 0.24, -0.52, 0, 0, Math.PI / 2)],
        // Main body fairing & rear fender
        [bodyBucket, boxAt(0.42, 0.42, 0.74, 0, 0.54, -0.3)],
        [bodyBucket, boxAt(0.4, 0.58, 0.24, 0, 0.62, 0.42, 0, -0.18, 0)],
        // Footboard & dark leather seat
        [darkMetalGeos, boxAt(0.38, 0.09, 0.55, 0, 0.32, 0.06)],
        [darkMetalGeos, boxAt(0.36, 0.12, 0.66, 0, 0.78, -0.26)],
        // Handlebars & headlamp
        [darkMetalGeos, boxAt(0.68, 0.06, 0.08, 0, 0.96, 0.38)],
        [whiteAccentGeos, boxAt(0.2, 0.12, 0.08, 0, 0.92, 0.48)],
      ];
      const rotMat = new THREE.Matrix4().makeRotationY(yaw);
      const transMat = new THREE.Matrix4().makeTranslation(x, y, z);
      const full = transMat.multiply(rotMat);
      for (const [bucket, geo] of localParts) {
        geo.applyMatrix4(full);
        bucket.push(geo);
      }
    };

    const addTrafficCone = (x: number, y: number, z: number) => {
      orangeConeGeos.push(boxAt(0.38, 0.05, 0.38, x, y + 0.025, z));
      orangeConeGeos.push(cylAt(0.055, 0.15, 0.54, 8, x, y + 0.31, z));
      whiteAccentGeos.push(cylAt(0.088, 0.115, 0.13, 8, x, y + 0.34, z));
    };

    const addWaterGallon = (x: number, y: number, z: number) => {
      bluePlasticGeos.push(cylAt(0.14, 0.14, 0.4, 10, x, y + 0.2, z));
      whiteAccentGeos.push(cylAt(0.045, 0.05, 0.08, 8, x, y + 0.43, z));
    };

    const addTrashBin = (x: number, y: number, z: number) => {
      greenBinGeos.push(cylAt(0.24, 0.2, 0.64, 10, x, y + 0.32, z));
      darkMetalGeos.push(cylAt(0.26, 0.26, 0.07, 10, x, y + 0.66, z));
    };

    // ---- 1. WARTEG BAHARI & SOUTH SIDEWALK SEATING (z = 7.2 .. 7.8, y = 0.2) ----
    addWartegTable(-7.8, 0.2, 7.45);
    addStool(bluePlasticGeos, -8.35, 0.2, 7.45);
    addStool(redPlasticGeos, -7.25, 0.2, 7.45);
    addStool(bluePlasticGeos, -7.8, 0.2, 6.85);

    addWartegTable(2.3, 0.2, 7.45);
    addStool(redPlasticGeos, 1.72, 0.2, 7.45);
    addStool(bluePlasticGeos, 2.88, 0.2, 7.45);
    addStool(redPlasticGeos, 2.3, 0.2, 6.88);

    // ---- 2. POS RONDA HANGOUT DETAILS (around x = -10.0, z = 7.3) ----
    woodGeos.push(boxAt(1.5, 0.08, 0.45, -10.1, 0.66, 7.25)); // bench
    woodGeos.push(boxAt(0.08, 0.46, 0.38, -10.72, 0.43, 7.25));
    woodGeos.push(boxAt(0.08, 0.46, 0.38, -9.48, 0.43, 7.25));
    // Traditional wooden kentongan hanging on Pos Ronda post
    woodGeos.push(cylAt(0.065, 0.065, 0.44, 8, -9.35, 1.88, 6.82));
    // Blue water gallon & thermos crate near Warteg
    addWaterGallon(-6.45, 0.2, 7.65);
    addWaterGallon(-6.12, 0.2, 7.65);
    addWaterGallon(-6.28, 0.2, 7.32);

    // ---- 3. PARKED MOTOR MATIC LINEUP OUTSIDE WARNET 24 JAM & COUNTER PULSA (z = 6.12, y = 0) ----
    addParkedScooter(redPlasticGeos, -2.9, 0, 6.12, 2.45);
    addParkedScooter(bluePlasticGeos, -1.85, 0, 6.14, 2.52);
    addParkedScooter(whiteAccentGeos, -0.75, 0, 6.16, 2.42);
    addParkedScooter(redPlasticGeos, 4.95, 0, 6.12, -2.55);
    addParkedScooter(greenBinGeos, 6.05, 0, 6.12, -2.42); // Ojol parked bike!
    // One more parked scooter on far west north curb near crosswalk
    addParkedScooter(bluePlasticGeos, -9.2, 0, -1.8, 0.62);

    // ---- 4. TRAFFIC CONES, TRASH BINS & STREET CURB DETAILS ----
    addTrafficCone(-6.4, 0, 5.95);
    addTrafficCone(-5.7, 0, 6.05);
    addTrafficCone(8.2, 0, 5.95);
    addTrafficCone(-7.2, 0, -1.9);

    addTrashBin(-4.2, 0.2, 7.25);
    addTrashBin(3.75, 0.2, 7.25);
    addTrashBin(7.6, 0.2, -2.75);
    addTrashBin(-5.8, 0.2, -2.75);

    // Stack of red/blue drink crates outside Toko Kelontong & Warteg
    redPlasticGeos.push(boxAt(0.46, 0.34, 0.36, 0.65, 0.37, 7.62));
    bluePlasticGeos.push(boxAt(0.46, 0.34, 0.36, 0.65, 0.71, 7.62));
    redPlasticGeos.push(boxAt(0.46, 0.34, 0.36, 1.16, 0.37, 7.62));

    const emitMerged = (geos: THREE.BufferGeometry[], color: number, outline = 0.013) => {
      if (geos.length === 0) return;
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, createToonMaterial({ color }));
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      attachInkOutline(mesh, outline, 0x0d0e12);
      this.group.add(mesh);
    };

    emitMerged(darkMetalGeos, 0x20232b, 0.012);
    emitMerged(woodGeos, 0x875c38, 0.013);
    emitMerged(redPlasticGeos, 0xc93530, 0.013);
    emitMerged(bluePlasticGeos, 0x2a66a8, 0.013);
    emitMerged(orangeConeGeos, 0xe86b24, 0.012);
    emitMerged(whiteAccentGeos, 0xede7db, 0.01);
    emitMerged(greenBinGeos, 0x1b7a42, 0.013);
  }

  private buildStandingBoards(): void {
    const boards = [
      { x: -6.8, z: 6.72, ry: Math.PI + 0.15, l1: 'WARTEG', l2: 'NASI RAMES', bg: '#1e3528', acc: '#f2b329', txt: '#f6efe0' },
      { x: -0.05, z: 6.82, ry: Math.PI - 0.12, l1: 'WARNET', l2: 'GAME 24 JAM', bg: '#1b2742', acc: '#5bc0eb', txt: '#f5f4f0' },
      { x: 4.15, z: 6.78, ry: Math.PI + 0.1, l1: 'PANGKAS', l2: 'CUKUR RAPI', bg: '#381e1c', acc: '#e85a4a', txt: '#f6efe2' },
    ];
    const geo = new THREE.BoxGeometry(0.68, 0.94, 0.08);
    for (const b of boards) {
      const mat = new THREE.MeshBasicMaterial({
        map: createStandSignTexture(b.l1, b.l2, b.bg, b.acc, b.txt),
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(b.x, 0.67, b.z);
      m.rotation.y = b.ry;
      m.rotation.x = -0.1;
      attachInkOutline(m, 0.012, 0x0d0e12);
      this.group.add(m);
    }
  }

  private buildOverheadPennantsAndLights(): void {
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x14161c });
    const flagColors = [0xd9382e, 0xf2b329, 0x2a78c8, 0xf2ede2, 0x1c9452];
    const flagGeosByColor: THREE.BufferGeometry[][] = flagColors.map(() => []);
    const bulbGeo = new THREE.SphereGeometry(0.065, 6, 5);

    const spansX = [-6.5, 0.2, 6.8];
    for (let s = 0; s < spansX.length; s++) {
      const spanGroup = new THREE.Group();
      const bx = spansX[s];
      spanGroup.position.set(bx, 4.95, 2.2);

      // Gentle catenary wire spanning north ruko (z = -6.0 local) to south ruko (z = +6.0 local)
      const wireSegs: THREE.BufferGeometry[] = [];
      for (const arr of flagGeosByColor) arr.length = 0;

      const count = 16;
      for (let i = 0; i < count; i++) {
        const u0 = -1 + (i / count) * 2;
        const u1 = -1 + ((i + 1) / count) * 2;
        const z0 = u0 * 6.0;
        const z1 = u1 * 6.0;
        const y0 = -(1 - u0 * u0) * 0.55;
        const y1 = -(1 - u1 * u1) * 0.55;
        const mz = (z0 + z1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const dz = z1 - z0;
        const dy = y1 - y0;
        const len = Math.hypot(dz, dy);
        wireSegs.push(boxAt(0.025, 0.025, len, 0, my, mz, 0, -Math.atan2(dy, dz), 0));

        // Triangular street pennant flag hanging from wire
        const fg = prepGeo(new THREE.ConeGeometry(0.16, 0.34, 3));
        fg.rotateX(Math.PI);
        fg.scale(0.15, 1, 1);
        fg.translate(0, my - 0.19, mz);
        flagGeosByColor[(i + s) % flagColors.length].push(fg);

        // Warm hanging warung bulb every 3rd segment
        if (i % 3 === 1) {
          const bulb = new THREE.Mesh(bulbGeo, this.nightBulbMat);
          bulb.position.set(0, my - 0.09, mz);
          spanGroup.add(bulb);
        }
      }

      const wireMerged = mergeGeometries(wireSegs, false);
      for (const g of wireSegs) g.dispose();
      if (wireMerged) spanGroup.add(new THREE.Mesh(wireMerged, wireMat));

      for (let ci = 0; ci < flagColors.length; ci++) {
        if (flagGeosByColor[ci].length === 0) continue;
        const fm = mergeGeometries(flagGeosByColor[ci], false);
        for (const g of flagGeosByColor[ci]) g.dispose();
        if (fm) {
          const mesh = new THREE.Mesh(fm, createToonMaterial({ color: flagColors[ci] }));
          spanGroup.add(mesh);
        }
      }

      this.group.add(spanGroup);
      this.swayLines.push({ group: spanGroup, phase: s * 1.9 });
    }
  }

  private buildPassingTraffic(): void {
    // Lane 1 (+X, z = 3.18): Ojol Motor Matic + Silver Indonesian MPV (spaced 21m apart, same speed -> zero collision!)
    const ojol = createMotorMatic({
      bodyColor: 0x1b2028,
      accentColor: 0x00b82e,
      jacketColor: 0x009e1e,
      helmetColor: 0x00aa15,
      isOjol: true,
      headlightMat: this.headlightMat,
      taillightMat: this.taillightMat,
    });
    ojol.group.rotation.y = Math.PI / 2;
    ojol.group.position.set(-14, 0, 3.18);
    this.group.add(ojol.group);
    this.vehicles.push({
      group: ojol.group,
      wheels: ojol.wheels,
      dir: 1,
      laneZ: 3.18,
      speed: 4.8,
      x: -14,
      phase: 0.4,
      wheelRadius: 0.25,
      bounceAmp: 0.015,
    });

    const mpv = createIndonesianCar({
      bodyColor: 0xd8dee6,
      style: 'mpv',
      headlightMat: this.headlightMat,
      taillightMat: this.taillightMat,
    });
    mpv.group.rotation.y = Math.PI / 2;
    mpv.group.position.set(7.5, 0, 3.18);
    this.group.add(mpv.group);
    this.vehicles.push({
      group: mpv.group,
      wheels: mpv.wheels,
      dir: 1,
      laneZ: 3.18,
      speed: 4.8,
      x: 7.5,
      phase: 1.9,
      wheelRadius: 0.29,
      bounceAmp: 0.008,
    });

    // Lane 2 (-X, z = 4.78): Red Street Motor Matic + Iconic Blue Indonesian Angkot!
    const redBike = createMotorMatic({
      bodyColor: 0xc93530,
      accentColor: 0xf4efe4,
      jacketColor: 0x263b56,
      helmetColor: 0x1b1e26,
      headlightMat: this.headlightMat,
      taillightMat: this.taillightMat,
    });
    redBike.group.rotation.y = -Math.PI / 2;
    redBike.group.position.set(15, 0, 4.78);
    this.group.add(redBike.group);
    this.vehicles.push({
      group: redBike.group,
      wheels: redBike.wheels,
      dir: -1,
      laneZ: 4.78,
      speed: 5.2,
      x: 15,
      phase: 2.7,
      wheelRadius: 0.25,
      bounceAmp: 0.015,
    });

    const angkot = createIndonesianCar({
      bodyColor: 0x1d78c2,
      style: 'angkot',
      headlightMat: this.headlightMat,
      taillightMat: this.taillightMat,
    });
    angkot.group.rotation.y = -Math.PI / 2;
    angkot.group.position.set(-6.5, 0, 4.78);
    this.group.add(angkot.group);
    this.vehicles.push({
      group: angkot.group,
      wheels: angkot.wheels,
      dir: -1,
      laneZ: 4.78,
      speed: 5.2,
      x: -6.5,
      phase: 4.1,
      wheelRadius: 0.29,
      bounceAmp: 0.01,
    });
  }

  private buildCirclingBirds(): void {
    const birdMat = createToonMaterial({ color: 0x3b404c });
    const bodyGeo = new THREE.BoxGeometry(0.12, 0.08, 0.24);
    const wingGeo = new THREE.BoxGeometry(0.26, 0.02, 0.12);
    wingGeo.translate(0.13, 0, 0);

    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, birdMat);
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.scale.x = -1;
      g.add(body, wingL, wingR);
      this.group.add(g);

      this.birds.push({
        group: g,
        wingL,
        wingR,
        angle: (i / 7) * Math.PI * 2,
        radiusX: 7.5 + (i % 3) * 2.8,
        radiusZ: 4.5 + (i % 2) * 2.2,
        baseY: 6.4 + (i % 4) * 0.95,
        speed: 0.34 + (i % 3) * 0.09,
        flapPhase: i * 1.3,
      });
    }
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    if (mode === 'night') {
      this.nightBulbMat.color.setHex(0xffdf82);
      this.headlightMat.color.setHex(0xfff5c8);
      this.taillightMat.color.setHex(0xff3030);
    } else if (mode === 'dusk') {
      this.nightBulbMat.color.setHex(0xffc966);
      this.headlightMat.color.setHex(0xffe8b0);
      this.taillightMat.color.setHex(0xf22828);
    } else {
      this.nightBulbMat.color.setHex(0xd8d3c8);
      this.headlightMat.color.setHex(0xe8eff5);
      this.taillightMat.color.setHex(0xb82222);
    }
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // Gentle wind sway on overhead Indonesian street pennants & warung string lights
    for (const s of this.swayLines) {
      s.group.rotation.z = Math.sin(this.elapsed * 1.85 + s.phase) * 0.032;
    }

    // Passing motorcycles & Indonesian cars cruising smoothly with true spinning wheels!
    for (const v of this.vehicles) {
      const dist = v.speed * dt;
      v.x += v.dir * dist;
      if (v.dir === 1 && v.x > 22) v.x = -22;
      else if (v.dir === -1 && v.x < -22) v.x = 22;
      v.group.position.x = v.x;
      v.group.position.y = Math.abs(Math.sin(this.elapsed * 16 + v.phase)) * v.bounceAmp;
      const wheelSpin = dist / v.wheelRadius;
      for (const w of v.wheels) {
        w.rotation.x += wheelSpin;
      }
    }

    // Street pigeons circling overhead
    for (const b of this.birds) {
      b.angle += b.speed * dt;
      const nx = Math.cos(b.angle) * b.radiusX;
      const nz = Math.sin(b.angle) * b.radiusZ + 1.5;
      const tx = -Math.sin(b.angle) * b.radiusX;
      const tz = Math.cos(b.angle) * b.radiusZ;
      b.group.position.set(nx, b.baseY + Math.sin(this.elapsed * 1.4 + b.flapPhase) * 0.35, nz);
      b.group.rotation.y = Math.atan2(tx, tz);
      const flap = Math.sin(this.elapsed * 11.5 + b.flapPhase) * 0.65;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }
  }
}
