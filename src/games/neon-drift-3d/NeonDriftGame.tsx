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
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { PlayableGameProps } from '../../types/game';
import {
  QUALITY_PRESETS,
  createAmbientDustField,
  createCinematicPipeline,
  createDirtTextureSet,
  createSoftParticleTexture,
  createSteelTextureSet,
  createSurfaceParticleEmitter,
  createWaterSystem,
  detectSoftwareGl,
  loadAudioVolume,
  loadGraphicsQuality,
  loadMotionBlurEnabled,
  saveAudioVolume,
  saveGraphicsQuality,
  saveMotionBlurEnabled,
  type GraphicsQuality,
} from '../shared/graphics';
import { SpatialAudioEngine, type SurfaceMaterialSound } from '../shared/spatialAudio';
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
import { createCityEnvironment } from './city';

type RunState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type ObstacleKind = 'pylon' | 'barrier' | 'overhead' | 'sweeper';
type ZoneKind = 'mitti' | 'paani';

interface ObstacleEntity {
  kind: ObstacleKind;
  lane: number;
  mesh: THREE.Group;
  x: number;
  z: number;
  sweepPhase: number;
  hitChecked: boolean;
  passedAudio: boolean;
}

interface PickupEntity {
  kind: 'cell' | 'shield';
  lane: number;
  mesh: THREE.Group;
  z: number;
  collected: boolean;
}

