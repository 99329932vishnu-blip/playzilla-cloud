import * as THREE from 'three';
import type { QualityPreset } from '../shared/graphics';

export interface FacadeTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
}

interface TowerSpec {
  archetype: 0 | 1 | 2 | 3; // 0: glass, 1: concrete, 2: steel, 3: residential
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  hasPodium: boolean;
  podiumH: number;
  hasCrown: boolean;
  crownScaleW: number;
  crownScaleD: number;
  crownH: number;
  hasFins: boolean;
  hasLightStrip: boolean;
  lightSide: -1 | 1;
  lightColor: number;
  hasSpire: boolean;
  spireH: number;
  tintHex: number;
}

interface DistantSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tintHex: number;
}

const CITY_LOOP_LENGTH = 176;
const CITY_FRONT_Z = 22;
const CITY_BASE_Y = -2.1;

// Reusable scratch math objects (zero GC per frame)
const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function drawLitWindowInterior(
  ctx: CanvasRenderingContext2D,
  emCtx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorCss: string,
  brightness: number,
  rand: () => number,
) {
  // Subtle vertical interior ceiling-to-floor falloff
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, colorCss);
  grad.addColorStop(0.55, colorCss);
  grad.addColorStop(1, 'rgba(20, 26, 36, 0.55)');

  ctx.save();
  ctx.globalAlpha = Math.min(0.88, brightness * 0.92);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Subtle horizontal blind or desk silhouette on some lit rooms
  if (rand() < 0.45 && h >= 8) {
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#0d131c';
    ctx.fillRect(x, y, w, Math.max(2, Math.floor(h * 0.28)));
  }
  ctx.restore();

  const emGrad = emCtx.createLinearGradient(x, y, x, y + h);
  emGrad.addColorStop(0, colorCss);
  emGrad.addColorStop(0.7, colorCss);
  emGrad.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
  emCtx.save();
  emCtx.globalAlpha = brightness;
  emCtx.fillStyle = emGrad;
  emCtx.fillRect(x, y, w, h);
  if (rand() < 0.42 && h >= 8) {
    emCtx.globalAlpha = 0.45;
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(x, y, w, Math.max(2, Math.floor(h * 0.3)));
  }
  emCtx.restore();
}

