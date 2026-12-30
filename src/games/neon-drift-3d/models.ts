import * as THREE from 'three';
import { createVolumetricShaftMaterial, type SteelTextureSet } from '../shared/graphics';

export interface SharedMaterials {
  hullDark: THREE.MeshStandardMaterial;
  hullSlate: THREE.MeshStandardMaterial;
  metalTrim: THREE.MeshPhysicalMaterial;
  canopyGlass: THREE.MeshPhysicalMaterial;
  glowGreen: THREE.MeshStandardMaterial;
  glowBlue: THREE.MeshStandardMaterial;
  glowYellow: THREE.MeshStandardMaterial;
  glowDanger: THREE.MeshStandardMaterial;
  hazardBeam: THREE.MeshStandardMaterial;
  shieldShell: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  gantryShaft: THREE.ShaderMaterial;
}

export function createSharedMaterials(
  hazardTexture: THREE.CanvasTexture,
  shadowTexture: THREE.CanvasTexture,
  steelTex?: SteelTextureSet,
): SharedMaterials {
  return {
    hullDark: new THREE.MeshStandardMaterial({
      color: 0x161f2e,
      metalness: 0.78,
      roughness: 0.26,
      roughnessMap: steelTex?.roughnessMap ?? null,
      bumpMap: steelTex?.bumpMap ?? null,
      bumpScale: steelTex ? 0.02 : 0,
    }),
    hullSlate: new THREE.MeshStandardMaterial({
      color: steelTex ? 0x6f8096 : 0x263449,
      map: steelTex?.map ?? null,
      roughnessMap: steelTex?.roughnessMap ?? null,
      bumpMap: steelTex?.bumpMap ?? null,
      bumpScale: steelTex ? 0.035 : 0,
      metalness: steelTex ? 0.86 : 0.45,
      roughness: steelTex ? 0.3 : 0.52,
    }),
    metalTrim: new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      map: steelTex?.map ?? null,
      roughnessMap: steelTex?.roughnessMap ?? null,
      bumpMap: steelTex?.bumpMap ?? null,
      bumpScale: steelTex ? 0.025 : 0,
      metalness: 0.9,
      roughness: 0.28,
      clearcoat: 0.2,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.78,
    }),
    canopyGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0b1220,
      metalness: 0.1,
      roughness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.82,
    }),
    glowGreen: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.1,
    }),
    glowBlue: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.74,
      roughness: 0.3,
      metalness: 0.1,
    }),
    glowYellow: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xca8a04,
      emissiveIntensity: 0.78,
      roughness: 0.26,
      metalness: 0.15,
    }),
    glowDanger: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.82,
      roughness: 0.32,
      metalness: 0.2,
    }),
    hazardBeam: new THREE.MeshStandardMaterial({
      map: hazardTexture,
      roughness: 0.52,
      metalness: 0.2,
    }),
    shieldShell: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.22,
      roughness: 0.18,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    }),
    gantryShaft: createVolumetricShaftMaterial(0x38bdf8, 0.11),
  };
}

export interface PlayerCraftParts {
  root: THREE.Group;
  body: THREE.Group;
  thrusterLeft: THREE.Mesh;
  thrusterRight: THREE.Mesh;
  shieldBubble: THREE.Mesh;
  shadowPlane: THREE.Mesh;
}

