import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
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
import { createContactShadowTexture } from '../neon-drift-3d/textures';
import {
  createCarModel,
  createHighwayGantry,
  createHighwayLampPair,
  createTurboMaterials,
  createTurboRoadTexture,
  type CarMeshParts,
} from './scene';

type State = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type ZoneKind = 'mitti' | 'paani';

interface TrafficCar3D {
  lane: number;
  y: number; // matches original 2D simulation coordinate system (-90 .. H+100)
  speedOffset: number;
  color: string;
  passed: boolean;
  passedAudio: boolean;
  model: CarMeshParts;
}

interface NitroCell3D {
  lane: number;
  y: number;
  taken: boolean;
  mesh: THREE.Group;
}

interface SurfaceZone {
  kind: ZoneKind;
  mesh: THREE.Mesh;
  z: number;
  length: number;
  laneSpan: number;
  xCenter: number;
  audioCooldown: number;
}

const LANE_COUNT = 4;
const SIM_H = 640;
const SIM_PLAYER_Y = SIM_H - 115; // 525
const ROAD_WIDTH_3D = 12.2;
const LANE_W_3D = ROAD_WIDTH_3D / LANE_COUNT;
const Z_SCALE = 0.125; // maps 2D sim vertical distance smoothly into 3D highway meters

function simLaneToX(lane: number): number {
  return -ROAD_WIDTH_3D / 2 + LANE_W_3D * (lane + 0.5);
}

function simYToZ(simY: number): number {
  // Player at SIM_PLAYER_Y sits at z = 0; oncoming traffic at y = -90 starts at z = -77
  return (simY - SIM_PLAYER_Y) * Z_SCALE;
}