function createFacadeSet(
  archetype: 'glass' | 'concrete' | 'steel' | 'residential',
  maxAnisotropy: number,
  seed: number,
): FacadeTextureSet {
  const width = 256;
  const height = 512;
  const rand = mulberry32(seed);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = width;
  emCanvas.height = height;
  const eCtx = emCanvas.getContext('2d')!;

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  if (archetype === 'glass') {
    // Modern dark reflective curtain-wall glass skyscraper
    aCtx.fillStyle = '#132033';
    aCtx.fillRect(0, 0, width, height);
    rCtx.fillStyle = 'rgb(42, 42, 42)'; // glossy glass base (~0.16)
    rCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = 'rgb(110, 110, 110)'; // recessed glass
    bCtx.fillRect(0, 0, width, height);

    const cols = 8;
    const rows = 24;
    const cellW = width / cols;
    const cellH = height / rows;

    for (let r = 0; r < rows; r++) {
      const y = Math.floor(r * cellH);
      const isMechFloor = r === 0 || r === 12;

      for (let c = 0; c < cols; c++) {
        const x = Math.floor(c * cellW);
        const shade = Math.floor(rand() * 14);
        const isSkyRefl = rand() < 0.24 && !isMechFloor;

        if (isMechFloor) {
          aCtx.fillStyle = '#151c27';
          aCtx.fillRect(x + 2, y + 3, cellW - 4, cellH - 6);
          rCtx.fillStyle = 'rgb(178, 178, 178)';
          rCtx.fillRect(x + 2, y + 3, cellW - 4, cellH - 6);
          bCtx.fillStyle = 'rgb(148, 148, 148)';
          for (let ly = y + 4; ly < y + cellH - 3; ly += 4) {
            bCtx.fillRect(x + 2, ly, cellW - 4, 2);
          }
          continue;
        }

        // Subtle reflective curtain-wall pane variation
        aCtx.fillStyle = isSkyRefl
          ? `rgb(${28 + shade}, ${48 + shade}, ${72 + shade})`
          : `rgb(${15 + shade}, ${26 + shade}, ${42 + shade})`;
        aCtx.fillRect(x + 2, y + 3, cellW - 4, cellH - 5);

        const roughVal = isSkyRefl ? 36 + Math.floor(rand() * 18) : 48 + Math.floor(rand() * 24);
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(x + 2, y + 3, cellW - 4, cellH - 5);

        // Occasional cluster of illuminated office floors
        const floorActive = Math.sin(r * 1.7 + seed) > 0.22;
        const litChance = floorActive ? 0.34 : 0.14;
        if (rand() < litChance) {
          const palettePick = rand();
          const colorCss =
            palettePick < 0.48
              ? '#f0dec2' // warm white
              : palettePick < 0.84
                ? '#9ed1f2' // soft cool blue
                : '#edd292'; // neutral amber-yellow
          const brightness = 0.42 + rand() * 0.46;
          drawLitWindowInterior(
            aCtx,
            eCtx,
            x + 3,
            y + 4,
            cellW - 6,
            cellH - 8,
            colorCss,
            brightness,
            rand,
          );
        }
      }

      // Horizontal floor spandrel slab
      aCtx.fillStyle = '#1b2638';
      aCtx.fillRect(0, y, width, 4);
      rCtx.fillStyle = 'rgb(138, 138, 138)';
      rCtx.fillRect(0, y, width, 4);
      bCtx.fillStyle = 'rgb(185, 185, 185)';
      bCtx.fillRect(0, y, width, 4);
    }

    // Vertical aluminum curtain-wall mullions
    for (let c = 0; c <= cols; c++) {
      const x = Math.min(width - 2, Math.floor(c * cellW));
      const heavy = c % 2 === 0;
      aCtx.fillStyle = heavy ? '#2b394e' : '#202c3d';
      aCtx.fillRect(x - (heavy ? 1 : 0), 0, heavy ? 3 : 2, height);
      rCtx.fillStyle = heavy ? 'rgb(108,108,108)' : 'rgb(132,132,132)';
      rCtx.fillRect(x - (heavy ? 1 : 0), 0, heavy ? 3 : 2, height);
      bCtx.fillStyle = heavy ? 'rgb(215,215,215)' : 'rgb(176,176,176)';
      bCtx.fillRect(x - (heavy ? 1 : 0), 0, heavy ? 3 : 2, height);
    }
  } else if (archetype === 'concrete') {
    // Dark charcoal precast concrete commercial tower
    aCtx.fillStyle = '#262b34';
    aCtx.fillRect(0, 0, width, height);
    rCtx.fillStyle = 'rgb(214, 214, 214)'; // matte concrete (~0.84)
    rCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = 'rgb(185, 185, 185)';
    bCtx.fillRect(0, 0, width, height);

    // Procedural concrete aggregate grain & weathering variation
    for (let i = 0; i < 2400; i++) {
      const gx = Math.floor(rand() * width);
      const gy = Math.floor(rand() * height);
      const delta = Math.floor(rand() * 24) - 12;
      const base = 42 + delta;
      aCtx.fillStyle = `rgb(${base}, ${base + 3}, ${base + 8})`;
      aCtx.fillRect(gx, gy, 2 + Math.floor(rand() * 2), 2);
      const rVal = 195 + Math.floor(rand() * 44);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx, gy, 3, 2);
      const bVal = 165 + Math.floor(rand() * 40);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx, gy, 2, 2);
    }

    const cols = 6;
    const rows = 18;
    const cellW = width / cols;
    const cellH = height / rows;

    for (let r = 0; r < rows; r++) {
      const y = Math.floor(r * cellH);
      // Precast concrete slab seam
      aCtx.fillStyle = '#181c23';
      aCtx.fillRect(0, y, width, 2);
      bCtx.fillStyle = 'rgb(112,112,112)';
      bCtx.fillRect(0, y, width, 2);

      // Subtle concrete edge lip under windows
      aCtx.fillStyle = '#333a47';
      aCtx.fillRect(0, y + cellH - 4, width, 2);
      bCtx.fillStyle = 'rgb(225,225,225)';
      bCtx.fillRect(0, y + cellH - 4, width, 2);

      for (let c = 0; c < cols; c++) {
        const x = Math.floor(c * cellW);
        // Subtle panel shade difference
        const pVar = Math.floor(rand() * 8) - 4;
        if (pVar !== 0) {
          aCtx.fillStyle = pVar > 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
          aCtx.fillRect(x + 1, y + 2, cellW - 2, cellH - 4);
        }

        // Recessed commercial window bay
        const wx = x + 7;
        const wy = y + 7;
        const ww = cellW - 14;
        const wh = cellH - 13;

        aCtx.fillStyle = '#101824';
        aCtx.fillRect(wx, wy, ww, wh);
        rCtx.fillStyle = 'rgb(64,64,64)';
        rCtx.fillRect(wx, wy, ww, wh);
        bCtx.fillStyle = 'rgb(76,76,76)';
        bCtx.fillRect(wx, wy, ww, wh);

        // Window frame sill + center mullion
        aCtx.fillStyle = '#2f3745';
        aCtx.fillRect(wx + Math.floor(ww / 2) - 1, wy, 2, wh);
        bCtx.fillStyle = 'rgb(155,155,155)';
        bCtx.fillRect(wx + Math.floor(ww / 2) - 1, wy, 2, wh);

        if (rand() < 0.2) {
          const palettePick = rand();
          const colorCss =
            palettePick < 0.58 ? '#f0dec0' : palettePick < 0.86 ? '#edd392' : '#a8d1ef';
          const brightness = 0.38 + rand() * 0.42;
          drawLitWindowInterior(aCtx, eCtx, wx + 2, wy + 2, ww - 4, wh - 4, colorCss, brightness, rand);
        }
      }
    }

    // Vertical concrete seam grooves
    for (let c = 0; c <= cols; c++) {
      const x = Math.min(width - 2, Math.floor(c * cellW));
      aCtx.fillStyle = '#1a1f28';
      aCtx.fillRect(x, 0, 2, height);
      bCtx.fillStyle = 'rgb(115,115,115)';
      bCtx.fillRect(x, 0, 2, height);
    }
  } else if (archetype === 'steel') {
    // Dark brushed steel & glass corporate office tower
    aCtx.fillStyle = '#1c2430';
    aCtx.fillRect(0, 0, width, height);
    rCtx.fillStyle = 'rgb(96, 96, 96)'; // brushed steel base (~0.38)
    rCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = 'rgb(180, 180, 180)';
    bCtx.fillRect(0, 0, width, height);

    // Subtle vertical brushed metal streaks
    for (let x = 0; x < width; x += 2) {
      const alpha = 0.02 + rand() * 0.04;
      aCtx.fillStyle = rand() > 0.5 ? `rgba(180,200,225,${alpha})` : `rgba(8,12,20,${alpha})`;
      aCtx.fillRect(x, 0, 1, height);
      const rv = 78 + Math.floor(rand() * 48);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, 0, 1, height);
    }

    const cols = 8;
    const rows = 22;
    const cellW = width / cols;
    const cellH = height / rows;

    for (let r = 0; r < rows; r++) {
      const y = Math.floor(r * cellH);
      const isLouverBand = r % 8 === 0;

      if (isLouverBand) {
        aCtx.fillStyle = '#161c24';
        aCtx.fillRect(0, y + 3, width, cellH - 6);
        for (let ly = y + 4; ly < y + cellH - 4; ly += 4) {
          aCtx.fillStyle = '#2b3647';
          aCtx.fillRect(0, ly, width, 1);
          bCtx.fillStyle = 'rgb(120,120,120)';
          bCtx.fillRect(0, ly + 1, width, 2);
        }
        rCtx.fillStyle = 'rgb(148,148,148)';
        rCtx.fillRect(0, y + 3, width, cellH - 6);
        continue;
      }

      // Horizontal continuous glass ribbon band framed by steel spandrel
      const wy = y + 5;
      const wh = cellH - 9;
      for (let c = 0; c < cols; c++) {
        const x = Math.floor(c * cellW);
        const wx = x + 3;
        const ww = cellW - 6;

        const reflectShift = Math.floor(rand() * 14);
        aCtx.fillStyle = `rgb(${16 + reflectShift}, ${26 + reflectShift}, ${40 + reflectShift})`;
        aCtx.fillRect(wx, wy, ww, wh);
        rCtx.fillStyle = 'rgb(44,44,44)';
        rCtx.fillRect(wx, wy, ww, wh);
        bCtx.fillStyle = 'rgb(84,84,84)';
        bCtx.fillRect(wx, wy, ww, wh);

        if (rand() < 0.24) {
          const pick = rand();
          const colorCss = pick < 0.45 ? '#a2d2f2' : pick < 0.82 ? '#ede0c7' : '#eed298';
          const brightness = 0.4 + rand() * 0.44;
          drawLitWindowInterior(aCtx, eCtx, wx + 1, wy + 1, ww - 2, wh - 2, colorCss, brightness, rand);
        }
      }
    }

    // Heavy projecting steel structural piers
    for (let c = 0; c <= cols; c++) {
      const x = Math.min(width - 4, Math.floor(c * cellW));
      const major = c % 2 === 0;
      const pw = major ? 5 : 3;
      aCtx.fillStyle = major ? '#303b4d' : '#232c3b';
      aCtx.fillRect(x - Math.floor(pw / 2), 0, pw, height);
      rCtx.fillStyle = major ? 'rgb(88,88,88)' : 'rgb(112,112,112)';
      rCtx.fillRect(x - Math.floor(pw / 2), 0, pw, height);
      bCtx.fillStyle = major ? 'rgb(240,240,240)' : 'rgb(205,205,205)';
      bCtx.fillRect(x - Math.floor(pw / 2), 0, pw, height);
    }
  } else {
    // Tall residential tower with stacked balconies & warm apartment lighting
    aCtx.fillStyle = '#252931';
    aCtx.fillRect(0, 0, width, height);
    rCtx.fillStyle = 'rgb(204, 204, 204)';
    rCtx.fillRect(0, 0, width, height);
    bCtx.fillStyle = 'rgb(168, 168, 168)';
    bCtx.fillRect(0, 0, width, height);

    // Subtle facade plaster variation
    for (let i = 0; i < 1600; i++) {
      const gx = Math.floor(rand() * width);
      const gy = Math.floor(rand() * height);
      const shade = 34 + Math.floor(rand() * 18);
      aCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      aCtx.fillRect(gx, gy, 3, 2);
    }

    const cols = 4;
    const rows = 20;
    const cellW = width / cols;
    const cellH = height / rows;

    for (let r = 0; r < rows; r++) {
      const y = Math.floor(r * cellH);

      // Projecting balcony concrete slab edge
      aCtx.fillStyle = '#3a404c';
      aCtx.fillRect(0, y + cellH - 5, width, 4);
      bCtx.fillStyle = 'rgb(242,242,242)';
      bCtx.fillRect(0, y + cellH - 5, width, 4);
      rCtx.fillStyle = 'rgb(192,192,192)';
      rCtx.fillRect(0, y + cellH - 5, width, 4);

      for (let c = 0; c < cols; c++) {
        const x = Math.floor(c * cellW);

        // Recessed balcony opening cavity
        const bx = x + 6;
        const by = y + 4;
        const bw = cellW - 12;
        const bh = cellH - 9;

        aCtx.fillStyle = '#0e131b';
        aCtx.fillRect(bx, by, bw, bh);
        bCtx.fillStyle = 'rgb(52,52,52)';
        bCtx.fillRect(bx, by, bw, bh);

        // Sliding apartment glass doors inside balcony
        const wx = bx + 5;
        const ww = bw - 10;
        aCtx.fillStyle = '#141e2c';
        aCtx.fillRect(wx, by + 2, ww, bh - 2);
        rCtx.fillStyle = 'rgb(54,54,54)';
        rCtx.fillRect(wx, by + 2, ww, bh - 2);

        if (rand() < 0.22) {
          const pick = rand();
          const colorCss = pick < 0.65 ? '#f2dab6' : pick < 0.9 ? '#eccb85' : '#b4d6ef';
          const brightness = 0.36 + rand() * 0.44;
          drawLitWindowInterior(aCtx, eCtx, wx + 2, by + 3, ww - 4, bh - 5, colorCss, brightness, rand);
        }

        // Translucent dark balcony glass railing band across lower half
        aCtx.fillStyle = 'rgba(28, 38, 52, 0.72)';
        aCtx.fillRect(bx, y + cellH - 11, bw, 6);
        aCtx.fillStyle = '#485467';
        aCtx.fillRect(bx, y + cellH - 12, bw, 1);
        bCtx.fillStyle = 'rgb(200,200,200)';
        bCtx.fillRect(bx, y + cellH - 12, bw, 1);
      }

      // Vertical apartment divider fins
      for (let c = 0; c <= cols; c++) {
        const x = Math.min(width - 4, Math.floor(c * cellW));
        aCtx.fillStyle = '#2d333f';
        aCtx.fillRect(x - 2, y, 4, cellH);
        bCtx.fillStyle = 'rgb(218,218,218)';
        bCtx.fillRect(x - 2, y, 4, cellH);
      }
    }
  }

  const map = finalizeTexture(albedoCanvas, true, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughCanvas, false, maxAnisotropy);
  const bumpMap = finalizeTexture(bumpCanvas, false, maxAnisotropy);
  const emissiveMap = finalizeTexture(emCanvas, true, maxAnisotropy);

  return {
    map,
    roughnessMap,
    bumpMap,
    emissiveMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
      emissiveMap.dispose();
    },
  };
}

