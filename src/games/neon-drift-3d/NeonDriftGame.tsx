import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Zap,
} from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import { gameAudio } from '../../utils/audio';
import {
  createBarrierObstacle,
  createEnergyCell,
  createGantryArch,
  createOverheadObstacle,
  createPlayerCraft,
  createPylonObstacle,
  createSharedMaterials,
  createShieldPickup,
  createSweeperDrone,
} from './models';
import {
  createContactShadowTexture,
  createHazardStripeTexture,
  createRoadTexture,
} from './textures';

type RunState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type QualityMode = 'balanced' | 'high';
type ObstacleKind = 'pylon' | 'barrier' | 'overhead' | 'sweeper';

interface ObstacleEntity {
  kind: ObstacleKind;
  lane: number;
  mesh: THREE.Group;
  x: number;
  z: number;
  sweepPhase: number;
  hitChecked: boolean;
}

interface PickupEntity {
  kind: 'cell' | 'shield';
  lane: number;
  mesh: THREE.Group;
  z: number;
  collected: boolean;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const LANE_WIDTH = 2.85;
const TRACK_WIDTH = LANE_WIDTH * 3 + 1.3;
const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH];
const SPAWN_Z = -96;
const DESPAWN_Z = 14;
const GRAVITY = 38;
const JUMP_VELOCITY = 13.8;
const SLIDE_DURATION = 0.62;

// Reusable scratch objects outside animation loop (zero per-frame GC)
const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

