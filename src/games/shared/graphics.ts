import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface QualityPreset {
  id: GraphicsQuality;
  label: string;
  pixelRatioCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  postProcessing: boolean;
  useColorGrading: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  ambientDustCount: number;
  surfaceParticleCount: number;
  envMapIntensity: number;
  anisotropyCap: number;
  fovKickScale: number;
  shakeScale: number;
  volumetricShafts: boolean;
  allowMotionBlur: boolean;
  vignetteDarkness: number;
}

export const QUALITY_PRESETS: Record<GraphicsQuality, QualityPreset> = {
  low: {
    id: 'low',
    label: 'LOW',
    pixelRatioCap: 1,
    shadowsEnabled: false,
    shadowMapSize: 0,
    postProcessing: false,
    useColorGrading: false,
    bloomStrength: 0,
    bloomRadius: 0,
    bloomThreshold: 1,
    ambientDustCount: 40,
    surfaceParticleCount: 48,
    envMapIntensity: 0.38,
    anisotropyCap: 1,
    fovKickScale: 0.55,
    shakeScale: 0.5,
    volumetricShafts: false,
    allowMotionBlur: false,
    vignetteDarkness: 0,
  },
  medium: {
    id: 'medium',
    label: 'MEDIUM',
    pixelRatioCap: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    postProcessing: true,
    useColorGrading: false,
    bloomStrength: 0.09,
    bloomRadius: 0.22,
    bloomThreshold: 0.92,
    ambientDustCount: 110,
    surfaceParticleCount: 120,
    envMapIntensity: 0.6,
    anisotropyCap: 4,
    fovKickScale: 0.85,
    shakeScale: 0.8,
    volumetricShafts: true,
    allowMotionBlur: false,
    vignetteDarkness: 0.24,
  },
  high: {
    id: 'high',
    label: 'HIGH',
    pixelRatioCap: 2,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    postProcessing: true,
    useColorGrading: true,
    bloomStrength: 0.14,
    bloomRadius: 0.26,
    bloomThreshold: 0.9,
    ambientDustCount: 220,
    surfaceParticleCount: 220,
    envMapIntensity: 0.72,
    anisotropyCap: 8,
    fovKickScale: 1.1,
    shakeScale: 1,
    volumetricShafts: true,
    allowMotionBlur: true,
    vignetteDarkness: 0.28,
  },
};

const QUALITY_STORAGE_KEY = 'playzilla_graphics_quality_v1';
const VOLUME_STORAGE_KEY = 'playzilla_audio_volume_v1';
const MOTION_BLUR_STORAGE_KEY = 'playzilla_motion_blur_v1';

export function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

export function detectDefaultQuality(isSoftwareGl: boolean): GraphicsQuality {
  if (isSoftwareGl) return 'low';
  if (typeof window === 'undefined') return 'medium';
  const isTouchMobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
    (window.innerWidth > 0 && window.innerWidth < 768);
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
  if (isTouchMobile || cores <= 4) return 'medium';
  return 'high';
}

export function loadGraphicsQuality(isSoftwareGl: boolean): GraphicsQuality {
  try {
    const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === 'low' || saved === 'medium' || saved === 'high') {
      return saved;
    }
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return detectDefaultQuality(isSoftwareGl);
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  try {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, quality);
  } catch {
    // Ignore storage errors
  }
}

export function loadAudioVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed));
    }
  } catch {
    // Ignore storage errors
  }
  return 0.72;
}

export function saveAudioVolume(volume: number): void {
  try {
    window.localStorage.setItem(VOLUME_STORAGE_KEY, String(Math.min(1, Math.max(0, volume))));
  } catch {
    // Ignore storage errors
  }
}