function createTrimConcreteTexture(maxAnisotropy: number) {
  const size = 256;
  const rand = mulberry32(8421);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  aCtx.fillStyle = '#242933';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(215,215,215)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(160,160,160)';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const s = 30 + Math.floor(rand() * 24);
    aCtx.fillStyle = `rgb(${s},${s + 3},${s + 7})`;
    aCtx.fillRect(x, y, 2, 2);
    const rv = 188 + Math.floor(rand() * 52);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 3, 2);
    const bv = 132 + Math.floor(rand() * 64);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  for (let p = 0; p < size; p += 64) {
    aCtx.fillStyle = 'rgba(10,12,18,0.45)';
    aCtx.fillRect(0, p, size, 2);
    aCtx.fillRect(p, 0, 2, size);
    bCtx.fillStyle = 'rgb(100,100,100)';
    bCtx.fillRect(0, p, size, 2);
    bCtx.fillRect(p, 0, 2, size);
  }

  const map = finalizeTexture(aCanvas, true, maxAnisotropy, 2, 1);
  const roughnessMap = finalizeTexture(rCanvas, false, maxAnisotropy, 2, 1);
  const bumpMap = finalizeTexture(bCanvas, false, maxAnisotropy, 2, 1);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

function createSkylineSilhouetteTexture(maxAnisotropy: number) {
  const width = 128;
  const height = 256;
  const rand = mulberry32(3197);

  const eCanvas = document.createElement('canvas');
  eCanvas.width = width;
  eCanvas.height = height;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  for (let r = 2; r < 30; r++) {
    for (let c = 0; c < 12; c++) {
      if (rand() < 0.14) {
        const pick = rand();
        eCtx.fillStyle = pick < 0.55 ? '#dce8f5' : pick < 0.85 ? '#f0dec2' : '#9ed1f2';
        eCtx.globalAlpha = 0.28 + rand() * 0.35;
        eCtx.fillRect(c * 10 + 3, r * 8 + 2, 5, 4);
      }
    }
  }
  eCtx.globalAlpha = 1;
  return finalizeTexture(eCanvas, true, maxAnisotropy, 1, 1);
}

