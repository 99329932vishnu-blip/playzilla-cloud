import * as THREE from 'three';
import { createVolumetricShaftMaterial, type SteelTextureSet } from '../shared/graphics';

export function createTurboRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich dark weathered asphalt
    ctx.fillStyle = '#181f29';
    ctx.fillRect(0, 0, width, height);

    // Asphalt aggregate grain
    for (let i = 0; i < 2200; i++) {
      const gx = (i * 73 + (i >> 3) * 19) % width;
      const gy = (i * 197 + (i >> 2) * 31) % height;
      const bright = i % 7 === 0 ? 0.08 : 0.035;
      ctx.fillStyle = i % 2 === 0 ? `rgba(226,232,240,${bright})` : `rgba(8,12,18,${bright + 0.04})`;
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Subtle worn tire tracks along each of the 4 lanes
    for (let l = 0; l < 4; l++) {
      const centerX = ((l + 0.5) * width) / 4;
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(centerX - 28, 0, 14, height);
      ctx.fillRect(centerX + 14, 0, 14, height);
    }

    // Outer edge white/amber lines + yellow/slate racing curbs
    const curbW = 20;
    for (let y = 0; y < height; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#FACC15' : '#1E293B';
      ctx.fillRect(0, y, curbW, 64);
      ctx.fillRect(width - curbW, y, curbW, 64);
    }
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(curbW + 4, 0, 4, height);
    ctx.fillRect(width - curbW - 8, 0, 4, height);

    // 4-lane dashed dividers
    const playableW = width - (curbW + 8) * 2;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    for (let l = 1; l < 4; l++) {
      const lx = curbW + 8 + (l * playableW) / 4 - 3;
      for (let y = 18; y < height; y += 128) {
        ctx.fillRect(lx, y, 6, 70);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 9);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface TurboMaterials {
  steel: THREE.MeshPhysicalMaterial;
  steelDark: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
  headlight: THREE.MeshStandardMaterial;
  taillight: THREE.MeshStandardMaterial;
  flameIdle: THREE.MeshStandardMaterial;
  flameBoost: THREE.MeshStandardMaterial;
  nitroOrb: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  lampShaft: THREE.ShaderMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export function createTurboMaterials(
  steelTex: SteelTextureSet,
  shadowTex: THREE.CanvasTexture,
): TurboMaterials {
  return {
    steel: new THREE.MeshPhysicalMaterial({
      color: 0x8fa1b5,
      map: steelTex.map,
      roughnessMap: steelTex.roughnessMap,
      bumpMap: steelTex.bumpMap,
      bumpScale: 0.03,
      metalness: 0.88,
      roughness: 0.3,
      clearcoat: 0.18,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.75,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: 0x303d4e,
      map: steelTex.map,
      roughnessMap: steelTex.roughnessMap,
      metalness: 0.8,
      roughness: 0.38,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x0b1524,
      metalness: 0.12,
      roughness: 0.1,
      clearcoat: 0.82,
      clearcoatRoughness: 0.09,
      envMapIntensity: 0.82,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.92,
      metalness: 0.05,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xfde6b8,
      emissive: 0xf5d08a,
      emissiveIntensity: 0.88,
      roughness: 0.22,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    flameIdle: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.78,
      transparent: true,
      opacity: 0.76,
      roughness: 0.15,
    }),
    flameBoost: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.86,
      roughness: 0.15,
    }),
    nitroOrb: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xca8a04,
      emissiveIntensity: 0.88,
      metalness: 0.25,
      roughness: 0.25,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfcd9a8,
      emissive: 0xe5a23e,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    lampShaft: createVolumetricShaftMaterial(0xf2c97d, 0.11),
    contactShadow: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
  };
}

export interface CarMeshParts {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Mesh[];
  flameL?: THREE.Mesh;
  flameR?: THREE.Mesh;
}

/**
 * Composite multi-part procedural GT sports car (beveled lower chassis, cabin, wing,
 * metallic rims, rubber tires, headlights, taillights, and optional nitro exhaust cones).
 */
export function createCarModel(
  mats: TurboMaterials,
  colorHex: number,
  isPlayer: boolean,
): CarMeshParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.52,
    roughness: 0.32,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.65,
  });

  // Lower sculpted body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.46, 3.65), paintMat);
  chassis.position.set(0, 0.52, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  body.add(chassis);

  // Tapered front hood / splitter
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 1.1), paintMat);
  hood.position.set(0, 0.64, -1.25);
  hood.rotation.x = 0.1;
  hood.castShadow = true;
  body.add(hood);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.36), mats.steelDark);
  splitter.position.set(0, 0.29, -1.78);
  body.add(splitter);

  // Cabin glass greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 1.56), mats.glass);
  cabin.position.set(0, 0.88, 0.12);
  cabin.castShadow = true;
  body.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 1.02), paintMat);
  roof.position.set(0, 1.1, 0.16);
  body.add(roof);

  // Racing stripe accent on player car
  if (isPlayer) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 3.45), mats.steel);
    stripe.position.set(0, 0.77, -0.05);
    body.add(stripe);
  }

  // Rear steel spoiler wing
  const wingStrutGeo = new THREE.BoxGeometry(0.08, 0.28, 0.18);
  const strutL = new THREE.Mesh(wingStrutGeo, mats.steelDark);
  strutL.position.set(-0.56, 0.84, 1.58);
  body.add(strutL);
  const strutR = new THREE.Mesh(wingStrutGeo, mats.steelDark);
  strutR.position.set(0.56, 0.84, 1.58);
  body.add(strutR);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.34), mats.steel);
  wing.position.set(0, 0.99, 1.62);
  wing.castShadow = true;
  body.add(wing);

  // Headlights & Taillights
  const lightGeo = new THREE.BoxGeometry(0.38, 0.12, 0.08);
  const hlL = new THREE.Mesh(lightGeo, mats.headlight);
  hlL.position.set(-0.58, 0.52, -1.84);
  body.add(hlL);
  const hlR = new THREE.Mesh(lightGeo, mats.headlight);
  hlR.position.set(0.58, 0.52, -1.84);
  body.add(hlR);

  const tlL = new THREE.Mesh(lightGeo, mats.taillight);
  tlL.position.set(-0.58, 0.56, 1.84);
  body.add(tlL);
  const tlR = new THREE.Mesh(lightGeo, mats.taillight);
  tlR.position.set(0.58, 0.56, 1.84);
  body.add(tlR);

  // 4 rotating wheels with metallic steel rims
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelPositions: [number, number, number][] = [
    [-0.88, 0.34, -1.16],
    [0.88, 0.34, -1.16],
    [-0.88, 0.34, 1.16],
    [0.88, 0.34, 1.16],
  ];
  const wheels: THREE.Mesh[] = [];
  for (const [wx, wy, wz] of wheelPositions) {
    const tire = new THREE.Mesh(wheelGeo, mats.rubber);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, mats.steel);
    tire.add(rim);
    root.add(tire);
    wheels.push(tire);
  }

  // Contact shadow
  const shadowGeo = new THREE.PlaneGeometry(2.3, 4.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.position.y = 0.025;
  root.add(shadow);

  let flameL: THREE.Mesh | undefined;
  let flameR: THREE.Mesh | undefined;
  if (isPlayer) {
    const flameGeo = new THREE.ConeGeometry(0.14, 0.85, 10);
    flameGeo.rotateX(Math.PI / 2);
    flameL = new THREE.Mesh(flameGeo, mats.flameIdle);
    flameL.position.set(-0.42, 0.36, 2.2);
    body.add(flameL);
    flameR = new THREE.Mesh(flameGeo, mats.flameIdle);
    flameR.position.set(0.42, 0.36, 2.2);
    body.add(flameR);
  }

  return { root, body, wheels, flameL, flameR };
}