export default function TurboApexGame({
  onScoreChange,
  onGameOver,
  bestScore,
  muted,
}: PlayableGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useFallback2D, setUseFallback2D] = useState(false);
  const [state, setState] = useState<State>('MENU');
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(120);
  const [nitro, setNitro] = useState(60);
  const [nearMisses, setNearMisses] = useState(0);
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    loadGraphicsQuality(typeof window !== 'undefined' ? detectSoftwareGl() : false),
  );
  const [volume, setVolume] = useState<number>(() => loadAudioVolume());
  const [motionBlur, setMotionBlur] = useState<boolean>(() => loadMotionBlurEnabled());
  const [postFxActive, setPostFxActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef<State>('MENU');
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);
  const qualityRef = useRef<GraphicsQuality>(quality);
  const motionBlurRef = useRef<boolean>(motionBlur);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameOverRef = useRef(onGameOver);

  const apiRef = useRef<{
    steer: (d: -1 | 1) => void;
    boost: (on: boolean) => void;
    start: () => void;
    togglePause: () => void;
    applyQuality?: () => void;
    syncAudio?: () => void;
  } | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mutedRef.current = muted;
    apiRef.current?.syncAudio?.();
  }, [muted]);

  useEffect(() => {
    volumeRef.current = volume;
    saveAudioVolume(volume);
    apiRef.current?.syncAudio?.();
  }, [volume]);

  useEffect(() => {
    qualityRef.current = quality;
    saveGraphicsQuality(quality);
    apiRef.current?.applyQuality?.();
  }, [quality]);

  useEffect(() => {
    motionBlurRef.current = motionBlur;
    saveMotionBlurEnabled(motionBlur);
    apiRef.current?.applyQuality?.();
  }, [motionBlur]);

  useEffect(() => {
    onScoreChangeRef.current = onScoreChange;
  }, [onScoreChange]);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  // Primary Three.js WebGL 3D Highway Renderer
  useEffect(() => {
    if (useFallback2D) return;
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
      setUseFallback2D(true);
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

    // Dusk coastal highway scene & horizon-matched fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0d192b);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x0d192b, 0.0115);

    const camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      210,
    );
    camera.position.set(0, 5.2, 10.6);
    camera.lookAt(0, 1.1, -18);

    // Environment reflections for steel, car paint clearcoat & water
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Dynamic lighting rig (balanced warm dusk key + cool sky hemi + subtle rim + controlled exhaust light)
    const hemi = new THREE.HemisphereLight(0x88b4eb, 0x4b3827, 0.7);
    scene.add(hemi);

    const sunKey = new THREE.DirectionalLight(0xf2d3a8, 1.52);
    sunKey.position.set(18, 22, 10);
    sunKey.castShadow = !isSoftwareGl && initialPreset.shadowsEnabled;
    sunKey.shadow.mapSize.set(
      Math.max(512, initialPreset.shadowMapSize || 1024),
      Math.max(512, initialPreset.shadowMapSize || 1024),
    );
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 75;
    sunKey.shadow.camera.left = -16;
    sunKey.shadow.camera.right = 16;
    sunKey.shadow.camera.top = 24;
    sunKey.shadow.camera.bottom = -24;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    scene.add(sunKey);

    const coolRim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    coolRim.position.set(-14, 10, -24);
    scene.add(coolRim);

    const exhaustLight = new THREE.PointLight(0x38bdf8, 1.15, 8.5, 2);
    exhaustLight.position.set(0, 0.9, 2.6);
    scene.add(exhaustLight);

    // Procedural PBR textures & materials (STEEL, MITTI dirt, PAANI water)
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const roadTex = createTurboRoadTexture(maxAniso);
    const steelTex = createSteelTextureSet(maxAniso, 1, 6);
    const dirtTex = createDirtTextureSet(maxAniso, 2, 28);
    const waterSys = createWaterSystem(maxAniso, 0x0b587a, 0.94, 7, 22);
    const shadowTex = createContactShadowTexture();
    const particleTex = createSoftParticleTexture();
    const mats = createTurboMaterials(steelTex, shadowTex);

    // 4-lane asphalt highway
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH_3D, 210);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.74,
      metalness: 0.16,
      envMapIntensity: initialPreset.envMapIntensity * 0.55,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -76);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Brushed STEEL guardrails along both sides
    const railGeo = new THREE.BoxGeometry(0.42, 0.65, 210);
    const railL = new THREE.Mesh(railGeo, mats.steel);
    railL.position.set(-ROAD_WIDTH_3D / 2 - 0.35, 0.35, -76);
    railL.castShadow = true;
    railL.receiveShadow = true;
    scene.add(railL);
    const railR = new THREE.Mesh(railGeo, mats.steel);
    railR.position.set(ROAD_WIDTH_3D / 2 + 0.35, 0.35, -76);
    railR.castShadow = true;
    railR.receiveShadow = true;
    scene.add(railR);

    // MITTI (Dirt) wide compacted soil shoulders bordering both highway sides
    const dirtShoulderMat = new THREE.MeshStandardMaterial({
      color: 0xa47d58,
      map: dirtTex.map,
      roughnessMap: dirtTex.roughnessMap,
      bumpMap: dirtTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.95,
      metalness: 0.04,
      envMapIntensity: 0.32,
    });
    const shoulderGeo = new THREE.BoxGeometry(9.5, 0.9, 220);
    const shoulderL = new THREE.Mesh(shoulderGeo, dirtShoulderMat);
    shoulderL.position.set(-ROAD_WIDTH_3D / 2 - 5.3, -0.48, -76);
    shoulderL.receiveShadow = true;
    scene.add(shoulderL);
    const shoulderR = new THREE.Mesh(shoulderGeo, dirtShoulderMat);
    shoulderR.position.set(ROAD_WIDTH_3D / 2 + 5.3, -0.48, -76);
    shoulderR.receiveShadow = true;
    scene.add(shoulderR);

    // PAANI (Water) reflective animated coastal bay stretching beyond the dirt embankments
    const waterGeo = new THREE.PlaneGeometry(360, 280, 24, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterPlane = new THREE.Mesh(waterGeo, waterSys.material);
    waterPlane.position.set(0, -1.05, -80);
    waterPlane.receiveShadow = true;
    scene.add(waterPlane);

    // Interactive on-road MITTI (dirt) dust patches & PAANI (water) puddle zones
    const dirtPatchMat = new THREE.MeshStandardMaterial({
      color: 0x99724a,
      map: dirtTex.map,
      roughnessMap: dirtTex.roughnessMap,
      bumpMap: dirtTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.95,
      metalness: 0.02,
      transparent: true,
      opacity: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const puddleMat = new THREE.MeshPhysicalMaterial({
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
      envMapIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const zones: SurfaceZone[] = [];
    const zoneSpacing = 44;
    for (let i = 0; i < 4; i++) {
      const kind: ZoneKind = i % 2 === 0 ? 'mitti' : 'paani';
      const laneSpan = 2;
      const width = LANE_W_3D * laneSpan;
      const length = 14;
      const geo = new THREE.PlaneGeometry(width, length);
      geo.rotateX(-Math.PI / 2);
      const startLane = i % 2 === 0 ? 0 : 2;
      const xCenter = (simLaneToX(startLane) + simLaneToX(startLane + 1)) * 0.5;
      const z = -26 - i * zoneSpacing;
      const mesh = new THREE.Mesh(geo, kind === 'mitti' ? dirtPatchMat : puddleMat);
      mesh.position.set(xCenter, 0.015, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      zones.push({ kind, mesh, z, length, laneSpan, xCenter, audioCooldown: 0 });
    }

    // Highway steel lamp pairs (with volumetric light shafts) & overhead steel gantries
    const lampPairs: THREE.Group[] = [];
    const lampSpacing = 28;
    for (let i = 0; i < 7; i++) {
      const pair = createHighwayLampPair(mats, ROAD_WIDTH_3D);
      pair.position.z = 8 - i * lampSpacing;
      scene.add(pair);
      lampPairs.push(pair);
    }

    const gantries: THREE.Group[] = [];
    const gantrySpacing = 76;
    for (let i = 0; i < 3; i++) {
      const gantry = createHighwayGantry(mats, ROAD_WIDTH_3D);
      gantry.position.z = -38 - i * gantrySpacing;
      scene.add(gantry);
      gantries.push(gantry);
    }

    // Distant rolling coastal ridges framing the highway (organic rounded domes instead of sharp cones)
    const hillCount = 16;
    const hillGeo = new THREE.SphereGeometry(20, 10, 7);
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x4b4034,
      roughness: 0.96,
      metalness: 0.02,
      envMapIntensity: 0.2,
    });
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < hillCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (44 + (i % 4) * 16);
      const z = -22 - (i / hillCount) * 185;
      const sc = 0.85 + (i % 3) * 0.42;
      dummy.position.set(x, -3.5, z);
      dummy.scale.set(sc * 1.45, sc * 0.62, sc * 1.8);
      dummy.rotation.y = i * 0.7;
      dummy.updateMatrix();
      hills.setMatrixAt(i, dummy.matrix);
    }
    hills.instanceMatrix.needsUpdate = true;
    hills.frustumCulled = false;
    scene.add(hills);

    // Player GT sports car
    const playerModel = createCarModel(mats, 0x16a34a, true);
    scene.add(playerModel.root);

    // Atmospheric dust + MITTI dirt plume + PAANI water spray + STEEL/nitro spark emitters
    const ambientDust = createAmbientDustField(220, particleTex, 20, 0.5, 9, 130, 0xe0f2fe, 0.22, 0.28);
    scene.add(ambientDust.points);

    const dirtEmitter = createSurfaceParticleEmitter(140, particleTex, 0xc7a379, 0.54, 0.5, false);
    scene.add(dirtEmitter.points);

    const waterEmitter = createSurfaceParticleEmitter(140, particleTex, 0xbfeeff, 0.34, 0.65, true);
    scene.add(waterEmitter.points);

    const sparkEmitter = createSurfaceParticleEmitter(120, particleTex, 0xfacc15, 0.28, 0.92, true);
    scene.add(sparkEmitter.points);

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

    // Exact preserved Turbo Apex gameplay simulation state
    const roadLeftSim = 90;
    const roadWidthSim = 560 - 180;
    const laneWSim = roadWidthSim / LANE_COUNT;
    const carColorPalette = ['#38BDF8', '#94A3B8', '#F97316', '#E2E8F0'];

    const simLaneCenter = (l: number) => roadLeftSim + laneWSim * l + laneWSim / 2;

    let playerLane = 1;
    let playerXSim = simLaneCenter(1);
    let baseSpeed = 300;
    let scoreVal = 0;
    let nitroVal = 60;
    let boosting = false;
    let boostHeld = false;
    let nearMissCount = 0;
    let spawnTimer = 0.55;
    let cellTimer = 1.4;
    let lastHud = 0;
    let cars: TrafficCar3D[] = [];
    let cells: NitroCell3D[] = [];
    let disposed = false;
    let frameId = 0;
    let prev = performance.now();
    let elapsed = 0;
    let shakeTime = 0;
    let shakeAmp = 0;
    let emitTimer = 0;
    let currentSurface: SurfaceMaterialSound | null = null;
    let camRoll = 0;
    let prevSpeedWorld = 24;

    function disposeCarModel(model: CarMeshParts) {
      scene.remove(model.root);
      model.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (m.material instanceof THREE.MeshPhysicalMaterial && m.material !== mats.steel && m.material !== mats.glass) {
            m.material.dispose();
          }
        }
      });
    }

    function clearEntities() {
      for (const c of cars) disposeCarModel(c.model);
      cars = [];
      for (const cell of cells) {
        scene.remove(cell.mesh);
        cell.mesh.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry?.dispose();
          }
        });
      }
      cells = [];
      dirtEmitter.clear();
      waterEmitter.clear();
      sparkEmitter.clear();
    }

    function createNitroCellMesh(): THREE.Group {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), mats.nitroOrb);
      g.add(gem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 18), mats.steel);
      ring.rotation.x = Math.PI / 3;
      g.add(ring);
      return g;
    }

    function applyQualitySettings() {
      if (disposed || !container) return;
      const preset = QUALITY_PRESETS[qualityRef.current];
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      const useShadows = !isSoftwareGl && preset.shadowsEnabled;
      renderer.shadowMap.enabled = useShadows;
      sunKey.castShadow = useShadows;
      if (useShadows && preset.shadowMapSize > 0) {
        if (sunKey.shadow.mapSize.x !== preset.shadowMapSize) {
          sunKey.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
          sunKey.shadow.map?.dispose();
          sunKey.shadow.map = null;
        }
      }

      roadMat.envMapIntensity = preset.envMapIntensity * 0.55;
      mats.steel.envMapIntensity = preset.envMapIntensity * 0.78;
      mats.glass.envMapIntensity = preset.envMapIntensity * 0.82;
      puddleMat.envMapIntensity = preset.envMapIntensity * 0.28;

      for (const pair of lampPairs) {
        pair.traverse((obj) => {
          if (obj.userData.isShaft) obj.visible = preset.volumetricShafts;
        });
      }

      const anisoCap = Math.min(maxAniso, preset.anisotropyCap);
      roadTex.anisotropy = anisoCap;
      steelTex.map.anisotropy = anisoCap;
      dirtTex.map.anisotropy = anisoCap;
      waterSys.map.anisotropy = anisoCap;

      const activeFx = pipeline.configure(qualityRef.current, motionBlurRef.current, isSoftwareGl);
      pipeline.resize(w, h, dpr);
      setPostFxActive(activeFx);
    }

    function start() {
      audio.unlock();
      clearEntities();
      playerLane = 1;
      playerXSim = simLaneCenter(1);
      baseSpeed = 300;
      scoreVal = 0;
      nitroVal = 60;
      boosting = false;
      boostHeld = false;
      nearMissCount = 0;
      spawnTimer = 0.55;
      cellTimer = 1.3;
      lastHud = 0;
      prev = performance.now();
      shakeTime = 0;
      currentSurface = null;
      setScore(0);
      setSpeedKmh(120);
      setNitro(60);
      setNearMisses(0);
      onScoreChangeRef.current?.(0);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      audio.click();
    }

    function togglePause() {
      if (stateRef.current === 'PLAYING') {
        boostHeld = false;
        boosting = false;
        stateRef.current = 'PAUSED';
        setState('PAUSED');
        audio.updateEngine(0, false, false);
      } else if (stateRef.current === 'PAUSED') {
        prev = performance.now();
        stateRef.current = 'PLAYING';
        setState('PLAYING');
      }
    }

    function steer(dir: -1 | 1) {
      if (stateRef.current !== 'PLAYING') return;
      const next = Math.max(0, Math.min(LANE_COUNT - 1, playerLane + dir));
      if (next !== playerLane) {
        playerLane = next;
        audio.switchLane(simLaneToX(next) * 0.25);
        shakeTime = Math.max(shakeTime, 0.08);
        shakeAmp = Math.max(shakeAmp, 0.06);
      }
    }

    function boost(on: boolean) {
      boostHeld = on;
      boosting = on && nitroVal > 4 && stateRef.current === 'PLAYING';
    }

    function syncAudio() {
      audio.setMuted(mutedRef.current);
      audio.setVolume(volumeRef.current);
    }

    apiRef.current = {
      steer,
      boost,
      start,
      togglePause,
      applyQuality: applyQualitySettings,
      syncAudio,
    };

    const handleResize = () => {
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
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);
    applyQualitySettings();

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        togglePause();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (stateRef.current === 'GAME_OVER' || stateRef.current === 'PAUSED') start();
        return;
      }
      if (stateRef.current === 'MENU' || stateRef.current === 'GAME_OVER') {
        if (e.key === ' ' || e.key === 'Enter') start();
        return;
      }
      if (stateRef.current !== 'PLAYING') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(false);
    };
    const onBlur = () => {
      boostHeld = false;
      boosting = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Pre-compile on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      const q = qualityRef.current;
      const preset = QUALITY_PRESETS[q];
      const curState = stateRef.current;
      const isPlaying = curState === 'PLAYING';
      const activeBoost = isPlaying && boostHeld && nitroVal > 0;
      boosting = activeBoost;

      const simSpeed =
        curState === 'PAUSED'
          ? 0
          : isPlaying
            ? activeBoost
              ? baseSpeed * 1.55
              : baseSpeed
            : 120;
      const worldSpeed = simSpeed * Z_SCALE;

      // Update animated PAANI coastal water ripples
      waterSys.update(elapsed, worldSpeed * dt * 0.045, q);

      // Scroll asphalt & MITTI soil shoulders
      roadTex.offset.y -= worldSpeed * dt * 0.042;
      dirtTex.map.offset.y -= worldSpeed * dt * 0.064;
      dirtTex.roughnessMap.offset.y = dirtTex.map.offset.y;
      dirtTex.bumpMap.offset.y = dirtTex.map.offset.y;

      // Scroll steel highway lamps & overhead gantries
      for (const pair of lampPairs) {
        pair.position.z += worldSpeed * dt;
        if (pair.position.z > 20) pair.position.z -= lampSpacing * lampPairs.length;
      }
      for (const gantry of gantries) {
        gantry.position.z += worldSpeed * dt;
        if (gantry.position.z > 20) gantry.position.z -= gantrySpacing * gantries.length;
      }

      // Scroll interactive MITTI dirt patches & PAANI puddles
      let playerX3D = ((playerXSim - roadLeftSim) / roadWidthSim - 0.5) * ROAD_WIDTH_3D;
      let hitZone: ZoneKind | null = null;
      for (const z of zones) {
        z.z += worldSpeed * dt;
        z.audioCooldown = Math.max(0, z.audioCooldown - dt);
        if (z.z > 20) {
          z.z -= zoneSpacing * zones.length;
          const nextStartLane = Math.floor(Math.random() * (LANE_COUNT - 1));
          z.xCenter = (simLaneToX(nextStartLane) + simLaneToX(nextStartLane + 1)) * 0.5;
          z.mesh.position.x = z.xCenter;
        }
        z.mesh.position.z = z.z;

        if (isPlaying) {
          const halfW = (LANE_W_3D * z.laneSpan) * 0.5;
          if (Math.abs(z.z) < z.length * 0.5 && Math.abs(playerX3D - z.xCenter) < halfW) {
            hitZone = z.kind;
            if (z.audioCooldown <= 0) {
              z.audioCooldown = 0.24;
              audio.playMaterial(z.kind, 0.55, playerX3D * 0.2);
            }
          }
        }
      }
      currentSurface = hitZone;

      let steerTilt = 0;

      if (isPlaying) {
        baseSpeed = Math.min(560, baseSpeed + dt * 9);
        scoreVal += (activeBoost ? 2.1 : 1) * simSpeed * dt * 0.08;

        if (activeBoost) {
          nitroVal = Math.max(0, nitroVal - dt * 36);
          if (nitroVal <= 0) boosting = false;
        } else {
          nitroVal = Math.min(100, nitroVal + dt * 5.5);
        }

        const targetX = simLaneCenter(playerLane);
        const prevX = playerXSim;
        playerXSim += (targetX - playerXSim) * Math.min(1, dt * 15);
        steerTilt = Math.max(-0.24, Math.min(0.24, ((playerXSim - prevX) / Math.max(dt, 0.001)) * 0.00055));
        playerX3D = ((playerXSim - roadLeftSim) / roadWidthSim - 0.5) * ROAD_WIDTH_3D;

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          const laneClear = !cars.some((c) => c.lane === lane && c.y < 80);
          if (laneClear) {
            const colorHex = carColorPalette[Math.floor(Math.random() * carColorPalette.length)];
            const model = createCarModel(mats, new THREE.Color(colorHex).getHex(), false);
            model.root.position.set(simLaneToX(lane), 0, simYToZ(-90));
            scene.add(model.root);
            cars.push({
              lane,
              y: -90,
              speedOffset: 80 + Math.random() * 90,
              color: colorHex,
              passed: false,
              passedAudio: false,
              model,
            });
          }
          spawnTimer = Math.max(0.42, 0.9 - (baseSpeed - 300) * 0.0017);
        }

        cellTimer -= dt;
        if (cellTimer <= 0) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          const mesh = createNitroCellMesh();
          mesh.position.set(simLaneToX(lane), 1.05, simYToZ(-40));
          scene.add(mesh);
          cells.push({ lane, y: -40, taken: false, mesh });
          cellTimer = 2.0 + Math.random() * 1.2;
        }

        let crashed = false;
        for (let i = cars.length - 1; i >= 0; i--) {
          const c = cars[i];
          c.y += (simSpeed - c.speedOffset * 0.45) * dt;
          const cx = simLaneCenter(c.lane);
          const dx = Math.abs(cx - playerXSim);
          const dy = Math.abs(c.y - SIM_PLAYER_Y);
          const cX3D = simLaneToX(c.lane);
          const cZ3D = simYToZ(c.y);

          c.model.root.position.set(cX3D, 0, cZ3D);
          for (const w of c.model.wheels) {
            w.rotation.x -= worldSpeed * 0.42 * dt;
          }

          if (!c.passedAudio && c.y > SIM_PLAYER_Y - 120) {
            c.passedAudio = true;
            if (dx < laneWSim * 2.1) {
              audio.playPassBy(cX3D - playerX3D, simSpeed / 360);
            }
          }

          if (dx < 36 && dy < 64) {
            crashed = true;
            break;
          } else if (!c.passed && c.y > SIM_PLAYER_Y + 42) {
            c.passed = true;
            if (dx < laneWSim * 1.15) {
              nearMissCount += 1;
              scoreVal += 30;
              nitroVal = Math.min(100, nitroVal + 10);
              shakeTime = Math.max(shakeTime, 0.14);
              shakeAmp = Math.max(shakeAmp, 0.16 * preset.shakeScale);
              audio.playMaterial('steel', 0.42, cX3D - playerX3D);
            }
          }

          if (c.y > SIM_H + 100) {
            disposeCarModel(c.model);
            cars.splice(i, 1);
          }
        }

        if (crashed) {
          boosting = false;
          boostHeld = false;
          shakeTime = 0.4;
          shakeAmp = 0.45 * preset.shakeScale;
          for (let i = 0; i < 24; i++) {
            sparkEmitter.emit(
              playerX3D,
              0.9,
              -0.4,
              (Math.random() - 0.5) * 14,
              2 + Math.random() * 6,
              (Math.random() - 0.5) * 12,
              0.55,
            );
          }
          audio.crash(true);
          audio.updateEngine(0, false, false);
          const finalScore = Math.floor(scoreVal);
          stateRef.current = 'GAME_OVER';
          setState('GAME_OVER');
          setScore(finalScore);
          setNitro(Math.round(nitroVal));
          setNearMisses(nearMissCount);
          setSpeedKmh(0);
          onGameOverRef.current?.(finalScore);
        } else {
          for (let i = cells.length - 1; i >= 0; i--) {
            const cell = cells[i];
            cell.y += simSpeed * 0.85 * dt;
            const cx = simLaneCenter(cell.lane);
            cell.mesh.position.set(
              simLaneToX(cell.lane),
              1.0 + Math.sin(elapsed * 4.5 + i) * 0.16,
              simYToZ(cell.y),
            );
            cell.mesh.rotation.y += dt * 3.1;

            if (!cell.taken && Math.abs(cx - playerXSim) < 34 && Math.abs(cell.y - SIM_PLAYER_Y) < 46) {
              cell.taken = true;
              nitroVal = Math.min(100, nitroVal + 28);
              scoreVal += 50;
              audio.pickup(4, simLaneToX(cell.lane) - playerX3D);
              for (let k = 0; k < 10; k++) {
                sparkEmitter.emit(
                  simLaneToX(cell.lane),
                  1.0,
                  simYToZ(cell.y),
                  (Math.random() - 0.5) * 6,
                  1.5 + Math.random() * 3.5,
                  worldSpeed * 0.25,
                  0.38,
                );
              }
              scene.remove(cell.mesh);
              cell.mesh.traverse((o) => {
                if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
              });
              cells.splice(i, 1);
              continue;
            }
            if (cell.y > SIM_H + 60) {
              scene.remove(cell.mesh);
              cell.mesh.traverse((o) => {
                if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
              });
              cells.splice(i, 1);
            }
          }

          // Emit tire interaction particles: MITTI dust / PAANI water spray / nitro sparks
          emitTimer -= dt;
          if (emitTimer <= 0) {
            emitTimer = q === 'low' ? 0.08 : q === 'medium' ? 0.042 : 0.025;
            if (currentSurface === 'paani') {
              for (const side of [-0.88, 0.88]) {
                waterEmitter.emit(
                  playerX3D + side,
                  0.2,
                  1.2,
                  side * (1.2 + Math.random() * 1.4),
                  1.8 + Math.random() * 2.2,
                  worldSpeed * 0.3,
                  0.42,
                );
              }
            } else if (currentSurface === 'mitti' || Math.abs(steerTilt) > 0.08) {
              for (const side of [-0.88, 0.88]) {
                dirtEmitter.emit(
                  playerX3D + side,
                  0.16,
                  1.2,
                  side * (0.6 + Math.random() * 1.1),
                  0.7 + Math.random() * 1.2,
                  worldSpeed * 0.24,
                  0.52,
                );
              }
            }
            if (activeBoost) {
              sparkEmitter.emit(
                playerX3D + (Math.random() - 0.5) * 0.85,
                0.35,
                2.1,
                (Math.random() - 0.5) * 2.2,
                0.4 + Math.random() * 1.0,
                worldSpeed * 0.35,
                0.28,
              );
            }
          }

          audio.updateEngine((simSpeed - 240) / 420, activeBoost, true, currentSurface);
          audio.updateListener(playerX3D, 2.4, 5.5);

          if (now - lastHud > 80) {
            lastHud = now;
            const rounded = Math.floor(scoreVal);
            setScore(rounded);
            setSpeedKmh(Math.round(simSpeed * 0.48));
            setNitro(Math.round(nitroVal));
            setNearMisses(nearMissCount);
            onScoreChangeRef.current?.(rounded);
          }
        }
      } else if (curState === 'MENU') {
        playerX3D = Math.sin(elapsed * 0.65) * 2.6;
        steerTilt = Math.cos(elapsed * 0.65) * -0.09;
        audio.updateEngine(0, false, false);
      } else {
        audio.updateEngine(0, false, false);
      }

      // Position & animate player car
      playerModel.root.position.set(playerX3D, 0, 0);
      playerModel.body.rotation.z = THREE.MathUtils.damp(
        playerModel.body.rotation.z,
        -steerTilt * 0.75,
        12,
        dt,
      );
      playerModel.body.rotation.y = THREE.MathUtils.damp(
        playerModel.body.rotation.y,
        -steerTilt * 0.55,
        12,
        dt,
      );
      for (const w of playerModel.wheels) {
        w.rotation.x -= worldSpeed * 0.72 * dt;
      }

      // Dual exhaust flame feedback
      if (playerModel.flameL && playerModel.flameR) {
        const fMat = activeBoost ? mats.flameBoost : mats.flameIdle;
        playerModel.flameL.material = fMat;
        playerModel.flameR.material = fMat;
        const fLen = activeBoost ? 1.85 + Math.sin(elapsed * 44) * 0.35 : 0.72 + Math.sin(elapsed * 22) * 0.14;
        playerModel.flameL.scale.set(1, 1, fLen);
        playerModel.flameR.scale.set(1, 1, fLen);
      }
      exhaustLight.position.set(playerX3D, 0.85, 2.75);
      exhaustLight.color.setHex(activeBoost ? 0xe59b19 : 0x2ca6db);
      exhaustLight.intensity = activeBoost ? 2.2 : 0.95;

      // Update particles scaled by quality preset
      ambientDust.update(dt, worldSpeed, preset.ambientDustCount);
      dirtEmitter.update(dt, 4.2, preset.surfaceParticleCount);
      waterEmitter.update(dt, 11.5, preset.surfaceParticleCount);
      sparkEmitter.update(dt, 14, preset.surfaceParticleCount);

      // Chase camera: FOV kick, acceleration pull-back, subtle drift roll, comfortable shake
      const accelPull = isPlaying ? Math.min(1.1, Math.max(0, (worldSpeed - prevSpeedWorld) * 0.8)) : 0;
      prevSpeedWorld = worldSpeed;
      const targetFov =
        isPlaying
          ? 58 + (activeBoost ? 11 : 0) * preset.fovKickScale + ((simSpeed - 300) / 260) * 6 * preset.fovKickScale
          : 56;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, dt);
        camera.updateProjectionMatrix();
      }

      const targetCamX = isPlaying ? playerX3D * 0.52 : Math.sin(elapsed * 0.35) * 2.2;
      const targetCamZ = isPlaying ? 10.6 + accelPull + (activeBoost ? 0.55 : 0) : 10.8;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, activeBoost ? 4.85 : 5.2, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, dt);

      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        camera.position.x += (Math.random() - 0.5) * shakeAmp;
        camera.position.y += (Math.random() - 0.5) * shakeAmp * 0.65;
      }

      camera.lookAt(camera.position.x * 0.4, 1.05, -18);
      camRoll = THREE.MathUtils.damp(camRoll, isPlaying ? -steerTilt * 0.08 : 0, 6, dt);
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
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      clearEntities();
      audio.dispose();
      pipeline.dispose();
      ambientDust.dispose();
      dirtEmitter.dispose();
      waterEmitter.dispose();
      sparkEmitter.dispose();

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
      steelTex.dispose();
      dirtTex.dispose();
      waterSys.dispose();
      shadowTex.dispose();
      particleTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [useFallback2D]);

  // Graceful 2D Canvas fallback only when WebGL cannot be created
  useEffect(() => {
    if (!useFallback2D) return;
    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audio = new SpatialAudioEngine(volumeRef.current, mutedRef.current);
    const W = 560;
    const H = 640;
    canvas.width = W;
    canvas.height = H;
    const roadLeft = 90;
    const roadWidth = W - 180;
    const laneW = roadWidth / LANE_COUNT;

    let playerLane = 1;
    let playerX = roadLeft + laneW * 1.5;
    const playerY = H - 115;
    let roadOffset = 0;
    let baseSpeed = 300;
    let scoreVal = 0;
    let nitroVal = 60;
    let boosting = false;
    let boostHeld = false;
    let nearMissCount = 0;
    let spawnTimer = 0.55;
    let cellTimer = 1.4;
    let lastHud = 0;
    let cars: { lane: number; y: number; speedOffset: number; color: string; passed: boolean }[] = [];
    let cells: { lane: number; y: number; taken: boolean }[] = [];
    let disposed = false;
    let rafId = 0;
    let prev = performance.now();
    const carColors = ['#38BDF8', '#94A3B8', '#F97316', '#E2E8F0'];
    const laneCenter = (l: number) => roadLeft + laneW * l + laneW / 2;

    const start = () => {
      audio.unlock();
      playerLane = 1;
      playerX = laneCenter(1);
      baseSpeed = 300;
      scoreVal = 0;
      nitroVal = 60;
      boosting = false;
      boostHeld = false;
      nearMissCount = 0;
      cars = [];
      cells = [];
      prev = performance.now();
      setScore(0);
      setSpeedKmh(120);
      setNitro(60);
      setNearMisses(0);
      onScoreChangeRef.current?.(0);
      stateRef.current = 'PLAYING';
      setState('PLAYING');
      audio.click();
    };

    const togglePause = () => {
      if (stateRef.current === 'PLAYING') {
        boostHeld = false;
        boosting = false;
        stateRef.current = 'PAUSED';
        setState('PAUSED');
      } else if (stateRef.current === 'PAUSED') {
        prev = performance.now();
        stateRef.current = 'PLAYING';
        setState('PLAYING');
      }
    };

    const steer = (dir: -1 | 1) => {
      if (stateRef.current !== 'PLAYING') return;
      const next = Math.max(0, Math.min(LANE_COUNT - 1, playerLane + dir));
      if (next !== playerLane) {
        playerLane = next;
        audio.switchLane();
      }
    };

    const boost = (on: boolean) => {
      boostHeld = on;
      boosting = on && nitroVal > 4 && stateRef.current === 'PLAYING';
    };

    apiRef.current = {
      steer,
      boost,
      start,
      togglePause,
      syncAudio: () => {
        audio.setMuted(mutedRef.current);
        audio.setVolume(volumeRef.current);
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') togglePause();
      else if (e.key === 'r' || e.key === 'R') {
        if (stateRef.current === 'GAME_OVER' || stateRef.current === 'PAUSED') start();
      } else if (stateRef.current === 'MENU' || stateRef.current === 'GAME_OVER') {
        if (e.key === ' ' || e.key === 'Enter') start();
      } else if (stateRef.current === 'PLAYING') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
        else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') boost(false);
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    function frame(now: number) {
      if (disposed || !ctx) return;
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      const isPlaying = stateRef.current === 'PLAYING';
      const activeBoost = isPlaying && boostHeld && nitroVal > 0;
      boosting = activeBoost;
      const speed = stateRef.current === 'PAUSED' ? 0 : isPlaying ? (activeBoost ? baseSpeed * 1.55 : baseSpeed) : 120;

      if (isPlaying) {
        baseSpeed = Math.min(560, baseSpeed + dt * 9);
        scoreVal += (activeBoost ? 2.1 : 1) * speed * dt * 0.08;
        nitroVal = activeBoost ? Math.max(0, nitroVal - dt * 36) : Math.min(100, nitroVal + dt * 5.5);
        playerX += (laneCenter(playerLane) - playerX) * Math.min(1, dt * 15);
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          if (!cars.some((c) => c.lane === lane && c.y < 80)) {
            cars.push({ lane, y: -90, speedOffset: 80 + Math.random() * 90, color: carColors[Math.floor(Math.random() * carColors.length)], passed: false });
          }
          spawnTimer = Math.max(0.42, 0.9 - (baseSpeed - 300) * 0.0017);
        }
        cellTimer -= dt;
        if (cellTimer <= 0) {
          cells.push({ lane: Math.floor(Math.random() * LANE_COUNT), y: -40, taken: false });
          cellTimer = 2.0 + Math.random() * 1.2;
        }
        let crashed = false;
        for (let i = cars.length - 1; i >= 0; i--) {
          const c = cars[i];
          c.y += (speed - c.speedOffset * 0.45) * dt;
          const dx = Math.abs(laneCenter(c.lane) - playerX);
          if (dx < 36 && Math.abs(c.y - playerY) < 64) { crashed = true; break; }
          if (!c.passed && c.y > playerY + 42) {
            c.passed = true;
            if (dx < laneW * 1.15) { nearMissCount++; scoreVal += 30; nitroVal = Math.min(100, nitroVal + 10); }
          }
          if (c.y > H + 100) cars.splice(i, 1);
        }
        if (crashed) {
          audio.crash(true);
          const finalScore = Math.floor(scoreVal);
          stateRef.current = 'GAME_OVER';
          setState('GAME_OVER');
          setScore(finalScore);
          setSpeedKmh(0);
          onGameOverRef.current?.(finalScore);
        } else {
          for (let i = cells.length - 1; i >= 0; i--) {
            const cell = cells[i];
            cell.y += speed * 0.85 * dt;
            if (!cell.taken && Math.abs(laneCenter(cell.lane) - playerX) < 34 && Math.abs(cell.y - playerY) < 46) {
              cell.taken = true; nitroVal = Math.min(100, nitroVal + 28); scoreVal += 50; audio.pickup(4); cells.splice(i, 1); continue;
            }
            if (cell.y > H + 60) cells.splice(i, 1);
          }
          if (now - lastHud > 80) {
            lastHud = now;
            setScore(Math.floor(scoreVal));
            setSpeedKmh(Math.round(speed * 0.48));
            setNitro(Math.round(nitroVal));
            setNearMisses(nearMissCount);
            onScoreChangeRef.current?.(Math.floor(scoreVal));
          }
        }
      }

      roadOffset = (roadOffset + speed * dt) % 64;
      ctx.fillStyle = '#090C12';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#181F29';
      ctx.fillRect(roadLeft, 0, roadWidth, H);
      ctx.fillStyle = 'rgba(226,232,240,0.45)';
      for (let l = 1; l < LANE_COUNT; l++) {
        for (let y = -64; y < H + 64; y += 64) ctx.fillRect(roadLeft + l * laneW - 2, y + roadOffset, 4, 34);
      }
      for (const cell of cells) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(laneCenter(cell.lane), cell.y, 12, 0, Math.PI * 2); ctx.fill();
      }
      for (const c of cars) {
        ctx.fillStyle = c.color;
        ctx.fillRect(laneCenter(c.lane) - 22, c.y - 38, 44, 76);
      }
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(playerX - 22, playerY - 38, 44, 76);
      if (boosting) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(playerX - 10, playerY + 38, 20, 22);
      }
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      audio.dispose();
    };
  }, [useFallback2D]);

  const presetInfo = QUALITY_PRESETS[quality];

  return (
    <div
      className="relative flex h-full w-full items-center justify-center bg-[#132238] overflow-hidden select-none"
      data-quality={quality}
      data-shadows={presetInfo.shadowsEnabled ? 'on' : 'off'}
      data-postfx={postFxActive ? 'on' : 'off'}
      data-particles={presetInfo.ambientDustCount}
      data-renderer={useFallback2D ? 'canvas2d-fallback' : 'webgl-3d'}
    >
      {useFallback2D ? (
        <canvas ref={fallbackCanvasRef} className="h-full max-h-full w-auto max-w-full object-contain touch-none" />
      ) : (
        <div ref={mountRef} className="h-full w-full" />
      )}

      {/* Top HUD (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3 sm:p-4 gap-2">
        <div className="flex items-center gap-3 sm:gap-4 rounded-lg bg-[#090C12]/82 px-3 sm:px-3.5 py-2 border border-white/10">
          <div>
            <div className="text-[11px] text-[#94A3B8]">Score</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#F8FAFC]">{score}</div>
          </div>
          <div className="h-6 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-[11px] text-[#94A3B8]">Speed</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#4ADE80]">
              {speedKmh} <span className="text-[10px] font-normal text-[#94A3B8]">km/h</span>
            </div>
          </div>
          <div className="hidden sm:block h-6 w-px bg-white/10" aria-hidden="true" />
          <div className="hidden sm:block">
            <div className="text-[11px] text-[#94A3B8]">Near Miss</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#38BDF8]">{nearMisses}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-[#090C12]/82 px-2.5 sm:px-3 py-2 border border-white/10 w-24 sm:w-32">
            <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
              <span>Nitro</span>
              <span className="font-mono tabular-nums text-[#FACC15]">{nitro}%</span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FACC15] transition-all duration-100"
                style={{ width: `${nitro}%` }}
              />
            </div>
          </div>

          {(state === 'PLAYING' || state === 'PAUSED') && (
            <button
              type="button"
              onClick={() => apiRef.current?.togglePause()}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#090C12]/82 text-[#F1F5F9] border border-white/10 hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
              aria-label={state === 'PAUSED' ? 'Resume race' : 'Pause race'}
            >
              {state === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Dock: mobile controls + 3-mode quality switch + volume slider */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col gap-2 px-3 sm:px-4">
        {state === 'PLAYING' && (
          <div className="pointer-events-auto flex items-center justify-between md:hidden">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => apiRef.current?.steer(-1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-white border border-white/15 cursor-pointer"
                aria-label="Steer left"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => apiRef.current?.steer(1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#090C12]/85 text-white border border-white/15 cursor-pointer"
                aria-label="Steer right"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>
            <button
              type="button"
              onPointerDown={() => apiRef.current?.boost(true)}
              onPointerUp={() => apiRef.current?.boost(false)}
              onPointerCancel={() => apiRef.current?.boost(false)}
              onPointerLeave={() => apiRef.current?.boost(false)}
              className="flex h-12 items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 text-xs font-bold text-[#1E1B06] cursor-pointer"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>Nitro</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            {!useFallback2D && (
              <>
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
              </>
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
            <span>Nitro</span>
          </div>
        </div>
      </div>

      {state === 'MENU' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090C12]/62 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F]/95 px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Turbo Apex</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Weave across four asphalt lanes, collect yellow nitro orbs, and hold Up or Space to boost.
            </p>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Best Score: <strong className="font-mono text-[#FACC15] tabular-nums">{bestScore}</strong>
              {!useFallback2D && (
                <>
                  {' '}· <span>3D WebGL</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Race</span>
            </button>
          </div>
        </div>
      )}

      {state === 'PAUSED' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090C12]/74 px-6 text-center">
          <div className="max-w-sm rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Race Paused</h2>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => apiRef.current?.togglePause()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => apiRef.current?.start()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-[#F1F5F9] hover:bg-[#334155] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {state === 'GAME_OVER' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090C12]/78 px-6 text-center">
          <div className="max-w-sm w-full rounded-xl bg-[#0D131F] px-7 py-6 border border-white/12">
            <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">Crash!</h2>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">{score}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Near Misses: <span className="font-mono text-[#4ADE80] tabular-nums">{nearMisses}</span> · Best:{' '}
              <span className="font-mono text-[#FACC15] tabular-nums">{Math.max(bestScore, score)}</span>
            </p>
            <button
              type="button"
              onClick={() => apiRef.current?.start()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Race Again</span>
            </button>
          </div>
        </div>
      )}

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