export function createPlayerCraft(mats: SharedMaterials): PlayerCraftParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.56;
  root.add(body);

  // 1. Primary sculpted fuselage (ExtrudeGeometry side profile)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.56, 0);
  hullShape.lineTo(-0.62, 0.26);
  hullShape.lineTo(-0.42, 0.42);
  hullShape.lineTo(0.42, 0.42);
  hullShape.lineTo(0.62, 0.26);
  hullShape.lineTo(0.56, 0);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.9,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  hullGeo.center();
  const hullMesh = new THREE.Mesh(hullGeo, mats.hullDark);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  body.add(hullMesh);

  // 2. Forward aerodynamic nose wedge
  const noseGeo = new THREE.BoxGeometry(0.92, 0.2, 0.85);
  const noseMesh = new THREE.Mesh(noseGeo, mats.hullSlate);
  noseMesh.position.set(0, -0.06, -1.16);
  noseMesh.rotation.x = 0.14;
  noseMesh.castShadow = true;
  body.add(noseMesh);

  // 3. Nose neon splitter strip
  const splitterGeo = new THREE.BoxGeometry(1.06, 0.045, 0.18);
  const splitterMesh = new THREE.Mesh(splitterGeo, mats.glowGreen);
  splitterMesh.position.set(0, -0.17, -1.5);
  body.add(splitterMesh);

  // 4. Smoked glass cockpit canopy
  const canopyGeo = new THREE.BoxGeometry(0.76, 0.28, 1.04);
  const canopyMesh = new THREE.Mesh(canopyGeo, mats.canopyGlass);
  canopyMesh.position.set(0, 0.29, -0.12);
  canopyMesh.rotation.x = 0.08;
  body.add(canopyMesh);

  // 5. Roof intake fin & spine trim
  const spineGeo = new THREE.BoxGeometry(0.24, 0.12, 0.82);
  const spineMesh = new THREE.Mesh(spineGeo, mats.metalTrim);
  spineMesh.position.set(0, 0.36, 0.56);
  body.add(spineMesh);

  // 6 & 7. Twin side hover nacelles
  const nacelleGeo = new THREE.BoxGeometry(0.36, 0.26, 1.48);
  const leftNacelle = new THREE.Mesh(nacelleGeo, mats.hullSlate);
  leftNacelle.position.set(-0.84, -0.02, 0.16);
  leftNacelle.rotation.z = 0.1;
  leftNacelle.castShadow = true;
  body.add(leftNacelle);

  const rightNacelle = new THREE.Mesh(nacelleGeo, mats.hullSlate);
  rightNacelle.position.set(0.84, -0.02, 0.16);
  rightNacelle.rotation.z = -0.1;
  rightNacelle.castShadow = true;
  body.add(rightNacelle);

  // 8 & 9. Side nacelle accent strips
  const sideGlowGeo = new THREE.BoxGeometry(0.05, 0.055, 1.18);
  const leftGlow = new THREE.Mesh(sideGlowGeo, mats.glowGreen);
  leftGlow.position.set(-1.02, -0.02, 0.1);
  body.add(leftGlow);

  const rightGlow = new THREE.Mesh(sideGlowGeo, mats.glowBlue);
  rightGlow.position.set(1.02, -0.02, 0.1);
  body.add(rightGlow);

  // 10. Rear stabilizer fins
  const finGeo = new THREE.BoxGeometry(0.12, 0.38, 0.62);
  const finL = new THREE.Mesh(finGeo, mats.hullDark);
  finL.position.set(-0.56, 0.28, 0.78);
  finL.rotation.z = 0.28;
  body.add(finL);

  const finR = new THREE.Mesh(finGeo, mats.hullDark);
  finR.position.set(0.56, 0.28, 0.78);
  finR.rotation.z = -0.28;
  body.add(finR);

  // 11. Rear tail yellow brake bar
  const tailGeo = new THREE.BoxGeometry(0.9, 0.055, 0.06);
  const tailBar = new THREE.Mesh(tailGeo, mats.glowYellow);
  tailBar.position.set(0, 0.18, 1.02);
  body.add(tailBar);

  // 12. Twin glowing rear thruster cones
  const thrusterGeo = new THREE.ConeGeometry(0.17, 0.68, 10);
  thrusterGeo.rotateX(Math.PI / 2);

  const thrusterLeft = new THREE.Mesh(thrusterGeo, mats.glowBlue);
  thrusterLeft.position.set(-0.34, -0.02, 1.24);
  body.add(thrusterLeft);

  const thrusterRight = new THREE.Mesh(thrusterGeo, mats.glowBlue);
  thrusterRight.position.set(0.34, -0.02, 1.24);
  body.add(thrusterRight);

  // Thruster nozzle rings
  const nozzleGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.16, 12);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzleL = new THREE.Mesh(nozzleGeo, mats.metalTrim);
  nozzleL.position.set(-0.34, -0.02, 0.98);
  body.add(nozzleL);

  const nozzleR = new THREE.Mesh(nozzleGeo, mats.metalTrim);
  nozzleR.position.set(0.34, -0.02, 0.98);
  body.add(nozzleR);

  // Active shield bubble
  const shieldGeo = new THREE.IcosahedronGeometry(1.42, 1);
  const shieldBubble = new THREE.Mesh(shieldGeo, mats.shieldShell);
  shieldBubble.visible = false;
  shieldBubble.renderOrder = 4;
  body.add(shieldBubble);

  // Ground contact shadow plane (offset on Y to prevent z-fighting)
  const shadowGeo = new THREE.PlaneGeometry(2.7, 3.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  return {
    root,
    body,
    thrusterLeft,
    thrusterRight,
    shieldBubble,
    shadowPlane,
  };
}