function detectSoftwareGl(): boolean {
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

export default function NeonDriftGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [runState, setRunState] = useState<RunState>('MENU');
  const [score, setScore] = useState(0);
  const [cells, setCells] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(140);
  const [hasShield, setHasShield] = useState(false);
  const [quality, setQuality] = useState<QualityMode>('balanced');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced for the render loop without re-initializing WebGL
  const runStateRef = useRef<RunState>('MENU');
  const mutedRef = useRef(muted);
  const qualityRef = useRef<QualityMode>(quality);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);
  const controlsApiRef = useRef<{
    moveLane: (dir: -1 | 1) => void;
    jump: () => void;
    slide: () => void;
    startRun: () => void;
    togglePause: () => void;
    applyQuality: () => void;
  } | null>(null);

  useEffect(() => {
    runStateRef.current = runState;
  }, [runState]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    qualityRef.current = quality;
    controlsApiRef.current?.applyQuality();
  }, [quality]);

  useEffect(() => {
    onScoreChangeRef.current = onScoreChange;
  }, [onScoreChange]);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this browser or device.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityRef.current === 'high' ? 2 : 1.5),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored, false);

    // Scene & horizon-matched fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0b1220);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x0b1220, 0.0155);

    const camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      190,
    );
    camera.position.set(0, 4.45, 7.6);
    camera.lookAt(0, 1.35, -14);

    // Studio environment reflections for metallic hull & canopy
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0x8bc7ff, 0x111a26, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(10, 18, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 60;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 18;
      keyLight.shadow.camera.bottom = -18;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-9, 8, -20);
    scene.add(rimLight);

    // Procedural textures & shared materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const roadTex = createRoadTexture(maxAniso);
    const hazardTex = createHazardStripeTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const mats = createSharedMaterials(hazardTex, shadowTex);

    // Endless highway deck
    const roadGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 160);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.62,
      metalness: 0.28,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -56);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Side structural barriers along highway edge
    const railGeo = new THREE.BoxGeometry(0.45, 0.56, 160);
    const railL = new THREE.Mesh(railGeo, mats.hullSlate);
    railL.position.set(-TRACK_WIDTH / 2 - 0.22, 0.28, -56);
    scene.add(railL);
    const railR = new THREE.Mesh(railGeo, mats.hullSlate);
    railR.position.set(TRACK_WIDTH / 2 + 0.22, 0.28, -56);
    scene.add(railR);

    const stripGeo = new THREE.BoxGeometry(0.14, 0.14, 160);
    const stripL = new THREE.Mesh(stripGeo, mats.glowGreen);
    stripL.position.set(-TRACK_WIDTH / 2 - 0.02, 0.6, -56);
    scene.add(stripL);
    const stripR = new THREE.Mesh(stripGeo, mats.glowBlue);
    stripR.position.set(TRACK_WIDTH / 2 + 0.02, 0.6, -56);
    scene.add(stripR);

    // Extended lower city ground plane so world never ends in an abrupt cutout
    const groundGeo = new THREE.PlaneGeometry(360, 260);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x070b12,
      roughness: 0.94,
      metalness: 0.08,
    });
    const lowerGround = new THREE.Mesh(groundGeo, groundMat);
    lowerGround.position.set(0, -14, -75);
    scene.add(lowerGround);

    // Distant skyline monoliths via InstancedMesh for low draw-call count
    const towerCount = 44;
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x131e30,
      roughness: 0.72,
      metalness: 0.35,
    });
    const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
    const towerData: { x: number; w: number; h: number; d: number; z: number }[] = [];
    for (let i = 0; i < towerCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (TRACK_WIDTH / 2 + 9 + ((i * 11) % 34));
      const w = 3.5 + (i % 5) * 1.4;
      const h = 14 + ((i * 17) % 32);
      const d = 3.5 + (i % 4) * 1.5;
      const z = -((i / towerCount) * 140) + 12;
      towerData.push({ x, w, h, d, z });
      _dummy.position.set(x, -14 + h / 2, z);
      _dummy.scale.set(w, h, d);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      towers.setMatrixAt(i, _dummy.matrix);
      _tint.setHex(i % 3 === 0 ? 0x18263b : i % 3 === 1 ? 0x111a28 : 0x1d2b40);
      towers.setColorAt(i, _tint);
    }
    towers.instanceMatrix.needsUpdate = true;
    if (towers.instanceColor) towers.instanceColor.needsUpdate = true;
    towers.frustumCulled = false;
    scene.add(towers);

    // Repeating overhead gantry arches for motion cues
    const arches: THREE.Group[] = [];
    const archSpacing = 28;
    for (let i = 0; i < 5; i++) {
      const arch = createGantryArch(mats, TRACK_WIDTH);
      arch.position.z = -18 - i * archSpacing;
      scene.add(arch);
      arches.push(arch);
    }

    // Player hover-runner craft
    const player = createPlayerCraft(mats);
    scene.add(player.root);

    // Pooled spark particles
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const sparkPool: SparkParticle[] = [];
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? mats.glowYellow : mats.glowBlue);
      mesh.visible = false;
      scene.add(mesh);
      sparkPool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }

    // Active gameplay state
    const obstacles: ObstacleEntity[] = [];
    const pickups: PickupEntity[] = [];
    let targetLane = 1;
    let currentX = 0;
    let currentY = 0;
    let velY = 0;
    let isGrounded = true;
    let slideTimer = 0;
    let shieldActive = false;
    let speed = 26;
    let distance = 0;
    let bonusScore = 0;
    let cellCount = 0;
    let spawnTimer = 0.85;
    let pickupTimer = 0.7;
    let shakeTime = 0;
    let shakeAmp = 0;
    let lastHudUpdate = 0;
    let elapsed = 0;
    let disposed = false;

    function spawnBurst(x: number, y: number, z: number, colorMat: THREE.MeshStandardMaterial) {
      let emitted = 0;
      for (const p of sparkPool) {
        if (p.life <= 0) {
          p.mesh.material = colorMat;
          p.mesh.position.set(x, y, z);
          p.mesh.scale.setScalar(1);
          p.mesh.visible = true;
          const angle = Math.random() * Math.PI * 2;
          const spd = 2.8 + Math.random() * 5.2;
          p.vx = Math.cos(angle) * spd;
          p.vy = 2.2 + Math.random() * 4.5;
          p.vz = Math.sin(angle) * spd + speed * 0.25;
          p.maxLife = 0.34 + Math.random() * 0.2;
          p.life = p.maxLife;
          emitted++;
          if (emitted >= 8) break;
        }
      }
    }

    function clearEntities() {
      for (const obs of obstacles) scene.remove(obs.mesh);
      obstacles.length = 0;
      for (const pk of pickups) scene.remove(pk.mesh);
      pickups.length = 0;
      for (const sp of sparkPool) {
        sp.life = 0;
        sp.mesh.visible = false;
      }
    }

    function spawnWave() {
      const lanes = [0, 1, 2];
      // Shuffle lanes
      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const roll = Math.random();
      const count = distance > 180 && roll > 0.42 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const lane = lanes[i];
        const kindRoll = Math.random();
        let kind: ObstacleKind = 'pylon';
        if (distance > 90 && i === 0 && kindRoll > 0.8 && count === 1) {
          kind = 'sweeper';
        } else if (kindRoll < 0.34) {
          kind = 'barrier';
        } else if (kindRoll < 0.66) {
          kind = 'overhead';
        } else {
          kind = 'pylon';
        }

        let mesh: THREE.Group;
        if (kind === 'barrier') mesh = createBarrierObstacle(mats);
        else if (kind === 'overhead') mesh = createOverheadObstacle(mats);
        else if (kind === 'sweeper') mesh = createSweeperDrone(mats);
        else mesh = createPylonObstacle(mats);

        const x = LANE_POSITIONS[lane];
        mesh.position.set(x, 0, SPAWN_Z);
        scene.add(mesh);
        obstacles.push({
          kind,
          lane,
          mesh,
          x,
          z: SPAWN_Z,
          sweepPhase: Math.random() * Math.PI * 2,
          hitChecked: false,
        });
      }
    }

    function spawnPickup() {
      const lane = Math.floor(Math.random() * 3);
      const isShield = !shieldActive && Math.random() < 0.14;
      const count = isShield ? 1 : 2 + Math.floor(Math.random() * 2);

      for (let i = 0; i < count; i++) {
        const mesh = isShield ? createShieldPickup(mats) : createEnergyCell(mats);
        const z = SPAWN_Z - i * 3.1;
        mesh.position.set(LANE_POSITIONS[lane], 1.15, z);
        scene.add(mesh);
        pickups.push({
          kind: isShield ? 'shield' : 'cell',
          lane,
          mesh,
          z,
          collected: false,
        });
      }
    }

    function resetRunState() {
      clearEntities();
      targetLane = 1;
      currentX = 0;
      currentY = 0;
      velY = 0;
      isGrounded = true;
      slideTimer = 0;
      shieldActive = false;
      player.shieldBubble.visible = false;
      player.body.scale.set(1, 1, 1);
      player.body.position.set(0, 0.56, 0);
      player.body.rotation.set(0, 0, 0);
      player.root.position.set(0, 0, 0);
      speed = 27;
      distance = 0;
      bonusScore = 0;
      cellCount = 0;
      spawnTimer = 0.7;
      pickupTimer = 0.6;
      shakeTime = 0;
      setScore(0);
      setCells(0);
      setSpeedKmh(140);
      setHasShield(false);
    }

    function moveLane(dir: -1 | 1) {
      if (runStateRef.current !== 'PLAYING') return;
      const next = THREE.MathUtils.clamp(targetLane + dir, 0, 2);
      if (next !== targetLane) {
        targetLane = next;
        gameAudio.switchLane(mutedRef.current);
      }
    }

    function jump() {
      if (runStateRef.current !== 'PLAYING') return;
      if (isGrounded || currentY < 0.16) {
        velY = JUMP_VELOCITY;
        isGrounded = false;
        slideTimer = 0;
        gameAudio.jump(mutedRef.current);
      }
    }

    function slide() {
      if (runStateRef.current !== 'PLAYING') return;
      slideTimer = SLIDE_DURATION;
      if (!isGrounded) {
        velY = Math.min(velY, -16);
      }
      gameAudio.slide(mutedRef.current);
    }

    function startRun() {
      gameAudio.unlock();
      resetRunState();
      runStateRef.current = 'PLAYING';
      setRunState('PLAYING');
      gameAudio.click(mutedRef.current);
    }

    function togglePause() {
      if (runStateRef.current === 'PLAYING') {
        runStateRef.current = 'PAUSED';
        setRunState('PAUSED');
      } else if (runStateRef.current === 'PAUSED') {
        runStateRef.current = 'PLAYING';
        setRunState('PLAYING');
      }
    }

    controlsApiRef.current = {
      moveLane,
      jump,
      slide,
      startRun,
      togglePause,
      applyQuality: () => handleResize(),
    };

    function handleResize() {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityRef.current === 'high' ? 2 : 1.5),
      );
      renderer.setSize(w, h, false);
    }

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);
    handleResize();

    // Keyboard input
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }
      if (e.repeat) return;

      const state = runStateRef.current;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        togglePause();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (state === 'GAME_OVER' || state === 'PAUSED') startRun();
        return;
      }
      if (state === 'MENU' || state === 'GAME_OVER') {
        if (e.key === ' ' || e.key === 'Enter') {
          startRun();
        }
        return;
      }
      if (state !== 'PLAYING') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') jump();
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') slide();
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });

    // Touch / swipe gestures on canvas
    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (runStateRef.current !== 'PLAYING') return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      const minDist = 28;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > minDist) moveLane(1);
        else if (dx < -minDist) moveLane(-1);
      } else {
        if (dy < -minDist) jump();
        else if (dy > minDist) slide();
      }
    };
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true });

    // Pre-compile shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Render loop with software-WebGL pacing guard
    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      const state = runStateRef.current;

      if (state === 'PLAYING') {
        // Accelerate smoothly up to exhilarating cap
        speed = Math.min(54, speed + dt * 0.65);
        distance += speed * dt;

        // Scroll road deck texture
        roadTex.offset.y -= speed * dt * 0.062;

        // Move skyline monoliths subtly for parallax speed
        for (let i = 0; i < towerCount; i++) {
          const td = towerData[i];
          td.z += speed * dt * 0.55;
          if (td.z > 20) td.z -= 140;
          _dummy.position.set(td.x, -14 + td.h / 2, td.z);
          _dummy.scale.set(td.w, td.h, td.d);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          towers.setMatrixAt(i, _dummy.matrix);
        }
        towers.instanceMatrix.needsUpdate = true;

        // Move gantry arches
        for (const arch of arches) {
          arch.position.z += speed * dt;
          if (arch.position.z > 14) {
            arch.position.z -= archSpacing * arches.length;
          }
        }

        // Smooth lane damping & banking tilt
        const desiredX = LANE_POSITIONS[targetLane];
        const prevX = currentX;
        currentX = THREE.MathUtils.damp(currentX, desiredX, 13, dt);
        const lateralVel = (currentX - prevX) / Math.max(dt, 0.001);

        // Jump physics
        if (!isGrounded || velY > 0) {
          velY -= GRAVITY * dt;
          currentY += velY * dt;
          if (currentY <= 0) {
            currentY = 0;
            velY = 0;
            isGrounded = true;
          }
        }

        // Slide animation
        let targetScaleY = 1;
        let targetBodyY = 0.56;
        if (slideTimer > 0) {
          slideTimer = Math.max(0, slideTimer - dt);
          targetScaleY = 0.48;
          targetBodyY = 0.3;
        }
        player.body.scale.y = THREE.MathUtils.damp(player.body.scale.y, targetScaleY, 16, dt);
        player.body.position.y = THREE.MathUtils.damp(player.body.position.y, targetBodyY, 16, dt);

        // Apply hover bob when cruising
        const bob = isGrounded && slideTimer <= 0 ? Math.sin(elapsed * 7.5) * 0.045 : 0;
        player.root.position.set(currentX, currentY + bob, 0);
        player.body.rotation.z = THREE.MathUtils.damp(
          player.body.rotation.z,
          THREE.MathUtils.clamp(-lateralVel * 0.04, -0.34, 0.34),
          14,
          dt,
        );
        player.body.rotation.x = THREE.MathUtils.damp(
          player.body.rotation.x,
          isGrounded ? 0 : velY * 0.018,
          10,
          dt,
        );

        // Contact shadow fades slightly with jump height
        const shadowScale = THREE.MathUtils.clamp(1 - currentY * 0.14, 0.52, 1);
        player.shadowPlane.position.y = 0.03 - (currentY + bob);
        player.shadowPlane.scale.setScalar(shadowScale);

        // Thruster pulse
        const thrustScale = 0.85 + Math.sin(elapsed * 32) * 0.22 + (speed - 26) * 0.014;
        player.thrusterLeft.scale.set(1, 1, thrustScale);
        player.thrusterRight.scale.set(1, 1, thrustScale);

        if (shieldActive) {
          player.shieldBubble.rotation.y += dt * 1.8;
          player.shieldBubble.rotation.x += dt * 0.9;
        }

        // Spawn obstacles & pickups
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWave();
          const minGap = Math.max(0.68, 1.38 - (speed - 26) * 0.022);
          spawnTimer = minGap + Math.random() * 0.32;
        }

        pickupTimer -= dt;
        if (pickupTimer <= 0) {
          spawnPickup();
          pickupTimer = 1.15 + Math.random() * 0.65;
        }

        // Update obstacles & collision checks
        const isSliding = slideTimer > 0.05;
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.z += speed * dt;
          if (obs.kind === 'sweeper') {
            obs.x = Math.sin(elapsed * 2.2 + obs.sweepPhase) * LANE_WIDTH;
          }
          obs.mesh.position.set(obs.x, 0, obs.z);

          if (!obs.hitChecked && obs.z > -1.35 && obs.z < 1.25) {
            const dx = Math.abs(currentX - obs.x);
            if (dx < 1.12) {
              let collided = false;
              if (obs.kind === 'barrier') {
                collided = currentY < 0.72;
              } else if (obs.kind === 'overhead') {
                collided = !isSliding || currentY > 0.45;
              } else {
                collided = currentY < 1.85;
              }

              if (collided) {
                obs.hitChecked = true;
                if (shieldActive) {
                  shieldActive = false;
                  player.shieldBubble.visible = false;
                  setHasShield(false);
                  shakeTime = 0.25;
                  shakeAmp = 0.26;
                  spawnBurst(currentX, currentY + 0.8, 0, mats.glowBlue);
                  gameAudio.shield(mutedRef.current);
                  scene.remove(obs.mesh);
                  obstacles.splice(i, 1);
                  continue;
                } else {
                  const finalScore = Math.floor(distance + bonusScore);
                  shakeTime = 0.36;
                  shakeAmp = 0.45;
                  spawnBurst(currentX, currentY + 0.9, 0, mats.glowDanger);
                  gameAudio.crash(mutedRef.current);
                  runStateRef.current = 'GAME_OVER';
                  setRunState('GAME_OVER');
                  setScore(finalScore);
                  onGameOverRef.current?.(finalScore);
                }
              }
            }
          }

          if (obs.z > DESPAWN_Z) {
            scene.remove(obs.mesh);
            obstacles.splice(i, 1);
          }
        }

        // Update pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pk = pickups[i];
          pk.z += speed * dt;
          pk.mesh.position.z = pk.z;
          pk.mesh.position.y = 1.12 + Math.sin(elapsed * 4.5 + i) * 0.12;
          pk.mesh.rotation.y += dt * 2.8;

          if (!pk.collected && pk.z > -1.35 && pk.z < 1.35) {
            const dx = Math.abs(currentX - LANE_POSITIONS[pk.lane]);
            const dy = Math.abs(currentY + 0.65 - pk.mesh.position.y);
            if (dx < 1.32 && dy < 1.45) {
              pk.collected = true;
              if (pk.kind === 'shield') {
                shieldActive = true;
                player.shieldBubble.visible = true;
                setHasShield(true);
                bonusScore += 50;
                spawnBurst(pk.mesh.position.x, pk.mesh.position.y, pk.z, mats.glowBlue);
                gameAudio.shield(mutedRef.current);
              } else {
                cellCount += 1;
                bonusScore += 25;
                spawnBurst(pk.mesh.position.x, pk.mesh.position.y, pk.z, mats.glowYellow);
                gameAudio.pickup(mutedRef.current, cellCount % 10);
              }
              scene.remove(pk.mesh);
              pickups.splice(i, 1);
              continue;
            }
          }

          if (pk.z > DESPAWN_Z) {
            scene.remove(pk.mesh);
            pickups.splice(i, 1);
          }
        }

        // Throttle React HUD updates for smooth performance
        if (now - lastHudUpdate > 90) {
          lastHudUpdate = now;
          const totalScore = Math.floor(distance + bonusScore);
          setScore(totalScore);
          setCells(cellCount);
          setSpeedKmh(Math.round(110 + (speed - 26) * 5.2));
          onScoreChangeRef.current?.(totalScore);
        }
      } else if (state === 'MENU') {
        // Gentle living idle showcase on the highway before player clicks Start
        roadTex.offset.y -= dt * 0.55;
        for (const arch of arches) {
          arch.position.z += 9 * dt;
          if (arch.position.z > 14) arch.position.z -= archSpacing * arches.length;
        }
        player.root.position.set(Math.sin(elapsed * 0.85) * 1.15, Math.sin(elapsed * 2.4) * 0.08, 0);
        player.body.rotation.z = Math.cos(elapsed * 0.85) * -0.1;
        player.thrusterLeft.scale.set(1, 1, 0.82 + Math.sin(elapsed * 18) * 0.14);
        player.thrusterRight.scale.set(1, 1, 0.82 + Math.sin(elapsed * 18) * 0.14);
      }

      // Update spark particle pool
      for (const p of sparkPool) {
        if (p.life > 0) {
          p.life -= dt;
          if (p.life <= 0) {
            p.mesh.visible = false;
          } else {
            p.vy -= 14 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.mesh.rotation.x += 5 * dt;
            p.mesh.rotation.y += 6 * dt;
            p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
          }
        }
      }

      // Dynamic chase camera FOV & damping
      const targetFov = state === 'PLAYING' ? 60 + (speed - 26) * 0.42 : 58;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
        camera.updateProjectionMatrix();
      }
      const targetCamX = state === 'PLAYING' ? currentX * 0.46 : Math.sin(elapsed * 0.4) * 1.4;
      const targetCamY = state === 'PLAYING' ? 4.35 + currentY * 0.25 : 4.25;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 6, dt);

      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        camera.position.x += (Math.random() - 0.5) * shakeAmp;
        camera.position.y += (Math.random() - 0.5) * shakeAmp;
      }

      camera.lookAt(camera.position.x * 0.35, 1.28, -14);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      clearEntities();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      roadTex.dispose();
      hazardTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#090C12] px-6 text-center">
        <p className="font-display text-xl font-bold text-[#F1F5F9]">3D Viewport Unavailable</p>
        <p className="mt-2 max-w-md text-sm text-[#94A3B8]">{webglError}</p>
        <p className="mt-3 text-xs text-[#64748B]">
          Try enabling hardware acceleration or play one of the lightweight 2D HTML5 games below.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B1220] select-none">
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Top unobtrusive solid/rgba HUD (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4">
        <div className="flex items-center gap-4 rounded-lg bg-[#090C12]/80 px-4 py-2 border border-white/10">
          <div>
            <div className="text-[11px] font-medium text-[#94A3B8]">Score</div>
            <div className="font-mono text-xl font-bold tabular-nums text-[#F8FAFC]">
              {score.toLocaleString()}
            </div>
          </div>
          <div className="h-7 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-medium text-[#94A3B8]">Cells</div>
            <div className="font-mono text-xl font-bold tabular-nums text-[#FACC15]">
              {cells}
            </div>
          </div>
          <div className="hidden sm:block h-7 w-px bg-white/10" aria-hidden="true" />
          <div className="hidden sm:block">
            <div className="text-[11px] font-medium text-[#94A3B8]">Speed</div>
            <div className="font-mono text-xl font-bold tabular-nums text-[#38BDF8]">
              {speedKmh} <span className="text-xs font-normal text-[#94A3B8]">km/h</span>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {hasShield && (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#0EA5E9]/20 px-3 py-2 text-xs font-semibold text-[#38BDF8] border border-[#38BDF8]/40">
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Shield</span>
            </div>
          )}
          {(runState === 'PLAYING' || runState === 'PAUSED') && (
            <button
              type="button"
              onClick={() => controlsApiRef.current?.togglePause()}
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090C12]/80 text-[#F1F5F9] border border-white/10 hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
              aria-label={runState === 'PAUSED' ? 'Resume game' : 'Pause game'}
            >
              {runState === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Compact bottom dock (quality switch + touch controls) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex items-center justify-between px-4">
        <div className="pointer-events-auto hidden md:flex items-center gap-1 rounded-lg bg-[#090C12]/80 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => setQuality('balanced')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              quality === 'balanced'
                ? 'bg-[#22C55E] text-[#052E16]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Balanced
          </button>
          <button
            type="button"
            onClick={() => setQuality('high')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              quality === 'high'
                ? 'bg-[#38BDF8] text-[#082F49]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            High Detail
          </button>
        </div>

        {/* Mobile / Touch steer buttons (only visible during active run on compact screens) */}
        {runState === 'PLAYING' && (
          <div className="pointer-events-auto flex w-full items-center justify-between gap-2 md:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => controlsApiRef.current?.moveLane(-1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-[#F8FAFC] border border-white/15 active:bg-[#22C55E]/30 cursor-pointer"
                aria-label="Move left"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => controlsApiRef.current?.moveLane(1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-[#F8FAFC] border border-white/15 active:bg-[#22C55E]/30 cursor-pointer"
                aria-label="Move right"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => controlsApiRef.current?.slide()}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-[#38BDF8] border border-white/15 active:bg-[#38BDF8]/30 cursor-pointer"
                aria-label="Slide"
              >
                <ArrowDown className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => controlsApiRef.current?.jump()}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-[#22C55E] border border-white/15 active:bg-[#22C55E]/30 cursor-pointer"
                aria-label="Jump"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}

        <div className="hidden md:flex items-center gap-2 rounded-lg bg-[#090C12]/80 px-3 py-1.5 text-xs text-[#94A3B8] border border-white/10">
          <span className="font-mono text-[#E2E8F0]">A / D</span>
          <span>Steer</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#E2E8F0]">W / Space</span>
          <span>Jump</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#E2E8F0]">S</span>
          <span>Slide</span>
        </div>
      </div>

      {/* Start Overlay */}
      {runState === 'MENU' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090C12]/62 px-6 text-center">
          <div className="max-w-md rounded-xl bg-[#0D131F]/95 px-8 py-7 border border-white/12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Neon Drift 3D
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Dodge energy pylons, leap amber barriers, slide under laser gates, and collect cells down the endless skyway.
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#94A3B8] tabular-nums">
              <span>Best Score: <strong className="font-mono text-[#FACC15]">{bestScore.toLocaleString()}</strong></span>
              <span aria-hidden="true">·</span>
              <span>3D WebGL</span>
            </div>
            <button
              type="button"
              onClick={() => controlsApiRef.current?.startRun()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-7 py-3 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              <span>Start Run</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {runState === 'PAUSED' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090C12]/72 px-6 text-center">
          <div className="rounded-xl bg-[#0D131F] px-8 py-6 border border-white/12">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Paused</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Current Score: <span className="font-mono text-[#F8FAFC] tabular-nums">{score.toLocaleString()}</span>
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => controlsApiRef.current?.togglePause()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => controlsApiRef.current?.startRun()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-[#F1F5F9] hover:bg-[#334155] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {runState === 'GAME_OVER' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090C12]/78 px-6 text-center">
          <div className="w-full max-w-sm rounded-xl bg-[#0D131F] px-8 py-7 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Run Complete</h2>
            <div className="mt-5 grid grid-cols-2 gap-4 text-center">
              <div className="rounded-lg bg-[#141C2B] p-3">
                <div className="text-xs text-[#94A3B8]">Score</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F8FAFC]">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg bg-[#141C2B] p-3">
                <div className="text-xs text-[#94A3B8]">Best</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                  {Math.max(bestScore, score).toLocaleString()}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Cells collected: <span className="font-mono text-[#38BDF8] tabular-nums">{cells}</span>
            </p>
            <button
              type="button"
              onClick={() => controlsApiRef.current?.startRun()}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-6 py-3 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Notice */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090C12]/90 px-6 text-center">
          <div>
            <p className="font-display text-xl font-bold text-[#F8FAFC]">Graphics Context Restoring</p>
            <p className="mt-2 text-sm text-[#94A3B8]">Waiting for the browser GPU context to recover.</p>
          </div>
        </div>
      )}
    </div>
  );
}