export function loadMotionBlurEnabled(): boolean {
  try {
    return window.localStorage.getItem(MOTION_BLUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMotionBlurEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(MOTION_BLUR_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

// Simple deterministic PRNG for repeatable crisp procedural textures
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

export interface DirtTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Procedural PBR MITTI (Dirt / rough compacted soil) textures.
 * Roughness and bump maps remain linear (NoColorSpace); albedo is SRGBColorSpace.
 */
export function createDirtTextureSet(maxAnisotropy: number, repeatX = 2, repeatY = 8): DirtTextureSet {
  const size = 256;
  const rand = mulberry32(4109);

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (aCtx && rCtx && bCtx) {
    aCtx.fillStyle = '#5a432e';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(238,238,238)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);

    // Organic soil clods & dry dusty patches
    for (let i = 0; i < 160; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 20;
      const shade = rand();
      const tone =
        shade < 0.35
          ? 'rgba(64, 45, 29, 0.36)'
          : shade < 0.72
            ? 'rgba(118, 86, 56, 0.3)'
            : 'rgba(158, 121, 82, 0.24)';
      aCtx.fillStyle = tone;
      aCtx.beginPath();
      aCtx.arc(x, y, r, 0, Math.PI * 2);
      aCtx.fill();

      const rVal = Math.round(215 + rand() * 36);
      rCtx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.35)`;
      rCtx.beginPath();
      rCtx.arc(x, y, r, 0, Math.PI * 2);
      rCtx.fill();

      const bVal = Math.round(70 + rand() * 125);
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.34)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Scattered natural pebbles & fine sand grit
    for (let i = 0; i < 2600; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const s = rand() < 0.82 ? 1.8 : 3.4;
      const bright = rand();
      aCtx.fillStyle =
        bright < 0.42
          ? 'rgba(38,26,16,0.52)'
          : bright < 0.82
            ? 'rgba(136,104,70,0.46)'
            : 'rgba(196,164,124,0.46)';
      aCtx.fillRect(px, py, s, s);

      const bv = Math.round(bright * 235 + 15);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(px, py, s, s);
    }
  }

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const map = setup(albedoCanvas, true);
  const roughnessMap = setup(roughCanvas, false);
  const bumpMap = setup(bumpCanvas, false);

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

export interface SteelTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Procedural PBR Brushed STEEL textures with faint panel seams and micro-scratches.
 */
export function createSteelTextureSet(maxAnisotropy: number, repeatX = 1, repeatY = 4): SteelTextureSet {
  const size = 256;
  const rand = mulberry32(9973);

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (aCtx && rCtx && bCtx) {
    aCtx.fillStyle = '#9aa8b8';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(64,64,64)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);

    // Directional brushed streaks
    for (let y = 0; y < size; y++) {
      const delta = (rand() - 0.5) * 26;
      const c = Math.max(120, Math.min(205, Math.round(160 + delta)));
      aCtx.fillStyle = `rgb(${c - 6},${c},${c + 8})`;
      aCtx.fillRect(0, y, size, 1);

      const rv = Math.max(42, Math.min(115, Math.round(66 + (rand() - 0.5) * 44)));
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, y, size, 1);

      const bv = Math.round(128 + (rand() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 1);
    }

    // Subtle panel seams & rivets
    aCtx.fillStyle = 'rgba(42,54,68,0.45)';
    bCtx.fillStyle = 'rgb(52,52,52)';
    for (const seamY of [0, 128]) {
      aCtx.fillRect(0, seamY, size, 2);
      bCtx.fillRect(0, seamY, size, 3);
      for (let x = 16; x < size; x += 32) {
        aCtx.fillStyle = 'rgba(220,232,245,0.42)';
        aCtx.beginPath();
        aCtx.arc(x, seamY + 9, 2.2, 0, Math.PI * 2);
        aCtx.fill();
        bCtx.fillStyle = 'rgb(215,215,215)';
        bCtx.beginPath();
        bCtx.arc(x, seamY + 9, 2.2, 0, Math.PI * 2);
        bCtx.fill();
      }
      aCtx.fillStyle = 'rgba(42,54,68,0.45)';
      bCtx.fillStyle = 'rgb(52,52,52)';
    }

    // Diagonal light scuffs
    for (let i = 0; i < 40; i++) {
      const x1 = rand() * size;
      const y1 = rand() * size;
      const len = 14 + rand() * 38;
      aCtx.strokeStyle = 'rgba(235,242,250,0.16)';
      aCtx.lineWidth = 1;
      aCtx.beginPath();
      aCtx.moveTo(x1, y1);
      aCtx.lineTo(x1 + len, y1 + (rand() - 0.5) * 4);
      aCtx.stroke();

      rCtx.strokeStyle = 'rgba(130,130,130,0.28)';
      rCtx.beginPath();
      rCtx.moveTo(x1, y1);
      rCtx.lineTo(x1 + len, y1 + (rand() - 0.5) * 4);
      rCtx.stroke();
    }
  }

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const map = setup(albedoCanvas, true);
  const roughnessMap = setup(roughCanvas, false);
  const bumpMap = setup(bumpCanvas, false);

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

export interface WaterSystem {
  material: THREE.MeshPhysicalMaterial;
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  update: (elapsed: number, scrollDelta: number, quality: GraphicsQuality) => void;
  dispose: () => void;
}

/**
 * Procedural animated PAANI (Water) reflective surface with scrolling ripples & gentle shader waves.
 */
export function createWaterSystem(
  maxAnisotropy: number,
  colorHex = 0x0b4b6b,
  opacity = 0.88,
  repeatX = 3,
  repeatY = 12,
): WaterSystem {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  if (aCtx && bCtx) {
    aCtx.fillStyle = '#0c5273';
    aCtx.fillRect(0, 0, size, size);

    const imgA = aCtx.getImageData(0, 0, size, size);
    const imgB = bCtx.createImageData(size, size);
    const pA = imgA.data;
    const pB = imgB.data;

    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const w1 = Math.sin(nx * 4 + Math.sin(ny * 2) * 0.9);
        const w2 = Math.cos(ny * 6 - nx * 3);
        const w3 = Math.sin(nx * 9 + ny * 8) * 0.5;
        const wave = (w1 + w2 + w3) / 2.5; // roughly -1..1
        const idx = (y * size + x) * 4;

        const crest = Math.max(0, wave - 0.3);
        const foam = crest * crest * 1.15;
        pA[idx] = Math.min(255, Math.round(6 + wave * 10 + foam * 110));
        pA[idx + 1] = Math.min(255, Math.round(64 + wave * 28 + foam * 108));
        pA[idx + 2] = Math.min(255, Math.round(112 + wave * 34 + foam * 95));
        pA[idx + 3] = 255;

        const bv = Math.max(0, Math.min(255, Math.round(128 + wave * 118)));
        pB[idx] = bv;
        pB[idx + 1] = bv;
        pB[idx + 2] = bv;
        pB[idx + 3] = 255;
      }
    }
    aCtx.putImageData(imgA, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  // Use white tint multiplier so the procedural ocean-blue albedo texture isn't double-darkened
  const material = new THREE.MeshPhysicalMaterial({
    color: colorHex === 0x0b4b6b || colorHex === 0x0b5070 || colorHex === 0x0b587a ? 0xffffff : colorHex,
    map,
    bumpMap,
    bumpScale: 0.42,
    metalness: 0.1,
    roughness: 0.3,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    reflectivity: 0.45,
    envMapIntensity: 0.28,
    transparent: opacity < 0.99,
    opacity,
  });

  const timeUniform = { value: 0 };
  const waveAmpUniform = { value: 0.14 };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = timeUniform;
    shader.uniforms.uWaveAmp = waveAmpUniform;
    shader.vertexShader =
      'uniform float uWaterTime;\nuniform float uWaveAmp;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float wA = sin(transformed.x * 0.42 + uWaterTime * 1.9);
        float wB = cos(transformed.y * 0.28 - uWaterTime * 1.35);
        transformed.z += (wA + wB) * uWaveAmp;
        `,
      );
  };

  return {
    material,
    map,
    bumpMap,
    update: (elapsed: number, scrollDelta: number, quality: GraphicsQuality) => {
      timeUniform.value = elapsed;
      waveAmpUniform.value = quality === 'low' ? 0.06 : quality === 'medium' ? 0.14 : 0.2;
      map.offset.y -= scrollDelta * 0.42;
      map.offset.x = Math.sin(elapsed * 0.25) * 0.08;
      bumpMap.offset.y -= scrollDelta * 0.65;
      bumpMap.offset.x -= elapsed * 0.04;
      material.envMapIntensity = QUALITY_PRESETS[quality].envMapIntensity * 0.32;
    },
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      material.dispose();
    },
  };
}

export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lightweight additive volumetric-style light shaft shader (zero raymarching cost).
 */
export function createVolumetricShaftMaterial(colorHex: number, opacity = 0.16): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
        float radial = sin(vUv.x * 3.14159265);
        radial = radial * radial;
        float alpha = vertical * radial * uOpacity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Ring-buffer GPU Points particle emitter for dust (MITTI), water spray (PAANI), or sparks (STEEL).
 */
export interface SurfaceParticleEmitter {
  points: THREE.Points;
  emit: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
  ) => void;
  update: (dt: number, gravity: number, activeLimit: number) => void;
  clear: () => void;
  dispose: () => void;
}