export interface CityEnvironment {
  group: THREE.Group;
  update: (dt: number, worldSpeed: number) => void;
  applyQuality: (preset: QualityPreset, maxAnisotropy: number) => void;
  dispose: () => void;
}

export function createCityEnvironment(
  trackWidth: number,
  maxAnisotropy: number,
  initialPreset: QualityPreset,
): CityEnvironment {
  const group = new THREE.Group();
  const rand = mulberry32(4099);

  // 1. Procedural PBR texture sets for 4 building archetypes + concrete trim + distant silhouettes
  const glassTex = createFacadeSet('glass', maxAnisotropy, 101);
  const concreteTex = createFacadeSet('concrete', maxAnisotropy, 202);
  const steelTex = createFacadeSet('steel', maxAnisotropy, 303);
  const resTex = createFacadeSet('residential', maxAnisotropy, 404);
  const trimConcrete = createTrimConcreteTexture(maxAnisotropy);
  const skylineEmTex = createSkylineSilhouetteTexture(maxAnisotropy);

  const facadeSets = [glassTex, concreteTex, steelTex, resTex];

  // 2. Shared PBR Materials
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8cce0,
    map: glassTex.map,
    roughnessMap: glassTex.roughnessMap,
    bumpMap: glassTex.bumpMap,
    bumpScale: 0.08,
    emissive: 0xffffff,
    emissiveMap: glassTex.emissiveMap,
    emissiveIntensity: 0.72,
    metalness: 0.56,
    roughness: 0.68, // multiplied by roughnessMap (~0.18 glass / 0.55 mullions)
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    envMapIntensity: initialPreset.envMapIntensity * 0.56,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8d2,
    map: concreteTex.map,
    roughnessMap: concreteTex.roughnessMap,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.14,
    emissive: 0xffffff,
    emissiveMap: concreteTex.emissiveMap,
    emissiveIntensity: 0.62,
    metalness: 0.08,
    roughness: 0.94,
    envMapIntensity: initialPreset.envMapIntensity * 0.42,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb6c4d6,
    map: steelTex.map,
    roughnessMap: steelTex.roughnessMap,
    bumpMap: steelTex.bumpMap,
    bumpScale: 0.12,
    emissive: 0xffffff,
    emissiveMap: steelTex.emissiveMap,
    emissiveIntensity: 0.68,
    metalness: 0.68,
    roughness: 0.76,
    envMapIntensity: initialPreset.envMapIntensity * 0.58,
  });

  const residentialMat = new THREE.MeshStandardMaterial({
    color: 0xc9cbd1,
    map: resTex.map,
    roughnessMap: resTex.roughnessMap,
    bumpMap: resTex.bumpMap,
    bumpScale: 0.16,
    emissive: 0xffffff,
    emissiveMap: resTex.emissiveMap,
    emissiveIntensity: 0.64,
    metalness: 0.12,
    roughness: 0.92,
    envMapIntensity: initialPreset.envMapIntensity * 0.45,
  });

  const trimConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3b2,
    map: trimConcrete.map,
    roughnessMap: trimConcrete.roughnessMap,
    bumpMap: trimConcrete.bumpMap,
    bumpScale: 0.12,
    metalness: 0.14,
    roughness: 0.88,
    envMapIntensity: initialPreset.envMapIntensity * 0.4,
  });

  const darkSteelBeamMat = new THREE.MeshStandardMaterial({
    color: 0x3b485b,
    metalness: 0.85,
    roughness: 0.34,
    envMapIntensity: initialPreset.envMapIntensity * 0.75,
  });

  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x7d8696,
    map: concreteTex.map,
    roughnessMap: concreteTex.roughnessMap,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.14,
    emissive: 0xffe6bd,
    emissiveMap: concreteTex.emissiveMap,
    emissiveIntensity: 0.24,
    metalness: 0.12,
    roughness: 0.92,
    envMapIntensity: initialPreset.envMapIntensity * 0.36,
  });

  const facadeLightCyanMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.38,
    roughness: 0.28,
    metalness: 0.12,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xdc2626,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.1,
  });

  const skylineMat = new THREE.MeshStandardMaterial({
    color: 0x101826,
    emissive: 0xc8dcf0,
    emissiveMap: skylineEmTex,
    emissiveIntensity: 0.28,
    roughness: 0.88,
    metalness: 0.18,
    envMapIntensity: initialPreset.envMapIntensity * 0.25,
  });

  const archetypeMats = [glassMat, concreteMat, steelMat, residentialMat];

  // 3. Shared unit geometries (reused across all InstancedMesh layers)
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const spireGeo = new THREE.CylinderGeometry(0.06, 0.14, 1, 6);
  const beaconGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);

  // 4. Generate varied, non-repeating city block layout flanking both sides of the highway
  const perArchetype = 14;
  const totalTowers = perArchetype * 4;
  const towerSpecs: TowerSpec[] = [];

  for (let i = 0; i < totalTowers; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rowIdx = Math.floor(i / 2);
    const laneProgress = rowIdx / (totalTowers / 2);

    // Alternate front corridor and deeper second row for canyon depth
    const isSecondRow = rowIdx % 3 === 1;
    const baseOffset = isSecondRow ? 27 + rand() * 14 : 13.4 + rand() * 8.0;
    const x = side * (trackWidth / 2 + baseOffset);
    const z = CITY_FRONT_Z - laneProgress * CITY_LOOP_LENGTH + (rand() - 0.5) * 4.5;

    const archetype = ((i + Math.floor(rand() * 2)) % 4) as 0 | 1 | 2 | 3;

    // Distinct silhouette proportions per archetype
    let w = 6;
    let d = 6;
    let h = 24;
    if (archetype === 0) {
      // Glass skyscraper: tall and sleek
      w = 5.2 + rand() * 3.8;
      d = 5.2 + rand() * 3.8;
      h = (isSecondRow ? 34 : 24) + rand() * 24;
    } else if (archetype === 1) {
      // Concrete commercial tower: broader & stout/mid-tall
      w = 6.8 + rand() * 4.6;
      d = 6.2 + rand() * 4.2;
      h = (isSecondRow ? 26 : 18) + rand() * 18;
    } else if (archetype === 2) {
      // Dark steel office tower: crisp tall rectangular shaft
      w = 5.6 + rand() * 4.0;
      d = 5.6 + rand() * 3.6;
      h = (isSecondRow ? 32 : 22) + rand() * 22;
    } else {
      // Tall residential tower: balanced proportions
      w = 5.8 + rand() * 3.2;
      d = 5.4 + rand() * 3.2;
      h = (isSecondRow ? 28 : 20) + rand() * 20;
    }

    const tintPalette =
      archetype === 0
        ? [0xb5cee8, 0x9ec0de, 0xc9d9ea]
        : archetype === 1
          ? [0xbec5d1, 0x9fa7b5, 0xc7c2ba]
          : archetype === 2
            ? [0xaebccf, 0x93a4ba, 0xbec8d6]
            : [0xc9c6c2, 0xb3b7c2, 0xd1c7bc];

    towerSpecs.push({
      archetype,
      x,
      z,
      w,
      h,
      d,
      hasPodium: !isSecondRow && rand() < 0.72,
      podiumH: 3.4 + rand() * 2.8,
      hasCrown: rand() < 0.78,
      crownScaleW: 0.45 + rand() * 0.34,
      crownScaleD: 0.45 + rand() * 0.34,
      crownH: 2.0 + rand() * 4.5,
      hasFins: (archetype === 0 || archetype === 2) && rand() < 0.65,
      hasLightStrip: (archetype === 0 || archetype === 2) && !isSecondRow && rand() < 0.48,
      lightSide: side < 0 ? 1 : -1,
      lightColor: rand() < 0.68 ? 0x38bdf8 : 0x22d3ee,
      hasSpire: h > 30 && rand() < 0.48,
      spireH: 4.5 + rand() * 7.0,
      tintHex: tintPalette[Math.floor(rand() * tintPalette.length)],
    });
  }

  // Group indices by archetype and optional detail
  const archIndices: number[][] = [[], [], [], []];
  const podiumIndices: number[] = [];
  const crownIndices: number[] = [];
  const ledgeIndices: number[] = [];
  const finIndices: number[] = [];
  const lightStripIndices: number[] = [];
  const spireIndices: number[] = [];

  towerSpecs.forEach((spec, idx) => {
    archIndices[spec.archetype].push(idx);
    if (spec.hasPodium) podiumIndices.push(idx);
    if (spec.hasCrown) crownIndices.push(idx);
    ledgeIndices.push(idx);
    if (spec.hasFins) finIndices.push(idx);
    if (spec.hasLightStrip) lightStripIndices.push(idx);
    if (spec.hasSpire) spireIndices.push(idx);
  });

  // Create InstancedMesh per archetype
  const archetypeMeshes = archIndices.map((indices, archIdx) => {
    const mesh = new THREE.InstancedMesh(boxGeo, archetypeMats[archIdx], Math.max(1, indices.length));
    mesh.frustumCulled = false;
    indices.forEach((specIdx, localIdx) => {
      _tint.setHex(towerSpecs[specIdx].tintHex);
      mesh.setColorAt(localIdx, _tint);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return mesh;
  });

  // Architectural detail InstancedMeshes
  const podiumMesh = new THREE.InstancedMesh(boxGeo, podiumMat, Math.max(1, podiumIndices.length));
  podiumMesh.frustumCulled = false;
  group.add(podiumMesh);

  const crownMesh = new THREE.InstancedMesh(boxGeo, trimConcreteMat, Math.max(1, crownIndices.length));
  crownMesh.frustumCulled = false;
  group.add(crownMesh);

  const ledgeMesh = new THREE.InstancedMesh(boxGeo, darkSteelBeamMat, Math.max(1, ledgeIndices.length));
  ledgeMesh.frustumCulled = false;
  group.add(ledgeMesh);

  // 2 vertical corner pilasters per fin-enabled tower facing the road
  const finMesh = new THREE.InstancedMesh(boxGeo, darkSteelBeamMat, Math.max(1, finIndices.length * 2));
  finMesh.frustumCulled = false;
  group.add(finMesh);

  const lightStripMesh = new THREE.InstancedMesh(
    boxGeo,
    facadeLightCyanMat,
    Math.max(1, lightStripIndices.length),
  );
  lightStripMesh.frustumCulled = false;
  lightStripIndices.forEach((specIdx, localIdx) => {
    _tint.setHex(towerSpecs[specIdx].lightColor);
    lightStripMesh.setColorAt(localIdx, _tint);
  });
  if (lightStripMesh.instanceColor) lightStripMesh.instanceColor.needsUpdate = true;
  group.add(lightStripMesh);

  const spireMesh = new THREE.InstancedMesh(spireGeo, darkSteelBeamMat, Math.max(1, spireIndices.length));
  spireMesh.frustumCulled = false;
  group.add(spireMesh);

  const beaconMesh = new THREE.InstancedMesh(beaconGeo, beaconMat, Math.max(1, spireIndices.length));
  beaconMesh.frustumCulled = false;
  group.add(beaconMesh);

  // 5. Distant outer skyline silhouette band (simplified low-cost geometry for depth)
  const distantSpecs: DistantSpec[] = [];
  for (let i = 0; i < 40; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (trackWidth / 2 + 44 + rand() * 52);
    const z = CITY_FRONT_Z - (i / 40) * CITY_LOOP_LENGTH + (rand() - 0.5) * 6;
    const w = 9 + rand() * 11;
    const d = 9 + rand() * 11;
    const h = 28 + rand() * 46;
    distantSpecs.push({ x, z, w, h, d, tintHex: i % 2 === 0 ? 0x0d1626 : 0x132036 });
  }
  const distantMesh = new THREE.InstancedMesh(boxGeo, skylineMat, distantSpecs.length);
  distantMesh.frustumCulled = false;
  distantSpecs.forEach((s, i) => {
    _dummy.position.set(s.x, CITY_BASE_Y + s.h / 2, s.z);
    _dummy.scale.set(s.w, s.h, s.d);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    distantMesh.setMatrixAt(i, _dummy.matrix);
    _tint.setHex(s.tintHex);
    distantMesh.setColorAt(i, _tint);
  });
  distantMesh.instanceMatrix.needsUpdate = true;
  if (distantMesh.instanceColor) distantMesh.instanceColor.needsUpdate = true;
  group.add(distantMesh);

  // 6. Far-horizon skyline cluster framing the vanishing point beyond the skyway
  const horizonCount = 24;
  const horizonMesh = new THREE.InstancedMesh(boxGeo, skylineMat, horizonCount);
  for (let i = 0; i < horizonCount; i++) {
    const t = i / (horizonCount - 1);
    const x = (t - 0.5) * 190 + (rand() - 0.5) * 6;
    const z = -142 - rand() * 32;
    const w = 6.5 + rand() * 8.5;
    const d = 7 + rand() * 8;
    const centerBoost = 1 - Math.abs(t - 0.5) * 0.7;
    const h = (26 + rand() * 38) * (0.65 + centerBoost * 0.55);
    _dummy.position.set(x, CITY_BASE_Y + h / 2, z);
    _dummy.scale.set(w, h, d);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    horizonMesh.setMatrixAt(i, _dummy.matrix);
    _tint.setHex(i % 3 === 0 ? 0x0e182a : 0x15243b);
    horizonMesh.setColorAt(i, _tint);
  }
  horizonMesh.instanceMatrix.needsUpdate = true;
  if (horizonMesh.instanceColor) horizonMesh.instanceColor.needsUpdate = true;
  horizonMesh.computeBoundingSphere();
  group.add(horizonMesh);

  function syncMatrices() {
    // Main tower archetypes
    for (let archIdx = 0; archIdx < 4; archIdx++) {
      const indices = archIndices[archIdx];
      const mesh = archetypeMeshes[archIdx];
      for (let i = 0; i < indices.length; i++) {
        const s = towerSpecs[indices[i]];
        _dummy.position.set(s.x, CITY_BASE_Y + s.h / 2, s.z);
        _dummy.scale.set(s.w, s.h, s.d);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Grounding podium bases
    for (let i = 0; i < podiumIndices.length; i++) {
      const s = towerSpecs[podiumIndices[i]];
      _dummy.position.set(s.x, CITY_BASE_Y + s.podiumH / 2, s.z);
      _dummy.scale.set(s.w * 1.18, s.podiumH, s.d * 1.16);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      podiumMesh.setMatrixAt(i, _dummy.matrix);
    }
    podiumMesh.instanceMatrix.needsUpdate = true;

    // Rooftop crowns & mechanical penthouses
    for (let i = 0; i < crownIndices.length; i++) {
      const s = towerSpecs[crownIndices[i]];
      _dummy.position.set(s.x, CITY_BASE_Y + s.h + s.crownH / 2, s.z);
      _dummy.scale.set(s.w * s.crownScaleW, s.crownH, s.d * s.crownScaleD);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      crownMesh.setMatrixAt(i, _dummy.matrix);
    }
    crownMesh.instanceMatrix.needsUpdate = true;

    // Parapet roof edge trims
    for (let i = 0; i < ledgeIndices.length; i++) {
      const s = towerSpecs[ledgeIndices[i]];
      _dummy.position.set(s.x, CITY_BASE_Y + s.h + 0.16, s.z);
      _dummy.scale.set(s.w + 0.44, 0.42, s.d + 0.44);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      ledgeMesh.setMatrixAt(i, _dummy.matrix);
    }
    ledgeMesh.instanceMatrix.needsUpdate = true;

    // Vertical steel corner structural pilasters facing the road
    for (let i = 0; i < finIndices.length; i++) {
      const s = towerSpecs[finIndices[i]];
      const edgeX = s.x + s.lightSide * (s.w * 0.5 + 0.08);
      for (let f = 0; f < 2; f++) {
        const edgeZ = s.z + (f === 0 ? -1 : 1) * (s.d * 0.46);
        _dummy.position.set(edgeX, CITY_BASE_Y + s.h * 0.5, edgeZ);
        _dummy.scale.set(0.32, s.h + 0.35, 0.36);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        finMesh.setMatrixAt(i * 2 + f, _dummy.matrix);
      }
    }
    finMesh.instanceMatrix.needsUpdate = true;

    // Restrained vertical architectural accent light strips flush along building corner
    for (let i = 0; i < lightStripIndices.length; i++) {
      const s = towerSpecs[lightStripIndices[i]];
      const edgeX = s.x + s.lightSide * (s.w * 0.5 + 0.04);
      const edgeZ = s.z + s.d * 0.46;
      _dummy.position.set(edgeX, CITY_BASE_Y + s.h * 0.48, edgeZ);
      _dummy.scale.set(0.06, s.h * 0.96, 0.09);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      lightStripMesh.setMatrixAt(i, _dummy.matrix);
    }
    lightStripMesh.instanceMatrix.needsUpdate = true;

    // Rooftop antenna spires & muted aviation beacons
    for (let i = 0; i < spireIndices.length; i++) {
      const s = towerSpecs[spireIndices[i]];
      const roofY = CITY_BASE_Y + s.h + (s.hasCrown ? s.crownH : 0);
      _dummy.position.set(s.x, roofY + s.spireH / 2, s.z);
      _dummy.scale.set(1, s.spireH, 1);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      spireMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(s.x, roofY + s.spireH + 0.12, s.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      beaconMesh.setMatrixAt(i, _dummy.matrix);
    }
    spireMesh.instanceMatrix.needsUpdate = true;
    beaconMesh.instanceMatrix.needsUpdate = true;

    // Distant flanking silhouettes scroll slower for true atmospheric parallax
    for (let i = 0; i < distantSpecs.length; i++) {
      const s = distantSpecs[i];
      _dummy.position.set(s.x, CITY_BASE_Y + s.h / 2, s.z);
      _dummy.scale.set(s.w, s.h, s.d);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      distantMesh.setMatrixAt(i, _dummy.matrix);
    }
    distantMesh.instanceMatrix.needsUpdate = true;
  }

  syncMatrices();

  function update(dt: number, worldSpeed: number) {
    if (worldSpeed <= 0) return;

    const nearDelta = worldSpeed * dt * 0.56;
    for (let i = 0; i < towerSpecs.length; i++) {
      towerSpecs[i].z += nearDelta;
      if (towerSpecs[i].z > CITY_FRONT_Z + 12) {
        towerSpecs[i].z -= CITY_LOOP_LENGTH;
      }
    }

    const farDelta = worldSpeed * dt * 0.24;
    for (let i = 0; i < distantSpecs.length; i++) {
      distantSpecs[i].z += farDelta;
      if (distantSpecs[i].z > CITY_FRONT_Z + 18) {
        distantSpecs[i].z -= CITY_LOOP_LENGTH;
      }
    }

    syncMatrices();
  }

  function applyQuality(preset: QualityPreset, maxAniso: number) {
    const anisoCap = Math.min(maxAniso, preset.anisotropyCap);
    for (const set of facadeSets) {
      set.map.anisotropy = anisoCap;
      set.roughnessMap.anisotropy = anisoCap;
      set.bumpMap.anisotropy = anisoCap;
      set.emissiveMap.anisotropy = anisoCap;
    }
    trimConcrete.map.anisotropy = anisoCap;
    skylineEmTex.anisotropy = anisoCap;

    glassMat.envMapIntensity = preset.envMapIntensity * 0.56;
    steelMat.envMapIntensity = preset.envMapIntensity * 0.58;
    concreteMat.envMapIntensity = preset.envMapIntensity * 0.42;
    podiumMat.envMapIntensity = preset.envMapIntensity * 0.36;
    residentialMat.envMapIntensity = preset.envMapIntensity * 0.45;
    trimConcreteMat.envMapIntensity = preset.envMapIntensity * 0.4;
    darkSteelBeamMat.envMapIntensity = preset.envMapIntensity * 0.65;
    skylineMat.envMapIntensity = preset.envMapIntensity * 0.25;

    // Performance tiering: keep detailed towers across all modes, toggle secondary accents
    const isLow = preset.id === 'low';
    const isHigh = preset.id === 'high';
    finMesh.visible = !isLow;
    spireMesh.visible = !isLow;
    beaconMesh.visible = !isLow;
    lightStripMesh.visible = isHigh || preset.id === 'medium';
    facadeLightCyanMat.emissiveIntensity = isHigh ? 0.44 : 0.34;
  }

  applyQuality(initialPreset, maxAnisotropy);

  function dispose() {
    for (const set of facadeSets) set.dispose();
    trimConcrete.dispose();
    skylineEmTex.dispose();

    boxGeo.dispose();
    spireGeo.dispose();
    beaconGeo.dispose();

    glassMat.dispose();
    concreteMat.dispose();
    podiumMat.dispose();
    steelMat.dispose();
    residentialMat.dispose();
    trimConcreteMat.dispose();
    darkSteelBeamMat.dispose();
    facadeLightCyanMat.dispose();
    beaconMat.dispose();
    skylineMat.dispose();
  }

  return {
    group,
    update,
    applyQuality,
    dispose,
  };
}