interface SurfaceZone {
  kind: ZoneKind;
  mesh: THREE.Mesh;
  z: number;
  length: number;
  audioCooldown: number;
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
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    loadGraphicsQuality(typeof window !== 'undefined' ? detectSoftwareGl() : false),
  );
  const [volume, setVolume] = useState<number>(() => loadAudioVolume());
  const [motionBlur, setMotionBlur] = useState<boolean>(() => loadMotionBlurEnabled());
  const [postFxActive, setPostFxActive] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced for the render loop without re-initializing WebGL
  const runStateRef = useRef<RunState>('MENU');
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);
  const qualityRef = useRef<GraphicsQuality>(quality);
  const motionBlurRef = useRef<boolean>(motionBlur);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);
  const controlsApiRef = useRef<{
    moveLane: (dir: -1 | 1) => void;
    jump: () => void;
    slide: () => void;
    startRun: () => void;
    togglePause: () => void;
    applyQuality: () => void;
    syncAudio: () => void;
  } | null>(null);

  useEffect(() => {
    runStateRef.current = runState;
  }, [runState]);

  useEffect(() => {
    mutedRef.current = muted;
    controlsApiRef.current?.syncAudio();
  }, [muted]);

  useEffect(() => {
    volumeRef.current = volume;
    saveAudioVolume(volume);
    controlsApiRef.current?.syncAudio();
  }, [volume]);

  useEffect(() => {
    qualityRef.current = quality;
    saveGraphicsQuality(quality);
    controlsApiRef.current?.applyQuality();
  }, [quality]);

  useEffect(() => {
    motionBlurRef.current = motionBlur;
    saveMotionBlurEnabled(motionBlur);
    controlsApiRef.current?.applyQuality();
  }, [motionBlur]);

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
    const audio = new SpatialAudioEngine(volumeRef.current, mutedRef.current);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      audio.dispose();
      setWebglError('WebGL is unavailable on this browser or device.');
      return;
    }

    const initialPreset = QUALITY_PRESETS[qualityRef.current];
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, initialPreset.pixelRatioCap),
    );
    renderer.shadowMap.enabled = !isSoftwareGl && initialPreset.shadowsEnabled;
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

    // Scene & horizon-matched atmospheric fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x08101c);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x08101c, 0.0112);

    const camera = new THREE.PerspectiveCamera(
      64,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      240,
    );
    camera.position.set(0, 3.15, 8.2);
    camera.lookAt(0, 2.05, -16);

    // Studio environment reflections for steel, water & clearcoat canopy
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Dynamic lighting rig (balanced warm key + cool sky/ground hemi + subtle electric rim + soft engine point light)
    const hemi = new THREE.HemisphereLight(0x88b8e6, 0x32251a, 0.66);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf3dfc2, 1.48);
    keyLight.position.set(12, 20, 12);
    keyLight.castShadow = !isSoftwareGl && initialPreset.shadowsEnabled;
    keyLight.shadow.mapSize.set(
      Math.max(512, initialPreset.shadowMapSize || 1024),
      Math.max(512, initialPreset.shadowMapSize || 1024),
    );
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 64;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    rimLight.position.set(-10, 9, -22);
    scene.add(rimLight);

    const engineLight = new THREE.PointLight(0x38bdf8, 1.55, 8.5, 2);
    engineLight.position.set(0, 0.85, 1.8);
    scene.add(engineLight);

    // Procedural textures & realistic PBR material sets: STEEL, MITTI (dirt), PAANI (water)
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const roadTex = createRoadTexture(maxAniso);
    const hazardTex = createHazardStripeTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const steelTex = createSteelTextureSet(maxAniso, 1, 6);
    const dirtTex = createDirtTextureSet(maxAniso, 2, 26);
    const waterSys = createWaterSystem(maxAniso, 0x0b5070, 0.92, 6, 18);
    const particleTex = createSoftParticleTexture();
    const mats = createSharedMaterials(hazardTex, shadowTex, steelTex);

    // Endless highway deck
    const roadGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 160);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.68,
      metalness: 0.2,
      envMapIntensity: initialPreset.envMapIntensity * 0.62,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -56);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Brushed STEEL structural guard rails along highway edge
    const railGeo = new THREE.BoxGeometry(0.46, 0.58, 160);
    const railL = new THREE.Mesh(railGeo, mats.hullSlate);
    railL.position.set(-TRACK_WIDTH / 2 - 0.23, 0.29, -56);
    railL.receiveShadow = true;
    scene.add(railL);
    const railR = new THREE.Mesh(railGeo, mats.hullSlate);
    railR.position.set(TRACK_WIDTH / 2 + 0.23, 0.29, -56);
    railR.receiveShadow = true;
    scene.add(railR);

    const railCapGeo = new THREE.BoxGeometry(0.56, 0.08, 160);
    const railCapL = new THREE.Mesh(railCapGeo, mats.metalTrim);
    railCapL.position.set(-TRACK_WIDTH / 2 - 0.23, 0.61, -56);
    scene.add(railCapL);
    const railCapR = new THREE.Mesh(railCapGeo, mats.metalTrim);
    railCapR.position.set(TRACK_WIDTH / 2 + 0.23, 0.61, -56);
    scene.add(railCapR);

    const stripGeo = new THREE.BoxGeometry(0.12, 0.12, 160);
    const stripL = new THREE.Mesh(stripGeo, mats.glowGreen);
    stripL.position.set(-TRACK_WIDTH / 2 + 0.03, 0.58, -56);
    scene.add(stripL);
    const stripR = new THREE.Mesh(stripGeo, mats.glowBlue);
    stripR.position.set(TRACK_WIDTH / 2 - 0.03, 0.58, -56);
    scene.add(stripR);

    // MITTI (Dirt) flanking embankments bordering both sides of the elevated skyway
    const dirtShoulderMat = new THREE.MeshStandardMaterial({
      color: 0x9c7958,
      map: dirtTex.map,
      roughnessMap: dirtTex.roughnessMap,
      bumpMap: dirtTex.bumpMap,
      bumpScale: 0.12,
      roughness: 0.94,
      metalness: 0.04,
      envMapIntensity: 0.35,
    });
    const embankmentGeo = new THREE.BoxGeometry(7.2, 1.4, 175);
    const bankL = new THREE.Mesh(embankmentGeo, dirtShoulderMat);
    bankL.position.set(-TRACK_WIDTH / 2 - 4.05, -0.78, -56);
    bankL.receiveShadow = true;
    scene.add(bankL);
    const bankR = new THREE.Mesh(embankmentGeo, dirtShoulderMat);
    bankR.position.set(TRACK_WIDTH / 2 + 4.05, -0.78, -56);
    bankR.receiveShadow = true;
    scene.add(bankR);

    // PAANI (Water) animated reflective basins stretching beneath & beyond the skyway embankments
    const waterGeo = new THREE.PlaneGeometry(340, 260, 24, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterPlane = new THREE.Mesh(waterGeo, waterSys.material);
    waterPlane.position.set(0, -1.65, -75);
    waterPlane.receiveShadow = true;
    scene.add(waterPlane);

    // Rolling interactive track surface zones (MITTI dirt strips & PAANI shallow water crossings)
    const dirtZoneMat = new THREE.MeshStandardMaterial({
      color: 0x8f6b47,
      map: dirtTex.map,
      roughnessMap: dirtTex.roughnessMap,
      bumpMap: dirtTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.95,
      metalness: 0.03,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const waterZoneMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: waterSys.map,
      bumpMap: waterSys.bumpMap,
      bumpScale: 0.14,
      metalness: 0.1,
      roughness: 0.28,
      clearcoat: 0.32,
      clearcoatRoughness: 0.24,
      transparent: true,
      opacity: 0.66,
      envMapIntensity: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const surfaceZones: SurfaceZone[] = [];
    const zoneSpacing = 38;
    for (let i = 0; i < 4; i++) {
      const kind: ZoneKind = i % 2 === 0 ? 'mitti' : 'paani';
      const length = kind === 'mitti' ? 14 : 12;
      const geo = new THREE.PlaneGeometry(TRACK_WIDTH - 0.5, length);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, kind === 'mitti' ? dirtZoneMat : waterZoneMat);
      const z = -22 - i * zoneSpacing;
      mesh.position.set(0, 0.015, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      surfaceZones.push({ kind, mesh, z, length, audioCooldown: 0 });
    }

    // Procedural PBR futuristic night city skyscrapers + distant skyline silhouettes
    const city = createCityEnvironment(TRACK_WIDTH, maxAniso, initialPreset);
    scene.add(city.group);

    // Repeating overhead brushed-STEEL gantry arches with toggleable volumetric light shafts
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

    // Atmospheric dust + MITTI dirt plume + PAANI water spray emitters
    const ambientDust = createAmbientDustField(220, particleTex, 18, 0.4, 8.5, 110, 0xcbe8ff, 0.22, 0.3);
    scene.add(ambientDust.points);

    const dirtEmitter = createSurfaceParticleEmitter(140, particleTex, 0xc4a47c, 0.56, 0.52, false);
    scene.add(dirtEmitter.points);

    const waterEmitter = createSurfaceParticleEmitter(140, particleTex, 0xb8f0ff, 0.34, 0.65, true);
    scene.add(waterEmitter.points);

    // Pooled spark particles for steel impacts & pickups
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const sparkPool: SparkParticle[] = [];
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? mats.glowYellow : mats.glowBlue);
      mesh.visible = false;
      scene.add(mesh);
      sparkPool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }

    // Post-processing pipeline (auto-skips on LOW or software WebGL)
    const pipeline = createCinematicPipeline(
      renderer,
      scene,
      camera,
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
      qualityRef.current,
      motionBlurRef.current,
      isSoftwareGl,
    );
    setPostFxActive(pipeline.isPostProcessingActive());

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
    let prevSpeed = 26;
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
    let currentSurface: SurfaceMaterialSound | null = null;
    let dustEmitTimer = 0;
    let camRoll = 0;

    function applyQualitySettings() {
      if (disposed || !container) return;
      const preset = QUALITY_PRESETS[qualityRef.current];
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      // Shadow scaling
      const useShadows = !isSoftwareGl && preset.shadowsEnabled;
      renderer.shadowMap.enabled = useShadows;
      keyLight.castShadow = useShadows;
      if (useShadows && preset.shadowMapSize > 0) {
        if (keyLight.shadow.mapSize.x !== preset.shadowMapSize) {
          keyLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
          keyLight.shadow.map?.dispose();
          keyLight.shadow.map = null;
        }
      }

      // Env map & volumetric shafts
      roadMat.envMapIntensity = preset.envMapIntensity * 0.62;
      city.applyQuality(preset, maxAniso);
      mats.metalTrim.envMapIntensity = preset.envMapIntensity * 0.82;
      mats.canopyGlass.envMapIntensity = preset.envMapIntensity * 0.85;
      waterZoneMat.envMapIntensity = preset.envMapIntensity * 0.3;

      for (const arch of arches) {
        arch.traverse((obj) => {
          if (obj.userData.isShaft) obj.visible = preset.volumetricShafts;
        });
      }

      // Anisotropy cap
      const anisoCap = Math.min(maxAniso, preset.anisotropyCap);
      roadTex.anisotropy = anisoCap;
      steelTex.map.anisotropy = anisoCap;
      dirtTex.map.anisotropy = anisoCap;
      waterSys.map.anisotropy = anisoCap;

      // Post-processing
      const activeFx = pipeline.configure(qualityRef.current, motionBlurRef.current, isSoftwareGl);
      pipeline.resize(w, h, dpr);
      setPostFxActive(activeFx);
    }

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
      dirtEmitter.clear();
      waterEmitter.clear();
    }

    function spawnWave() {
      const lanes = [0, 1, 2];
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
          passedAudio: false,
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
      prevSpeed = 27;
      distance = 0;
      bonusScore = 0;
      cellCount = 0;
      spawnTimer = 0.7;
      pickupTimer = 0.6;
      shakeTime = 0;
      currentSurface = null;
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
        audio.switchLane(LANE_POSITIONS[next] * 0.45);
        // Subtle drift kick on steel/dirt edge
        if (isGrounded && (next === 0 || next === 2)) {
          const edgeX = LANE_POSITIONS[next] + (next === 0 ? -0.9 : 0.9);
          for (let i = 0; i < 4; i++) {
            dirtEmitter.emit(
              edgeX,
              0.12,
              0.8,
              (Math.random() - 0.5) * 2.5,
              0.8 + Math.random() * 1.4,
              speed * 0.25,
              0.42,
            );
          }
          shakeTime = Math.max(shakeTime, 0.08);
          shakeAmp = Math.max(shakeAmp, 0.05);
        }
      }
    }

    function jump() {
      if (runStateRef.current !== 'PLAYING') return;
      if (isGrounded || currentY < 0.16) {
        velY = JUMP_VELOCITY;
        isGrounded = false;
        slideTimer = 0;
        audio.jump();
      }
    }

    function slide() {
      if (runStateRef.current !== 'PLAYING') return;
      slideTimer = SLIDE_DURATION;
      if (!isGrounded) {
        velY = Math.min(velY, -16);
      }
      audio.slide();
    }

    function startRun() {
      audio.unlock();
      resetRunState();
      runStateRef.current = 'PLAYING';
      setRunState('PLAYING');
      audio.click();
    }

    function togglePause() {
      if (runStateRef.current === 'PLAYING') {
        runStateRef.current = 'PAUSED';
        setRunState('PAUSED');
        audio.updateEngine(0, false, false);
      } else if (runStateRef.current === 'PAUSED') {
        runStateRef.current = 'PLAYING';
        setRunState('PLAYING');
      }
    }

    function syncAudio() {
      audio.setMuted(mutedRef.current);
      audio.setVolume(volumeRef.current);
    }

    controlsApiRef.current = {
      moveLane,
      jump,
      slide,
      startRun,
      togglePause,
      applyQuality: applyQualitySettings,
      syncAudio,
    };

    function handleResize() {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const dpr = isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, QUALITY_PRESETS[qualityRef.current].pixelRatioCap);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      pipeline.resize(w, h, dpr);
      pipeline.render();
    }

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);
    applyQualitySettings();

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

      const q = qualityRef.current;
      const preset = QUALITY_PRESETS[q];
      const state = runStateRef.current;
      const activeWorldSpeed = state === 'PLAYING' ? speed : state === 'MENU' ? 9 : 0;

      // Update animated PAANI water ripples
      waterSys.update(elapsed, activeWorldSpeed * dt * 0.06, q);

      if (state === 'PLAYING') {
        prevSpeed = speed;
        speed = Math.min(54, speed + dt * 0.65);
        distance += speed * dt;

        // Scroll road & MITTI embankment dirt textures
        const roadScroll = speed * dt * 0.062;
        roadTex.offset.y -= roadScroll;
        dirtTex.map.offset.y -= roadScroll * 1.1;
        dirtTex.roughnessMap.offset.y = dirtTex.map.offset.y;
        dirtTex.bumpMap.offset.y = dirtTex.map.offset.y;

        // Scroll interactive MITTI & PAANI track zones
        let hitZone: ZoneKind | null = null;
        for (const z of surfaceZones) {
          z.z += speed * dt;
          z.audioCooldown = Math.max(0, z.audioCooldown - dt);
          if (z.z > DESPAWN_Z + z.length) {
            z.z -= zoneSpacing * surfaceZones.length;
          }
          z.mesh.position.z = z.z;
          if (isGrounded && Math.abs(z.z) < z.length * 0.5 + 1.0) {
            hitZone = z.kind;
            if (z.audioCooldown <= 0) {
              z.audioCooldown = 0.24;
              audio.playMaterial(z.kind, 0.52, currentX * 0.25);
            }
          }
        }
        currentSurface = hitZone;

        // Scroll futuristic city skyscrapers & distant skyline parallax
        city.update(dt, speed);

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

        // Jump physics + landing dust/splash feedback
        if (!isGrounded || velY > 0) {
          velY -= GRAVITY * dt;
          currentY += velY * dt;
          if (currentY <= 0) {
            currentY = 0;
            velY = 0;
            isGrounded = true;
            const landMat: SurfaceMaterialSound = currentSurface ?? 'mitti';
            audio.playMaterial(landMat, 0.72, currentX * 0.2);
            const emitter = landMat === 'paani' ? waterEmitter : dirtEmitter;
            for (let i = 0; i < (q === 'low' ? 4 : 9); i++) {
              emitter.emit(
                currentX + (Math.random() - 0.5) * 1.4,
                0.15,
                0.4 + Math.random() * 0.6,
                (Math.random() - 0.5) * 4.5,
                1.4 + Math.random() * 2.2,
                speed * 0.22,
                0.45,
              );
            }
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

        // Hover bob
        const bob = isGrounded && slideTimer <= 0 ? Math.sin(elapsed * 7.5) * 0.045 : 0;
        player.root.position.set(currentX, currentY + bob, 0);
        player.body.rotation.z = THREE.MathUtils.damp(
          player.body.rotation.z,
          THREE.MathUtils.clamp(-lateralVel * 0.042, -0.34, 0.34),
          14,
          dt,
        );
        player.body.rotation.x = THREE.MathUtils.damp(
          player.body.rotation.x,
          isGrounded ? 0 : velY * 0.018,
          10,
          dt,
        );

        // Emit surface interaction particles (MITTI dust plumes / PAANI water spray)
        dustEmitTimer -= dt;
        if (isGrounded && dustEmitTimer <= 0) {
          dustEmitTimer = q === 'low' ? 0.09 : q === 'medium' ? 0.045 : 0.028;
          if (currentSurface === 'paani') {
            waterEmitter.emit(
              currentX - 0.72 + (Math.random() - 0.5) * 0.35,
              0.12,
              1.1,
              -1.4 - Math.random() * 1.4,
              1.6 + Math.random() * 2.1,
              speed * 0.32,
              0.42,
            );
            waterEmitter.emit(
              currentX + 0.72 + (Math.random() - 0.5) * 0.35,
              0.12,
              1.1,
              1.4 + Math.random() * 1.4,
              1.6 + Math.random() * 2.1,
              speed * 0.32,
              0.42,
            );
          } else if (currentSurface === 'mitti' || Math.abs(lateralVel) > 2.2) {
            const side = Math.random() < 0.5 ? -0.82 : 0.82;
            dirtEmitter.emit(
              currentX + side,
              0.14,
              1.15,
              side * (0.8 + Math.random() * 1.2),
              0.8 + Math.random() * 1.3,
              speed * 0.25,
              0.55,
            );
          }
        }

        // Dynamic rear engine glow light follows craft
        engineLight.position.set(currentX, currentY + 0.85, 1.85);
        engineLight.intensity = 1.35 + (speed - 26) * 0.025 + Math.sin(elapsed * 26) * 0.15;

        // Contact shadow fades with jump height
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

        // Update obstacles, 3D spatial pass-by audio & collision checks
        const isSliding = slideTimer > 0.05;
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.z += speed * dt;
          if (obs.kind === 'sweeper') {
            obs.x = Math.sin(elapsed * 2.2 + obs.sweepPhase) * LANE_WIDTH;
          }
          obs.mesh.position.set(obs.x, 0, obs.z);

          if (!obs.passedAudio && obs.z > -3.2) {
            obs.passedAudio = true;
            const relX = obs.x - currentX;
            if (Math.abs(relX) < 5.2) {
              audio.playPassBy(relX, speed / 34);
            }
          }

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
                  shakeAmp = 0.24 * preset.shakeScale;
                  spawnBurst(currentX, currentY + 0.8, 0, mats.glowBlue);
                  audio.shield();
                  audio.playMaterial('steel', 0.6, currentX * 0.2);
                  scene.remove(obs.mesh);
                  obstacles.splice(i, 1);
                  continue;
                } else {
                  const finalScore = Math.floor(distance + bonusScore);
                  shakeTime = 0.36;
                  shakeAmp = 0.4 * preset.shakeScale;
                  spawnBurst(currentX, currentY + 0.9, 0, mats.glowDanger);
                  audio.crash(true);
                  audio.updateEngine(0, false, false);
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
                audio.shield();
              } else {
                cellCount += 1;
                bonusScore += 25;
                spawnBurst(pk.mesh.position.x, pk.mesh.position.y, pk.z, mats.glowYellow);
                audio.pickup(cellCount % 10, pk.mesh.position.x - currentX);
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

        // Modulate spatial engine audio
        audio.updateEngine((speed - 24) / 30, speed > 44, true, currentSurface);
        audio.updateListener(currentX, 2.2, 4.0);

        // Throttle React HUD updates
        if (now - lastHudUpdate > 90) {
          lastHudUpdate = now;
          const totalScore = Math.floor(distance + bonusScore);
          setScore(totalScore);
          setCells(cellCount);
          setSpeedKmh(Math.round(110 + (speed - 26) * 5.2));
          onScoreChangeRef.current?.(totalScore);
        }
      } else if (state === 'MENU') {
        roadTex.offset.y -= dt * 0.55;
        dirtTex.map.offset.y -= dt * 0.6;
        dirtTex.roughnessMap.offset.y = dirtTex.map.offset.y;
        dirtTex.bumpMap.offset.y = dirtTex.map.offset.y;
        for (const z of surfaceZones) {
          z.z += 9 * dt;
          if (z.z > DESPAWN_Z + z.length) z.z -= zoneSpacing * surfaceZones.length;
          z.mesh.position.z = z.z;
        }
        city.update(dt, 9);
        for (const arch of arches) {
          arch.position.z += 9 * dt;
          if (arch.position.z > 14) arch.position.z -= archSpacing * arches.length;
        }
        const idleX = Math.sin(elapsed * 0.85) * 1.15;
        player.root.position.set(idleX, Math.sin(elapsed * 2.4) * 0.08, 0);
        player.body.rotation.z = Math.cos(elapsed * 0.85) * -0.1;
        player.thrusterLeft.scale.set(1, 1, 0.82 + Math.sin(elapsed * 18) * 0.14);
        player.thrusterRight.scale.set(1, 1, 0.82 + Math.sin(elapsed * 18) * 0.14);
        engineLight.position.set(idleX, 0.85, 1.85);
        audio.updateEngine(0, false, false);
      } else {
        audio.updateEngine(0, false, false);
      }

      // Update particle emitters scaled by quality preset
      ambientDust.update(dt, activeWorldSpeed, preset.ambientDustCount);
      dirtEmitter.update(dt, 4.5, preset.surfaceParticleCount);
      waterEmitter.update(dt, 11, preset.surfaceParticleCount);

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

      // Refined cinematic chase camera: lower vantage showcasing city canyon while keeping road & obstacles clear
      const accelKick = state === 'PLAYING' ? Math.min(0.65, (speed - prevSpeed) * 2.5) : 0;
      const targetFov =
        state === 'PLAYING'
          ? 64 + (speed - 26) * 0.34 * preset.fovKickScale
          : 62;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
        camera.updateProjectionMatrix();
      }

      const targetCamX = state === 'PLAYING' ? currentX * 0.42 : Math.sin(elapsed * 0.38) * 1.25;
      const targetCamY = state === 'PLAYING' ? 3.15 + currentY * 0.22 : 3.05;
      const targetCamZ = state === 'PLAYING' ? 8.2 + accelKick * 0.8 + (speed - 26) * 0.028 : 8.4;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, dt);

      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        camera.position.x += (Math.random() - 0.5) * shakeAmp;
        camera.position.y += (Math.random() - 0.5) * shakeAmp * 0.7;
      }

      const lookY = state === 'PLAYING' ? 2.05 + currentY * 0.08 : 2.25;
      camera.lookAt(camera.position.x * 0.34, lookY, -16);
      const targetRoll = state === 'PLAYING' ? -player.body.rotation.z * 0.14 : 0;
      camRoll = THREE.MathUtils.damp(camRoll, targetRoll, 7, dt);
      camera.rotation.z += camRoll;

      pipeline.render();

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
      scene.remove(city.group);
      city.dispose();
      audio.dispose();
      pipeline.dispose();
      ambientDust.dispose();
      dirtEmitter.dispose();
      waterEmitter.dispose();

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
      steelTex.dispose();
      dirtTex.dispose();
      waterSys.dispose();
      particleTex.dispose();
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

  const presetInfo = QUALITY_PRESETS[quality];

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#0C1626] select-none"
      data-quality={quality}
      data-shadows={presetInfo.shadowsEnabled ? 'on' : 'off'}
      data-postfx={postFxActive ? 'on' : 'off'}
      data-particles={presetInfo.ambientDustCount}
    >
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Top unobtrusive solid/rgba HUD (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3 sm:p-4 gap-2">
        <div className="flex items-center gap-3 sm:gap-4 rounded-lg bg-[#090C12]/82 px-3 sm:px-4 py-2 border border-white/10">
          <div>
            <div className="text-[11px] font-medium text-[#94A3B8]">Score</div>
            <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[#F8FAFC]">
              {score.toLocaleString()}
            </div>
          </div>
          <div className="h-7 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-medium text-[#94A3B8]">Cells</div>
            <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[#FACC15]">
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
              <span className="hidden sm:inline">Shield</span>
            </div>
          )}
          {(runState === 'PLAYING' || runState === 'PAUSED') && (
            <button
              type="button"
              onClick={() => controlsApiRef.current?.togglePause()}
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090C12]/82 text-[#F1F5F9] border border-white/10 hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
              aria-label={runState === 'PAUSED' ? 'Resume game' : 'Pause game'}
            >
              {runState === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Compact bottom dock (3-mode quality switch, volume slider, optional motion blur + touch controls) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col gap-2 px-3 sm:px-4">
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <div
              className="flex items-center gap-0.5 rounded-lg bg-[#090C12]/82 p-1 border border-white/10"
              role="group"
              aria-label="Graphics quality"
            >
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setQuality(mode)}
                  aria-pressed={quality === mode}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    quality === mode
                      ? mode === 'low'
                        ? 'bg-[#64748B] text-[#F8FAFC]'
                        : mode === 'medium'
                          ? 'bg-[#22C55E] text-[#052E16]'
                          : 'bg-[#38BDF8] text-[#082F49]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {QUALITY_PRESETS[mode].label}
                </button>
              ))}
            </div>

            {quality === 'high' && (
              <button
                type="button"
                onClick={() => setMotionBlur((v) => !v)}
                aria-pressed={motionBlur}
                className={`hidden sm:inline-flex px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  motionBlur
                    ? 'bg-[#0EA5E9]/25 text-[#7DD3FC] border-[#38BDF8]/50'
                    : 'bg-[#090C12]/82 text-[#94A3B8] border-white/10 hover:text-[#F8FAFC]'
                }`}
              >
                Motion Blur
              </button>
            )}

            <div className="flex items-center gap-1.5 rounded-lg bg-[#090C12]/82 px-2.5 py-1 border border-white/10">
              {muted || volume <= 0.01 ? (
                <VolumeX className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              )}
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Audio volume"
                className="w-16 sm:w-20 accent-[#38BDF8] cursor-pointer"
              />
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 rounded-lg bg-[#090C12]/82 px-3 py-1.5 text-xs text-[#94A3B8] border border-white/10">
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
      </div>

      {/* Start Overlay */}
      {runState === 'MENU' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090C12]/62 px-6 text-center">
          <div className="max-w-md rounded-xl bg-[#0D131F]/95 px-8 py-7 border border-white/12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Neon Drift 3D
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Dodge steel pylons, leap amber barriers, slide under laser gates, and collect cells down the endless skyway.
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
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#090C12]/90 px-6 text-center">
          <div>
            <p className="font-display text-xl font-bold text-[#F8FAFC]">Graphics Context Restoring</p>
            <p className="mt-2 text-sm text-[#94A3B8]">Waiting for the browser GPU context to recover.</p>
          </div>
        </div>
      )}
    </div>
  );
}