export function createHighwayLampPair(mats: TurboMaterials, roadWidth: number): THREE.Group {
  const g = new THREE.Group();
  const poleX = roadWidth / 2 + 1.25;
  const h = 6.8;

  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, h, 8), mats.steel);
    pole.position.set(side * poleX, h / 2, 0);
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.18), mats.steelDark);
    arm.position.set(side * (poleX - 1.05), h - 0.1, 0);
    g.add(arm);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.28), mats.lampGlow);
    bulb.position.set(side * (poleX - 1.9), h - 0.2, 0);
    g.add(bulb);

    // Lightweight volumetric lamp shaft descending onto highway edge
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.4, h - 0.3), mats.lampShaft);
    shaft.position.set(side * (poleX - 1.9), (h - 0.3) / 2, 0);
    shaft.userData.isShaft = true;
    g.add(shaft);
  }

  return g;
}

export function createHighwayGantry(mats: TurboMaterials, roadWidth: number): THREE.Group {
  const g = new THREE.Group();
  const half = roadWidth / 2 + 1.35;
  const h = 6.5;

  const legGeo = new THREE.BoxGeometry(0.48, h, 0.52);
  const legL = new THREE.Mesh(legGeo, mats.steelDark);
  legL.position.set(-half, h / 2, 0);
  g.add(legL);
  const legR = new THREE.Mesh(legGeo, mats.steelDark);
  legR.position.set(half, h / 2, 0);
  g.add(legR);

  const truss = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.8, 0.62, 0.56), mats.steel);
  truss.position.y = h;
  g.add(truss);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(half * 0.9, 1.05, 0.16), mats.steelDark);
  signBoard.position.set(0, h - 0.95, 0.22);
  g.add(signBoard);

  const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(half * 0.84, 0.12, 0.2), mats.flameIdle);
  trimStrip.position.set(0, h - 1.42, 0.24);
  g.add(trimStrip);

  return g;
}