export function createSurfaceParticleEmitter(
  maxCount: number,
  texture: THREE.CanvasTexture,
  colorHex: number,
  size: number,
  opacity: number,
  additive = false,
): SurfaceParticleEmitter {
  const positions = new Float32Array(maxCount * 3);
  const velocities = new Float32Array(maxCount * 3);
  const lives = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    positions[i * 3 + 1] = -9999;
    lives[i] = 0;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);

  const material = new THREE.PointsMaterial({
    color: colorHex,
    map: texture,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  let cursor = 0;

  return {
    points,
    emit: (x, y, z, vx, vy, vz, life) => {
      const idx = cursor;
      cursor = (cursor + 1) % maxCount;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      velocities[idx * 3] = vx;
      velocities[idx * 3 + 1] = vy;
      velocities[idx * 3 + 2] = vz;
      lives[idx] = life;
    },
    update: (dt, gravity, activeLimit) => {
      const cap = Math.min(maxCount, Math.max(0, activeLimit));
      let dirty = false;
      for (let i = 0; i < maxCount; i++) {
        if (lives[i] <= 0) continue;
        if (i >= cap) {
          lives[i] = 0;
          positions[i * 3 + 1] = -9999;
          dirty = true;
          continue;
        }
        lives[i] -= dt;
        if (lives[i] <= 0) {
          positions[i * 3 + 1] = -9999;
        } else {
          velocities[i * 3 + 1] -= gravity * dt;
          positions[i * 3] += velocities[i * 3] * dt;
          positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
          positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
        }
        dirty = true;
      }
      if (dirty) posAttr.needsUpdate = true;
    },
    clear: () => {
      for (let i = 0; i < maxCount; i++) {
        lives[i] = 0;
        positions[i * 3 + 1] = -9999;
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Ambient atmospheric dust & speed motes drifting past the camera.
 */
export interface AmbientDustField {
  points: THREE.Points;
  update: (dt: number, speed: number, activeCount: number) => void;
  dispose: () => void;
}

export function createAmbientDustField(
  maxCount: number,
  texture: THREE.CanvasTexture,
  spreadX: number,
  heightMin: number,
  heightMax: number,
  depth: number,
  colorHex = 0xdbeafe,
  size = 0.24,
  opacity = 0.34,
): AmbientDustField {
  const positions = new Float32Array(maxCount * 3);
  const rand = mulberry32(2027);
  for (let i = 0; i < maxCount; i++) {
    positions[i * 3] = (rand() - 0.5) * spreadX * 2;
    positions[i * 3 + 1] = heightMin + rand() * (heightMax - heightMin);
    positions[i * 3 + 2] = -rand() * depth + 12;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);

  const material = new THREE.PointsMaterial({
    color: colorHex,
    map: texture,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    update: (dt, speed, activeCount) => {
      geometry.setDrawRange(0, Math.min(maxCount, Math.max(0, activeCount)));
      const advance = Math.max(2, speed * 0.55) * dt;
      for (let i = 0; i < activeCount && i < maxCount; i++) {
        positions[i * 3 + 2] += advance;
        if (positions[i * 3 + 2] > 14) {
          positions[i * 3 + 2] -= depth;
          positions[i * 3] = (Math.random() - 0.5) * spreadX * 2;
          positions[i * 3 + 1] = heightMin + Math.random() * (heightMax - heightMin);
        }
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Combined linear-safe Color Grading + Vignette shader pass.
 * Placed before OutputPass so ACESFilmic tone mapping and sRGB encoding happen exactly once.
 */
const ColorGradingVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.09 },
    uSaturation: { value: 1.05 },
    uWarmTint: { value: new THREE.Vector3(1.01, 0.99, 0.96) },
    uCoolShadow: { value: new THREE.Vector3(0.94, 0.98, 1.04) },
    uVignetteDarkness: { value: 0.26 },
    uVignetteOffset: { value: 1.05 },
    uGradeStrength: { value: 1.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uWarmTint;
    uniform vec3 uCoolShadow;
    uniform float uVignetteDarkness;
    uniform float uVignetteOffset;
    uniform float uGradeStrength;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(texel.rgb, vec3(0.0));

      if (uGradeStrength > 0.01) {
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 graded = mix(vec3(luma), col, uSaturation);
        float shadowMix = smoothstep(0.0, 0.45, luma);
        graded *= mix(uCoolShadow, uWarmTint, shadowMix);
        // Gentle S-curve contrast around mid-grey in linear space
        graded = max(vec3(0.0), (graded - 0.18) * uContrast + 0.18);
        col = mix(col, graded, uGradeStrength);
      }

      if (uVignetteDarkness > 0.005) {
        vec2 centered = (vUv - 0.5) * uVignetteOffset;
        float vig = dot(centered, centered);
        col *= clamp(1.0 - vig * uVignetteDarkness * 1.8, 0.45, 1.0);
      }

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

export interface CinematicPipeline {
  render: () => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  configure: (quality: GraphicsQuality, motionBlurEnabled: boolean, isSoftwareGl: boolean) => boolean;
  isPostProcessingActive: () => boolean;
  dispose: () => void;
}

export function createCinematicPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initialWidth: number,
  initialHeight: number,
  initialQuality: GraphicsQuality,
  initialMotionBlur: boolean,
  isSoftwareGl: boolean,
): CinematicPipeline {
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let afterimagePass: AfterimagePass | null = null;
  let gradePass: ShaderPass | null = null;
  let outputPass: OutputPass | null = null;
  let postActive = false;

  if (!isSoftwareGl) {
    try {
      const renderTarget = new THREE.WebGLRenderTarget(
        Math.max(1, initialWidth),
        Math.max(1, initialHeight),
        {
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        },
      );
      composer = new EffectComposer(renderer, renderTarget);
      composer.addPass(new RenderPass(scene, camera));

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, initialWidth), Math.max(1, initialHeight)),
        0.11,
        0.24,
        0.92,
      );
      composer.addPass(bloomPass);

      afterimagePass = new AfterimagePass(0.76);
      afterimagePass.enabled = false;
      composer.addPass(afterimagePass);

      gradePass = new ShaderPass(ColorGradingVignetteShader);
      composer.addPass(gradePass);

      outputPass = new OutputPass();
      composer.addPass(outputPass);
    } catch {
      composer = null;
      bloomPass = null;
      afterimagePass = null;
      gradePass = null;
      outputPass = null;
    }
  }

  const configure = (quality: GraphicsQuality, motionBlurEnabled: boolean, softGl: boolean): boolean => {
    const preset = QUALITY_PRESETS[quality];
    if (!composer || softGl || !preset.postProcessing) {
      postActive = false;
      return false;
    }

    if (bloomPass) {
      bloomPass.enabled = preset.bloomStrength > 0.01;
      bloomPass.strength = preset.bloomStrength;
      bloomPass.radius = preset.bloomRadius;
      bloomPass.threshold = preset.bloomThreshold;
    }

    if (afterimagePass) {
      afterimagePass.enabled = preset.allowMotionBlur && motionBlurEnabled;
      afterimagePass.uniforms['damp'].value = 0.72;
    }

    if (gradePass) {
      gradePass.uniforms['uGradeStrength'].value = preset.useColorGrading ? 1.0 : 0.0;
      gradePass.uniforms['uVignetteDarkness'].value = preset.vignetteDarkness;
    }

    postActive = true;
    return true;
  };

  configure(initialQuality, initialMotionBlur, isSoftwareGl);

  return {
    render: () => {
      if (postActive && composer) {
        try {
          composer.render();
          return;
        } catch {
          postActive = false;
        }
      }
      renderer.render(scene, camera);
    },
    resize: (width: number, height: number, pixelRatio: number) => {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      if (composer) {
        composer.setPixelRatio(pixelRatio);
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    },
    configure,
    isPostProcessingActive: () => postActive,
    dispose: () => {
      bloomPass?.dispose();
      afterimagePass?.dispose();
      gradePass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
    },
  };
}