export function createPylonObstacle(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.28, 1.2), mats.hullSlate);
  base.position.y = 0.14;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.0, 0.88), mats.hullDark);
  tower.position.y = 1.28;
  tower.castShadow = true;
  g.add(tower);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 0.94), mats.hazardBeam);
  stripe.position.y = 1.1;
  g.add(stripe);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.62), mats.glowDanger);
  cap.position.y = 2.37;
  g.add(cap);

  return g;
}

export function createBarrierObstacle(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.56), mats.hullSlate);
  footL.position.set(-0.92, 0.36, 0);
  footL.castShadow = true;
  g.add(footL);

  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.56), mats.hullSlate);
  footR.position.set(0.92, 0.36, 0);
  footR.castShadow = true;
  g.add(footR);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.32), mats.hazardBeam);
  bar.position.y = 0.68;
  bar.castShadow = true;
  g.add(bar);

  const topEdge = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.36), mats.glowYellow);
  topEdge.position.y = 0.93;
  g.add(topEdge);

  return g;
}

export function createOverheadObstacle(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.48), mats.hullSlate);
  pillarL.position.set(-1.12, 1.375, 0);
  pillarL.castShadow = true;
  g.add(pillarL);

  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.48), mats.hullSlate);
  pillarR.position.set(1.12, 1.375, 0);
  pillarR.castShadow = true;
  g.add(pillarR);

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.78, 0.52), mats.hullDark);
  topBeam.position.y = 2.38;
  topBeam.castShadow = true;
  g.add(topBeam);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.95, 0.24), mats.hazardBeam);
  panel.position.y = 1.62;
  g.add(panel);

  const lowerLaser = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.1, 0.12), mats.glowBlue);
  lowerLaser.position.y = 1.09;
  g.add(lowerLaser);

  return g;
}

export function createSweeperDrone(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), mats.hullDark);
  core.position.y = 0.95;
  core.scale.set(1.2, 0.8, 0.9);
  core.castShadow = true;
  g.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.08, 8, 20), mats.glowDanger);
  ring.position.y = 0.95;
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.18), mats.glowYellow);
  eye.position.set(0, 0.95, 0.56);
  g.add(eye);

  return g;
}

export function createEnergyCell(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.glowYellow);
  g.add(gem);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 6, 16), mats.metalTrim);
  ring.rotation.x = Math.PI / 3;
  g.add(ring);

  return g;
}

export function createShieldPickup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.glowBlue);
  g.add(core);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 18), mats.glowGreen);
  g.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 18), mats.glowBlue);
  ringB.rotation.y = Math.PI / 2;
  g.add(ringB);

  return g;
}

export function createGantryArch(mats: SharedMaterials, trackWidth: number): THREE.Group {
  const g = new THREE.Group();
  const half = trackWidth / 2 + 0.45;
  const h = 6.2;

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.72), mats.hullSlate);
  leftLeg.position.set(-half, h / 2, 0);
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.72), mats.hullSlate);
  rightLeg.position.set(half, h / 2, 0);
  g.add(rightLeg);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.8, 0.55, 0.82), mats.hullDark);
  beam.position.y = h;
  g.add(beam);

  const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, h - 0.8, 0.16), mats.glowGreen);
  leftStrip.position.set(-half + 0.34, h / 2, 0.34);
  g.add(leftStrip);

  const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, h - 0.8, 0.16), mats.glowBlue);
  rightStrip.position.set(half - 0.34, h / 2, 0.34);
  g.add(rightStrip);

  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(half * 1.4, 0.12, 0.16), mats.glowBlue);
  topStrip.position.set(0, h - 0.32, 0.36);
  g.add(topStrip);

  // Lightweight volumetric-style light shaft descending from gantry overhead
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(half * 1.65, h - 0.3), mats.gantryShaft);
  shaft.position.set(0, (h - 0.3) / 2, 0.08);
  shaft.userData.isShaft = true;
  g.add(shaft);

  return g;
}
