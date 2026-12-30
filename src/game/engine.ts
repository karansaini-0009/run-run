import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  JungleAssetLibrary,
  type BirdRigInstance,
  type ExplorerRigInstance,
  type GuardianRigInstance,
} from './assetLoader';
import { TempleAudio } from './audio';
import {
  buildBiomeObstacle,
  buildBioluminescentCluster,
  buildBrazierTorch,
  buildButterfly,
  buildCoinMesh,
  buildColossalStatue,
  buildDiamondMesh,
  buildHotAirBalloon,
  buildMonkeyModel,
  buildPowerUpMesh,
  buildSkyGlider,
  buildSkyRingGate,
  buildTempleArchway,
  buildTempleCat,
  buildWaterfallColumn,
  createCraggyRockGeometry,
  createSharedMaterials,
  type ButterflyRig,
  type MonkeyRig,
  type SharedMaterials,
  type TempleCatRig,
} from './models';
import {
  CHARACTER_DEFS,
  computeRunSpeed,
  computeScoreIncrement,
  computeSkyRideAltitude,
  GAME_CONSTANTS,
  generateSegmentPattern,
  getAtmosphereForDistance,
  getPowerUpDuration,
  getSkyRidePhase,
  JUNGLE_ATMOSPHERES,
  QUALITY_SCALE,
  resolveStumbleHit,
  SKY_RIDE_CONSTANTS,
  type AccentId,
  type AtmosphereId,
  type AtmospherePreference,
  type CharacterId,
  type DeathReason,
  type GamePhase,
  type LaneIndex,
  type ObstacleKind,
  type PowerUpType,
  type QualityPreset,
  type SkyRideKind,
  type TileKind,
  type WeatherKind,
} from './rules';
import { createScreenSpaceAOShader, createVolumetricShaftMaterial } from './shaders';
import { createTempleTextures, type TempleTextureSet } from './textures';

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  distance: number;
  runCoins: number;
  runDiamonds: number;
  speed: number;
  multiplier: number;
  stumbleRemaining: number;
  invincibleTimer: number;
  reviveUsedThisRun: boolean;
  activePowerUps: Record<PowerUpType, number>;
  powerUpMax: Record<PowerUpType, number>;
  turnPrompt: 'left' | 'right' | 'fork' | null;
  queuedTurnDir: 'left' | 'right' | null;
  deathReason: DeathReason | null;
  quality: QualityPreset;
  muted: boolean;
  bannerText: string | null;
  atmosphere: AtmosphereId;
  atmosphereName: string;
  weather: WeatherKind;
  coinMeter: number;
  characterSkillName: string;
  skyRideActive: boolean;
  skyRideKind: SkyRideKind | null;
  skyRideProgress: number;
  assetReady: boolean;
  loadProgress: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onRunEnd: (result: {
    score: number;
    distance: number;
    coins: number;
    diamonds: number;
    reason: DeathReason;
    atmosphereName: string;
    jumps: number;
    slides: number;
    powerups: number;
  }) => void;
  getUpgrades: () => Record<PowerUpType, number>;
}

export interface EngineOptions {
  quality: QualityPreset;
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  weatherEnabled: boolean;
  atmospherePreference: AtmospherePreference;
  unlockedWorlds: AtmosphereId[];
  character: CharacterId;
  accent: AccentId;
}

interface ObstacleInstance {
  kind: ObstacleKind;
  spanLanes: LaneIndex[];
  localZ: number;
  phaseOffset: number;
  mesh: THREE.Object3D;
  pendulumPivot?: THREE.Group;
  hit: boolean;
}

interface CoinInstance {
  lane: LaneIndex;
  localZ: number;
  baseY: number;
  mesh: THREE.Mesh;
  collected: boolean;
}

interface PowerUpInstance {
  type: PowerUpType;
  lane: LaneIndex;
  localZ: number;
  baseY: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface DiamondInstance {
  lane: LaneIndex;
  localZ: number;
  baseY: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface SkyCollectibleRing {
  group: THREE.Group;
  z: number;
  lane: LaneIndex;
  y: number;
  hasDiamond: boolean;
  diamondMesh?: THREE.Group;
  collected: boolean;
}

interface TrackSegment {
  id: number;
  tileKind: TileKind;
  group: THREE.Group;
  cornerPivot?: THREE.Group;
  turnWings?: THREE.Group;
  turnExitGroup?: THREE.Group;
  zStart: number;
  obstacles: ObstacleInstance[];
  coins: CoinInstance[];
  powerUp?: PowerUpInstance;
  diamond?: DiamondInstance;
  launchPad?: { kind: SkyRideKind; localZ: number; triggered: boolean; parkedCraft: THREE.Group };
  flames: { flame: THREE.Mesh; core: THREE.Mesh; phase: number }[];
  cats: TempleCatRig[];
  monkeys: MonkeyRig[];
  lods: THREE.LOD[];
  turned: boolean;
  missedTurnHandled: boolean;
}

interface CloudRig {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
}

interface ParticleState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  sx: number;
  sy: number;
  sz: number;
  gravityScale: number;
  color: THREE.Color;
}

interface SharedTrackGeos {
  wideSlab: THREE.BoxGeometry;
  narrowSlab: THREE.BoxGeometry;
  gapSlab: THREE.BoxGeometry;
  plazaSlab: THREE.BoxGeometry;
  stubSlab: THREE.BoxGeometry;
  wingArm: THREE.BoxGeometry;
  wingCurb: THREE.BoxGeometry;
  wideCurb: THREE.BoxGeometry;
  gapCurb: THREE.BoxGeometry;
  stubCurb: THREE.BoxGeometry;
  pier: THREE.BoxGeometry;
  deadEndWall: THREE.BoxGeometry;
  deadEndHazard: THREE.BoxGeometry;
  gapCopingWide: THREE.BoxGeometry;
  gapPost: THREE.BoxGeometry;
  gapCap: THREE.OctahedronGeometry;
  ropePost: THREE.CylinderGeometry;
  chevronPlane: THREE.PlaneGeometry;
  chevronForkPlane: THREE.PlaneGeometry;
}

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _targetColor = new THREE.Color();

export class TempleRunnerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio = new TempleAudio();

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private ssaoPass: ShaderPass | null = null;
  private depthTarget: THREE.WebGLRenderTarget | null = null;
  private depthMaterial: THREE.MeshDepthMaterial | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TempleTextureSet;
  private mats: SharedMaterials;
  private pmrem: THREE.PMREMGenerator;
  private trackGeos: SharedTrackGeos;

  private assetLib: JungleAssetLibrary | null = null;
  private assetReady = false;
  private loadProgress = 0;
  private pendingStartGesture: boolean | null = null;

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private torchLights: THREE.PointLight[] = [];

  private skyMat!: THREE.MeshBasicMaterial;
  private sunMesh!: THREE.Mesh;
  private sunHaloMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private moonHaloMesh!: THREE.Mesh;
  private starPoints!: THREE.Points;
  private starsMat!: THREE.PointsMaterial;
  private waterReflector: Reflector | null = null;
  private volumetricMat!: THREE.ShaderMaterial;
  private volumetricShafts: THREE.Mesh[] = [];
  private biolumProps: THREE.Group[] = [];
  private clouds: CloudRig[] = [];
  private waterfalls: THREE.Group[] = [];
  private sentinelStatues: THREE.Group[] = [];
  private birds: BirdRigInstance[] = [];
  private butterflies: ButterflyRig[] = [];
  private backdropLODs: THREE.LOD[] = [];

  private explorer: ExplorerRigInstance | null = null;
  private currentCharacter: CharacterId;
  private currentAccent: AccentId;
  private guardian: GuardianRigInstance | null = null;
  private trackGroup: THREE.Group;
  private backdropGroup: THREE.Group;
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleState[] = [];
  private particleCursor = 0;

  // Object pools for zero-GC segment/coin recycling
  private coinPool: THREE.Mesh[] = [];

  // Game & Atmosphere state
  private phase: GamePhase = 'title';
  private quality: QualityPreset = 'ultra';
  private muted = false;
  private weatherEnabled = true;
  private atmospherePreference: AtmospherePreference = 'cycle';
  private unlockedWorlds: AtmosphereId[] = ['jungle'];
  private activeAtmosphere: AtmosphereId = 'jungle';
  private elapsedRun = 0;
  private worldTime = 0;
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private runDiamonds = 0;
  private runJumps = 0;
  private runSlides = 0;
  private runPowerUps = 0;
  private currentSpeed: number = GAME_CONSTANTS.START_SPEED;
  private hitstopTimer = 0;
  private deathTimer = 0;
  private pendingDeathReason: DeathReason | null = null;
  private reviveUsedThisRun = false;
  private invincibleTimer = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;

  // Player kinematics & skeletal animation timers
  private lane: LaneIndex = 0;
  private targetLaneX = 0;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private fastFalling = false;
  private landAnimTimer = 0;
  private turnAnimTimer = 0;
  private turnAnimDir: 'left' | 'right' = 'left';
  private stumbleAnimTimer = 0;
  private stepAccum = 0;
  private footstepSide = 1;
  private turnVisualAngle = 0;
  private worldHeading = 0;
  private turnCameraSwing = 0;
  private queuedTurn: { segId: number; dir: 'left' | 'right' } | null = null;
  private shakeTrauma = 0;

  // Stumble & Guardian
  private stumbleTimer = 0;
  private guardianDist = 9.0;

  // Power-ups
  private activePowerUps: Record<PowerUpType, number> = {
    magnet: 0,
    shield: 0,
    boost: 0,
    multiplier: 0,
  };
  private powerUpMax: Record<PowerUpType, number> = {
    magnet: 7,
    shield: 10,
    boost: 4,
    multiplier: 8,
  };

  // Segments
  private segments: TrackSegment[] = [];
  private nextSegmentId = 0;
  private sinceLastTurn = 0;
  private sinceLastPowerUp = 0;
  private sinceLastObstacle = 99;
  private sinceLastDiamond = 0;
  private sinceLastSkyRide = 0;
  private skyRideCount = 0;
  private furthestLocalZ = 0;

  // Hot-Air Balloon / Sky Glider Sky-Ride state
  private skyRideActive = false;
  private skyRideKind: SkyRideKind = 'balloon';
  private skyRideElapsed = 0;
  private skyRideDuration: number = SKY_RIDE_CONSTANTS.DURATION_SEC;
  private skyRideCraft: THREE.Group | null = null;
  private skyRideFlame: THREE.Mesh | null = null;
  private skyRingsGroup = new THREE.Group();
  private skyRings: SkyCollectibleRing[] = [];
  private skyRingSpawnAccum = 0;
  private skyRingIndex = 0;
  private skyLandingSafeTimer = 0;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private initialized = false;
  private lastTimestamp = 0;
  private lastHudPush = 0;
  private resizeObserver: ResizeObserver;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  // Bound listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onTouchStartBound: (e: TouchEvent) => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: (e: TouchEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onBlurBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, opts: EngineOptions) {
    this.container = container;
    this.callbacks = callbacks;
    this.quality = opts.quality;
    this.muted = opts.muted;
    this.weatherEnabled = opts.weatherEnabled;
    this.atmospherePreference = opts.atmospherePreference;
    this.unlockedWorlds = opts.unlockedWorlds.length > 0 ? opts.unlockedWorlds : ['jungle'];
    this.currentCharacter = opts.character;
    this.currentAccent = opts.accent;
    this.activeAtmosphere = getAtmosphereForDistance(0, opts.atmospherePreference, this.unlockedWorlds);

    this.audio.setMuted(opts.muted);
    this.audio.setMusicEnabled(opts.musicEnabled);
    this.audio.setSfxEnabled(opts.sfxEnabled);

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const initCfg = JUNGLE_ATMOSPHERES[this.activeAtmosphere];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initCfg.fogColor);
    this.scene.fog = new THREE.FogExp2(initCfg.fogColor, initCfg.fogDensity);

    this.camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.2, 240);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.52;

    this.hemiLight = new THREE.HemisphereLight(initCfg.hemiSky, initCfg.hemiGround, initCfg.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(initCfg.dirLightColor, initCfg.dirLightIntensity);
    this.dirLight.position.set(20, 32, 14);
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.radius = 3.5;
    this.dirLight.shadow.camera.near = 3;
    this.dirLight.shadow.camera.far = 96;
    const d = 26;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.normalBias = 0.024;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    const rimLight = new THREE.DirectionalLight(0xe59c4e, 0.72);
    rimLight.position.set(-14, 11, -28);
    this.scene.add(rimLight);

    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(initCfg.lanternColor, initCfg.lanternIntensity, 24, 1.6);
      pl.position.set(i % 2 === 0 ? -4.2 : 4.2, 3.2, -10 - Math.floor(i / 2) * 18);
      this.scene.add(pl);
      this.torchLights.push(pl);
    }

    this.textures = createTempleTextures(this.renderer);
    this.mats = createSharedMaterials(this.textures);
    this.volumetricMat = createVolumetricShaftMaterial(0xffe49e, 0.2);

    this.trackGeos = this.createSharedTrackGeos();

    this.backdropGroup = this.buildBackdrop();
    this.scene.add(this.backdropGroup);

    this.trackGroup = new THREE.Group();
    this.scene.add(this.trackGroup);
    this.scene.add(this.skyRingsGroup);
    this.audio.setAtmosphere(this.activeAtmosphere);

    const maxParticles = 300;
    const partGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        sx: 0,
        sy: 0,
        sz: 0,
        gravityScale: 1,
        color: new THREE.Color(0xffb84d),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffb84d));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.depthTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      });
      this.depthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
      });

      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.ssaoPass = new ShaderPass(createScreenSpaceAOShader());
      this.ssaoPass.uniforms.uCameraNear.value = this.camera.near;
      this.ssaoPass.uniforms.uCameraFar.value = this.camera.far;
      this.ssaoPass.uniforms.uResolution.value.set(w, h);
      this.composer.addPass(this.ssaoPass);
      this.composer.addPass(new OutputPass());
    }

    this.applyQualitySettings(this.quality);
    this.applyJungleAtmosphere(this.activeAtmosphere, 1, true);
    this.updateCameraTitle(0);

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onTouchStartBound = this.handleTouchStart.bind(this);
    this.onTouchMoveBound = this.handleTouchMove.bind(this);
    this.onTouchEndBound = this.handleTouchEnd.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
    };
    this.onBlurBound = () => {
      this.touchActive = false;
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('blur', this.onBlurBound);
    this.container.addEventListener('touchstart', this.onTouchStartBound, { passive: true });
    this.container.addEventListener('touchmove', this.onTouchMoveBound, { passive: false });
    this.container.addEventListener('touchend', this.onTouchEndBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();
    this.initialized = true;

    this.renderFrame();
    this.pushHud(true);
    this.lastTimestamp = performance.now();
    this.startLoop();

    // Load all 9 .glb assets via GLTFLoader + LoadingManager
    this.initAssetsAsync();
  }

  private createSharedTrackGeos(): SharedTrackGeos {
    const len = GAME_CONSTANTS.SEGMENT_LENGTH;
    const wideW = GAME_CONSTANTS.LANE_WIDTH * 3 + 0.9;
    const narrowW = 3.2;
    const partLen = 5.4;
    const junctionSize = wideW + 1.4;
    const halfJ = junctionSize * 0.5;
    const stubLen = len * 0.5 - halfJ;
    const wingLen = 36;

    return {
      wideSlab: new THREE.BoxGeometry(wideW, 1.4, len, 8, 2, 16),
      narrowSlab: new THREE.BoxGeometry(narrowW, 1.4, len, 6, 2, 12),
      gapSlab: new THREE.BoxGeometry(wideW, 1.4, partLen, 8, 2, 8),
      plazaSlab: new THREE.BoxGeometry(junctionSize, 1.4, junctionSize, 8, 2, 8),
      stubSlab: new THREE.BoxGeometry(wideW, 1.4, stubLen + 0.15, 6, 2, 4),
      wingArm: new THREE.BoxGeometry(wingLen, 1.4, wideW, 12, 2, 8),
      wingCurb: new THREE.BoxGeometry(wingLen, 0.72, 0.65),
      wideCurb: new THREE.BoxGeometry(0.65, 0.72, len),
      gapCurb: new THREE.BoxGeometry(0.65, 0.72, 5.2),
      stubCurb: new THREE.BoxGeometry(0.65, 0.72, stubLen + 0.15),
      pier: new THREE.BoxGeometry(1.5, 5.2, 2.2),
      deadEndWall: new THREE.BoxGeometry(junctionSize + 1.2, 2.2, 1.1),
      deadEndHazard: new THREE.BoxGeometry(junctionSize + 0.4, 0.48, 1.22),
      gapCopingWide: new THREE.BoxGeometry(wideW + 0.35, 0.22, 0.78),
      gapPost: new THREE.BoxGeometry(0.46, 0.95, 0.52),
      gapCap: new THREE.OctahedronGeometry(0.2, 0),
      ropePost: new THREE.CylinderGeometry(0.11, 0.14, 1.15, 8),
      chevronPlane: new THREE.PlaneGeometry(3.2, 3.2),
      chevronForkPlane: new THREE.PlaneGeometry(2.6, 2.6),
    };
  }

  private async initAssetsAsync() {
    try {
      const lib = await JungleAssetLibrary.loadAll(this.mats, (prog) => {
        if (this.disposed) return;
        this.loadProgress = prog;
        this.pushHud(true);
      });
      if (this.disposed) return;

      this.assetLib = lib;
      this.assetReady = true;
      this.loadProgress = 1;

      // Instantiate skeletal-rigged Explorer & Guardian Panther
      this.explorer = lib.createExplorerInstance(this.currentCharacter, this.currentAccent);
      this.scene.add(this.explorer.root);

      this.guardian = lib.createGuardianInstance();
      this.scene.add(this.guardian.root);

      // Populate LOD backdrop banyans, palms, ferns & soaring GLB birds
      this.populateAssetBackdrop(lib);

      // Pre-warm coin pool
      for (let i = 0; i < 48; i++) {
        this.coinPool.push(buildCoinMesh(this.mats));
      }

      this.resetWorld();

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      if (this.pendingStartGesture !== null) {
        const gesture = this.pendingStartGesture;
        this.pendingStartGesture = null;
        this.startGame(gesture);
      } else {
        this.renderFrame();
        this.pushHud(true);
      }
    } catch (err) {
      console.error('Failed to load GLB assets:', err);
    }
  }

  private acquireCoinMesh(): THREE.Mesh {
    const m = this.coinPool.pop() ?? buildCoinMesh(this.mats);
    m.visible = true;
    m.rotation.set(0, 0, 0);
    return m;
  }

  private releaseCoinMesh(m: THREE.Mesh) {
    m.parent?.remove(m);
    if (this.coinPool.length < 96) {
      this.coinPool.push(m);
    }
  }

  private buildBackdrop(): THREE.Group {
    const g = new THREE.Group();

    // 1. Dynamic panoramic sky dome
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyByAtmosphere[this.activeAtmosphere],
      side: THREE.BackSide,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(195, 20, 14), this.skyMat);
    g.add(sky);

    // 2. Twinkling night starfield
    const starCount = 340;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = (0.08 + ((i * 0.61803) % 1) * 0.42) * Math.PI;
      const r = 175;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r + 14;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xe6f0ff,
      size: 3.1,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(starGeo, this.starsMat);
    g.add(this.starPoints);

    // 3. Soft atmospheric clouds
    const cloudPlane = new THREE.PlaneGeometry(18, 6.2);
    for (let i = 0; i < 10; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(cloudPlane, this.mats.cloudMat);
        puff.scale.set(1.0 + (p % 2) * 0.45, 0.72 + (p === 1 ? 0.35 : 0), 1);
        puff.position.set((p - 1) * 7.5, p === 1 ? 1.4 : 0, p * 0.6);
        cg.add(puff);
      }
      const bx = -96 + i * 21;
      const by = i % 2 === 0 ? 43 + (i % 3) * 3.5 : 19 + (i % 3) * 2.2;
      const bz = -124 - (i % 3) * 18;
      cg.position.set(bx, by, bz);
      this.clouds.push({ group: cg, baseX: bx, baseY: by, baseZ: bz, speed: 1.2 + (i % 3) * 0.5 });
      g.add(cg);
    }

    // 4. Sun + Corona
    this.sunHaloMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 76),
      new THREE.MeshBasicMaterial({
        map: this.textures.glowHalo,
        color: 0xf4ae56,
        fog: false,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    this.sunHaloMesh.position.set(28, 30, -155);
    g.add(this.sunHaloMesh);

    this.sunMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({
        map: this.textures.glowHalo,
        color: 0xffe4a8,
        fog: false,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    );
    this.sunMesh.position.set(28, 30, -153);
    g.add(this.sunMesh);

    // 5. Moon + radial glow halo
    this.moonHaloMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshBasicMaterial({
        map: this.textures.glowHalo,
        color: 0x7cb2ff,
        fog: false,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.moonHaloMesh.position.set(-28, 32, -153);
    g.add(this.moonHaloMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.CircleGeometry(9.5, 28),
      new THREE.MeshBasicMaterial({
        map: this.textures.moonAlbedo,
        fog: false,
        transparent: true,
        opacity: 0,
      }),
    );
    this.moonMesh.position.set(-28, 32, -151);
    g.add(this.moonMesh);

    // 6. Planar Reflector (GPU) + Flow-Map Fresnel River Water Plane
    if (!this.isSoftwareGl) {
      this.waterReflector = new Reflector(new THREE.PlaneGeometry(240, 240), {
        clipBias: 0.003,
        textureWidth: 512,
        textureHeight: 512,
        color: 0x3b6360,
      });
      this.waterReflector.rotation.x = -Math.PI / 2;
      this.waterReflector.position.y = -5.48;
      g.add(this.waterReflector);
    }

    const riverPlane = new THREE.Mesh(new THREE.PlaneGeometry(380, 380, 36, 36), this.mats.waterMat);
    riverPlane.rotation.x = -Math.PI / 2;
    riverPlane.position.y = -5.36;
    riverPlane.receiveShadow = true;
    g.add(riverPlane);

    // Organic sculpted shoreline mounds & mossy terraces in outer diagonal quadrants
    const bankGeo = createCraggyRockGeometry(1.0, 29);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const shelf = new THREE.Mesh(bankGeo, this.mats.cliffRockMat);
        shelf.scale.set(17.5, 2.2, 28.0);
        shelf.position.set(sx * 28.5, -5.15, sz * 36.0);
        shelf.rotation.y = sx * sz * 0.28;
        shelf.receiveShadow = true;
        g.add(shelf);

        const outerBank = new THREE.Mesh(bankGeo, this.mats.cliffRockMat);
        outerBank.scale.set(19.0, 3.2, 32.0);
        outerBank.position.set(sx * 36.0, -4.85, sz * 72.0);
        outerBank.rotation.y = -sx * sz * 0.22;
        outerBank.receiveShadow = true;
        g.add(outerBank);
      }
    }

    // 7. Twin cascading cliff waterfalls
    const wfLeft = buildWaterfallColumn(this.mats, 7.2, 26);
    wfLeft.position.set(-28, 2, -62);
    wfLeft.rotation.y = 0.48;
    const wfRight = buildWaterfallColumn(this.mats, 6.8, 25);
    wfRight.position.set(29, 2, -74);
    wfRight.rotation.y = -0.52;
    this.waterfalls = [wfLeft, wfRight];
    g.add(wfLeft, wfRight);

    // 7b. Side Canopy Volumetric Light Shafts (kept off center lanes for clean sightlines)
    const shaftGeo = new THREE.PlaneGeometry(8.5, 32);
    const beamConfigs: [number, number, number, number, number][] = [
      [-18.5, 11.5, -24, 0.36, -0.26],
      [18.5, 11.5, -32, -0.36, -0.26],
      [-21.0, 12.0, -52, 0.45, -0.22],
      [21.0, 12.0, -58, -0.45, -0.22],
      [-25.5, 10.5, -58, 0.55, -0.18],
      [26.5, 10.5, -68, -0.55, -0.18],
    ];
    for (const [bx, by, bz, rotY, rotZ] of beamConfigs) {
      const s1 = new THREE.Mesh(shaftGeo, this.volumetricMat);
      s1.position.set(bx, by, bz);
      s1.rotation.set(-0.22, rotY, rotZ);
      const s2 = new THREE.Mesh(shaftGeo, this.volumetricMat);
      s2.position.set(bx, by, bz);
      s2.rotation.set(-0.22, rotY + Math.PI * 0.42, rotZ);
      this.volumetricShafts.push(s1, s2);
      g.add(s1, s2);
    }

    // 8. Colossal Ancient Sentinel Statues (subtle twilight sentinel accents)
    const stLeft = buildColossalStatue(this.mats);
    stLeft.position.set(-20, -5.4, -36);
    stLeft.rotation.y = 0.45;
    const stRight = buildColossalStatue(this.mats);
    stRight.position.set(20, -5.4, -48);
    stRight.rotation.y = -0.45;
    this.sentinelStatues = [stLeft, stRight];
    g.add(stLeft, stRight);

    // 9. Instanced Riverbank Boulders & Craggy Cliff Peaks
    const rockGeo = createCraggyRockGeometry(1.75, 51);
    const rocks = new THREE.InstancedMesh(rockGeo, this.mats.cliffRockMat, 32);
    for (let i = 0; i < 32; i++) {
      const sx = i % 2 === 0 ? -1 : 1;
      const sz = i % 4 < 2 ? -1 : 1;
      const rx = sx * (12.5 + (i % 4) * 4.2);
      const rz = sz * (14.5 + Math.floor(i / 4) * 11.5);
      const scx = 0.9 + (i % 3) * 0.65;
      const scy = 0.55 + (i % 4) * 0.36;
      const scz = 1.0 + ((i + 1) % 3) * 0.55;
      _vec3.set(rx, -4.9 + scy * 0.4, rz);
      _scale.set(scx, scy, scz);
      _quat.setFromEuler(new THREE.Euler(0, i * 0.8, 0));
      _mat4.compose(_vec3, _quat, _scale);
      rocks.setMatrixAt(i, _mat4);
    }
    rocks.computeBoundingSphere();
    g.add(rocks);

    const peakGeo = createCraggyRockGeometry(1.0, 17);
    const cliffMasses: [number, number, number, number, number][] = [
      [-56, -80, 22, 30, 0.3],
      [-42, -114, 28, 38, 1.1],
      [52, -86, 24, 32, -0.5],
      [62, -118, 30, 40, 0.8],
      [-66, -46, 21, 25, 1.6],
      [64, -50, 22, 26, -1.2],
      [-60, 64, 24, 28, 0.6],
      [60, 64, 24, 28, -0.6],
    ];
    for (const [x, z, radius, height, rotY] of cliffMasses) {
      const mainPeak = new THREE.Mesh(peakGeo, this.mats.cliffRockMat);
      mainPeak.position.set(x, -6 + height * 0.45, z);
      mainPeak.scale.set(radius * 0.72, height * 0.78, radius * 0.66);
      mainPeak.rotation.set(0.08, rotY, -0.05);

      const shoulder = new THREE.Mesh(peakGeo, this.mats.cliffRockMat);
      shoulder.position.set(x - Math.sign(x) * radius * 0.42, -6 + height * 0.25, z + 6);
      shoulder.scale.set(radius * 0.56, height * 0.48, radius * 0.52);
      shoulder.rotation.set(-0.06, rotY + 1.2, 0.08);

      const ruinCrest = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.34, height * 0.22, 8), this.mats.stoneWall);
      ruinCrest.position.set(x, -6 + height * 0.82, z);
      ruinCrest.rotation.y = rotY;
      g.add(mainPeak, shoulder, ruinCrest);
    }

    // 10. Distant instanced rainforest canopy silhouettes
    const canopyGeo = new THREE.SphereGeometry(4.6, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.78, 13, 8);
    const trees = new THREE.InstancedMesh(canopyGeo, this.mats.leafClusterMat, 60);
    const trunks = new THREE.InstancedMesh(trunkGeo, this.mats.trunkMat, 20);
    const canopyTints = [0xe4f5da, 0xcbe8bc, 0xf2f7d4, 0xb8deba];
    const euler = new THREE.Euler();
    for (let i = 0; i < 20; i++) {
      const sx = i % 2 === 0 ? -1 : 1;
      const sz = i < 14 ? -1 : 1;
      const dist = 24 + (i % 5) * 4.8;
      const z = sz * (15 + (i % 7) * 13.0);
      const ty = -0.8 + (i % 3) * 1.4;

      _vec3.set(sx * dist, ty - 5.4, z);
      _scale.set(1, 1, 1);
      euler.set((i % 3 - 1) * 0.04, i * 0.7, ((i + 1) % 3 - 1) * 0.05);
      _quat.setFromEuler(euler);
      _mat4.compose(_vec3, _quat, _scale);
      trunks.setMatrixAt(i, _mat4);

      for (let c = 0; c < 3; c++) {
        const idx = i * 3 + c;
        const cx = sx * dist + (c === 0 ? -1.4 : c === 1 ? 1.5 : 0.1);
        const cy = ty + (c === 2 ? 2.1 : 0.4 + c * 0.35);
        const cz = z + (c === 0 ? 0.9 : -0.8);
        _vec3.set(cx, cy, cz);
        euler.set((c - 1) * 0.14, i * 0.85 + c * 1.25, 0);
        _quat.setFromEuler(euler);
        const sc = c === 2 ? 0.92 : 0.86 + (i % 3) * 0.14;
        _scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
        _mat4.compose(_vec3, _quat, _scale);
        trees.setMatrixAt(idx, _mat4);
        trees.setColorAt(idx, _color.setHex(canopyTints[(i + c) % canopyTints.length]));
      }
    }
    trees.computeBoundingSphere();
    trunks.computeBoundingSphere();
    if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
    g.add(trunks, trees);

    // 11. Fluttering Jungle Butterflies
    const butterflyColors = [0xffcf40, 0x54d8ff, 0xff7b9c, 0x8cff70];
    const bfAnchors: [number, number, number][] = [
      [-12.6, 2.2, -13.5],
      [12.8, 2.5, -14.2],
      [-14.2, 1.9, -22.4],
      [13.1, 2.4, -24.8],
    ];
    this.butterflies = bfAnchors.map(([x, y, z], i) => {
      const bf = buildButterfly(i * 1.7, x, y, z, butterflyColors[i % butterflyColors.length]);
      g.add(bf.group);
      return bf;
    });

    return g;
  }

  private populateAssetBackdrop(lib: JungleAssetLibrary) {
    const g = this.backdropGroup;

    // LOD Banyan Trees, Ferns, Bioluminescent Flora & Arched Palms from GLBs
    const banyanCoords: [number, number][] = [
      [-17.5, -16],
      [18.5, -18],
      [-21.0, -40],
      [19.5, -42],
      [-18.0, -66],
      [20.5, -68],
      [-20.0, 24],
      [20.0, 24],
    ];
    banyanCoords.forEach(([x, z], i) => {
      const banyanLod = lib.createLODProp('banyan_tree', 44);
      const sc = 0.94 + (i % 2) * 0.16;
      banyanLod.scale.setScalar(sc);
      banyanLod.position.set(x, -5.3, z);
      banyanLod.rotation.y = i * 1.3;
      this.backdropLODs.push(banyanLod);
      g.add(banyanLod);

      const fernLod = lib.createLODProp('jungle_fern', 32);
      fernLod.scale.setScalar(1.3);
      fernLod.position.set(x - Math.sign(x) * 2.4, -4.6, z + 2.1);
      this.backdropLODs.push(fernLod);
      g.add(fernLod);

      const glowMush = buildBioluminescentCluster(this.mats);
      glowMush.position.set(Math.sign(x) * 12.2, -4.6, z - 2.4);
      this.biolumProps.push(glowMush);
      g.add(glowMush);
    });

    for (let i = 0; i < 12; i++) {
      const sx = i % 2 === 0 ? -1 : 1;
      const sz = i < 8 ? -1 : 1;
      const z = sz * (14 + (i % 4) * 18);
      const x = sx * (13.2 + (i % 3) * 3.0);
      const palmLod = lib.createLODProp('palm_tree', 42);
      palmLod.scale.setScalar(0.95 + (i % 3) * 0.15);
      palmLod.position.set(x, -5.4, z);
      palmLod.rotation.y = sx < 0 ? 0.35 + i * 0.5 : Math.PI - 0.35 - i * 0.5;
      this.backdropLODs.push(palmLod);
      g.add(palmLod);
    }

    // Rigged GLB Soaring Jungle Birds
    const birdAnchors: [number, number, number][] = [
      [-12, 12.5, -34],
      [-9, 13.8, -42],
      [14, 14.5, -52],
      [11, 11.2, -28],
      [-18, 16.0, -68],
      [16, 15.2, -76],
    ];
    this.birds = birdAnchors.map(([bx, by, bz], i) => {
      const b = lib.createBirdInstance(i * 1.4, bx, by, bz);
      g.add(b.group);
      return b;
    });

    this.applyJungleAtmosphere(this.activeAtmosphere, 1, true);
  }

  private applyJungleAtmosphere(atm: AtmosphereId, dt: number, instant = false) {
    const cfg = JUNGLE_ATMOSPHERES[atm];
    if (this.skyMat.map !== this.textures.skyByAtmosphere[atm]) {
      this.skyMat.map = this.textures.skyByAtmosphere[atm];
      this.skyMat.needsUpdate = true;
    }

    const alpha = instant ? 1 : Math.min(1, dt * 1.8);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetColor.setHex(cfg.fogColor), alpha);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_targetColor.setHex(cfg.fogColor), alpha);
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, cfg.fogDensity, alpha);
    }

    this.dirLight.color.lerp(_targetColor.setHex(cfg.dirLightColor), alpha);
    this.dirLight.intensity = THREE.MathUtils.lerp(this.dirLight.intensity, cfg.dirLightIntensity, alpha);
    this.hemiLight.color.lerp(_targetColor.setHex(cfg.hemiSky), alpha);
    this.hemiLight.groundColor.lerp(_targetColor.setHex(cfg.hemiGround), alpha);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, cfg.hemiIntensity, alpha);

    for (const pl of this.torchLights) {
      pl.color.lerp(_targetColor.setHex(cfg.lanternColor), alpha);
      pl.intensity = THREE.MathUtils.lerp(pl.intensity, cfg.lanternIntensity, alpha);
    }
    this.mats.lanternGlowMat.color.lerp(_targetColor.setHex(cfg.lanternColor), alpha);

    this.mats.stoneRoad.color.lerp(_targetColor.setHex(cfg.roadTint), alpha);
    this.mats.stoneWall.color.lerp(_targetColor.setHex(cfg.wallTint), alpha);
    this.mats.pillarMat.color.lerp(_targetColor.setHex(cfg.pillarTint), alpha);
    this.mats.waterMat.color.lerp(_targetColor.setHex(cfg.waterColor), alpha);
    this.mats.waterMat.emissive.lerp(_targetColor.setHex(cfg.waterEmissive), alpha);
    this.mats.foliageMat.color.lerp(_targetColor.setHex(cfg.foliageTint), alpha);

    _targetColor.setHex(cfg.botanicalTint);
    this.mats.leafClusterMat.color.lerp(_targetColor, alpha);
    this.mats.palmFrondMat.color.lerp(_targetColor, alpha);
    this.mats.fernMat.color.lerp(_targetColor, alpha);
    this.mats.vineMat.color.lerp(_targetColor, alpha);
    this.mats.cliffRockMat.color.lerp(_targetColor.setHex(cfg.cliffTint), alpha);

    const wRefs = this.mats.waterShaderRefs;
    wRefs.uShallowColor.value.lerp(_targetColor.setHex(cfg.waterColor), alpha);
    wRefs.uDeepColor.value.lerp(_targetColor.setHex(cfg.waterEmissive), alpha);
    wRefs.uSunColor.value.lerp(_targetColor.setHex(cfg.sunColor), alpha);
    wRefs.uSunDir.value.set(cfg.isNight ? -0.35 : 0.35, 0.52, -0.78).normalize();

    const targetRuneGlow = cfg.isNight ? 0.12 : 0.02;
    this.mats.pillarMat.emissive.lerp(_targetColor.setHex(0x2ed8ff), alpha);
    this.mats.pillarMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.mats.pillarMat.emissiveIntensity,
      targetRuneGlow,
      alpha,
    );

    for (const bp of this.biolumProps) bp.visible = true;
    this.mats.biolumMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.mats.biolumMat.emissiveIntensity,
      cfg.isNight ? 0.16 : 0.04,
      alpha,
    );

    const beamHex = cfg.isNight ? 0x7cb8ff : cfg.sunColor;
    const targetBeamOpacity = cfg.isNight ? 0.045 : 0.05;
    (this.volumetricMat.uniforms.uColor.value as THREE.Color).lerp(_targetColor.setHex(beamHex), alpha);
    this.volumetricMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      this.volumetricMat.uniforms.uOpacity.value,
      targetBeamOpacity,
      alpha,
    );

    this.mats.cloudMat.color.lerp(_targetColor.setHex(cfg.cloudColor), alpha);
    this.mats.cloudMat.opacity = THREE.MathUtils.lerp(this.mats.cloudMat.opacity, cfg.cloudOpacity * 0.52, alpha);

    const sunMat = this.sunMesh.material as THREE.MeshBasicMaterial;
    const sunHaloMat = this.sunHaloMesh.material as THREE.MeshBasicMaterial;
    sunMat.color.lerp(_targetColor.setHex(cfg.sunColor), alpha);
    sunMat.opacity = THREE.MathUtils.lerp(sunMat.opacity, cfg.sunOpacity * 0.85, alpha);
    sunHaloMat.opacity = THREE.MathUtils.lerp(sunHaloMat.opacity, cfg.sunOpacity * 0.2, alpha);

    const moonMat = this.moonMesh.material as THREE.MeshBasicMaterial;
    const moonHaloMat = this.moonHaloMesh.material as THREE.MeshBasicMaterial;
    moonMat.opacity = THREE.MathUtils.lerp(moonMat.opacity, cfg.moonOpacity, alpha);
    moonHaloMat.opacity = THREE.MathUtils.lerp(moonHaloMat.opacity, cfg.moonOpacity * 0.2, alpha);

    this.starsMat.opacity = THREE.MathUtils.lerp(this.starsMat.opacity, cfg.starsOpacity, alpha);

    for (const wf of this.waterfalls) wf.visible = true;
    for (const st of this.sentinelStatues) st.visible = cfg.isNight;
  }

  private createSegment(zStart: number): TrackSegment {
    const idx = this.nextSegmentId++;
    const spawnDist = Math.max(0, Math.round(this.distance + this.segments.length * GAME_CONSTANTS.SEGMENT_LENGTH));
    const spawnAtm = getAtmosphereForDistance(spawnDist, this.atmospherePreference, this.unlockedWorlds);
    const charDef = CHARACTER_DEFS[this.currentCharacter];
    const pattern = generateSegmentPattern({
      segmentIndex: idx,
      sinceLastTurn: this.sinceLastTurn,
      sinceLastPowerUp: this.sinceLastPowerUp,
      distanceMeters: spawnDist,
      sinceLastObstacle: this.sinceLastObstacle,
      sinceLastDiamond: this.sinceLastDiamond,
      sinceLastSkyRide: this.sinceLastSkyRide,
      skyRideCount: this.skyRideCount,
      diamondChanceMult: charDef.diamondChanceMult,
    });

    const isTurn =
      pattern.tileKind === 'turn_left' ||
      pattern.tileKind === 'turn_right' ||
      pattern.tileKind === 'turn_fork';
    const isSkyLaunch = pattern.tileKind === 'balloon_launch' || pattern.tileKind === 'glider_launch';
    this.sinceLastTurn = isTurn ? 0 : this.sinceLastTurn + 1;
    this.sinceLastPowerUp = pattern.powerUp ? 0 : this.sinceLastPowerUp + 1;
    this.sinceLastObstacle = pattern.obstacles.length > 0 ? 0 : this.sinceLastObstacle + 1;
    this.sinceLastDiamond = pattern.diamond ? 0 : this.sinceLastDiamond + 1;
    if (isSkyLaunch) {
      this.sinceLastSkyRide = 0;
      this.skyRideCount += 1;
    } else {
      this.sinceLastSkyRide += 1;
    }

    const group = new THREE.Group();
    const len = GAME_CONSTANTS.SEGMENT_LENGTH;
    const roadWidth = pattern.tileKind === 'narrow' ? 3.2 : GAME_CONSTANTS.LANE_WIDTH * 3 + 0.9;
    const flames: TrackSegment['flames'] = [];
    const obstacles: ObstacleInstance[] = [];
    const coins: CoinInstance[] = [];
    const cats: TempleCatRig[] = [];
    const monkeys: MonkeyRig[] = [];
    const lods: THREE.LOD[] = [];
    let launchPad: TrackSegment['launchPad'];

    let cornerPivot: THREE.Group | undefined;
    let turnWings: THREE.Group | undefined;
    let turnExitGroup: THREE.Group | undefined;

    const roadMat = pattern.tileKind === 'narrow' ? this.mats.woodBridgeMat : this.mats.stoneRoad;
    if (pattern.tileKind === 'gap') {
      const partLen = 5.4;
      const nearSlab = new THREE.Mesh(this.trackGeos.gapSlab, this.mats.stoneRoad);
      nearSlab.position.set(0, -0.7, -partLen * 0.5);
      nearSlab.receiveShadow = true;
      const farSlab = new THREE.Mesh(this.trackGeos.gapSlab, this.mats.stoneRoad);
      farSlab.position.set(0, -0.7, -(len - partLen * 0.5));
      farSlab.receiveShadow = true;
      for (const ez of [-partLen + 0.35, -(len - partLen + 0.35)]) {
        const plank = new THREE.Mesh(this.trackGeos.gapCopingWide, this.mats.hazardMat);
        plank.position.set(0, 0.06, ez);
        plank.receiveShadow = true;
        group.add(plank);
        for (const sx of [-1, 1]) {
          const post = new THREE.Mesh(this.trackGeos.gapPost, this.mats.hazardMat);
          post.position.set(sx * (roadWidth * 0.5 + 0.32), 0.48, ez);
          const cap = new THREE.Mesh(this.trackGeos.gapCap, this.mats.dangerRedGlowMat);
          cap.position.set(sx * (roadWidth * 0.5 + 0.32), 1.15, ez);
          group.add(post, cap);
        }
      }
      group.add(nearSlab, farSlab);
    } else if (isTurn) {
      cornerPivot = new THREE.Group();
      cornerPivot.position.set(0, 0, -len * 0.5);
      group.add(cornerPivot);

      const junctionSize = roadWidth + 1.4;
      const halfJ = junctionSize * 0.5;
      const stubLen = len * 0.5 - halfJ;
      const halfW = roadWidth * 0.5 + 0.35;

      const plaza = new THREE.Mesh(this.trackGeos.plazaSlab, this.mats.stoneRoad);
      plaza.position.set(0, -0.7, 0);
      plaza.receiveShadow = true;
      cornerPivot.add(plaza);

      const entryStub = new THREE.Mesh(this.trackGeos.stubSlab, this.mats.stoneRoad);
      entryStub.position.set(0, -0.7, halfJ + stubLen * 0.5);
      entryStub.receiveShadow = true;
      cornerPivot.add(entryStub);
      for (const side of [-1, 1]) {
        const eCurb = new THREE.Mesh(this.trackGeos.stubCurb, this.mats.stoneWall);
        eCurb.position.set(side * halfW, 0.36, halfJ + stubLen * 0.5);
        eCurb.receiveShadow = true;
        cornerPivot.add(eCurb);
      }

      turnExitGroup = new THREE.Group();
      turnExitGroup.visible = false;
      const exitZ = -(len * 0.5 + halfJ + stubLen * 0.5);
      const exitSlab = new THREE.Mesh(this.trackGeos.stubSlab, this.mats.stoneRoad);
      exitSlab.position.set(0, -0.7, exitZ);
      exitSlab.receiveShadow = true;
      turnExitGroup.add(exitSlab);
      for (const side of [-1, 1]) {
        const xCurb = new THREE.Mesh(this.trackGeos.stubCurb, this.mats.stoneWall);
        xCurb.position.set(side * halfW, 0.36, exitZ);
        xCurb.receiveShadow = true;
        turnExitGroup.add(xCurb);
      }
      group.add(turnExitGroup);

      const deadEndWall = new THREE.Mesh(this.trackGeos.deadEndWall, this.mats.stoneWall);
      deadEndWall.position.set(0, 1.1, -(halfJ + 0.55));
      deadEndWall.castShadow = true;
      const deadEndHazard = new THREE.Mesh(this.trackGeos.deadEndHazard, this.mats.hazardMat);
      deadEndHazard.position.set(0, 1.05, -(halfJ + 0.55));
      cornerPivot.add(deadEndWall, deadEndHazard);

      turnWings = new THREE.Group();
      cornerPivot.add(turnWings);
      const wingDirs: (-1 | 1)[] =
        pattern.tileKind === 'turn_left' ? [-1] : pattern.tileKind === 'turn_right' ? [1] : [-1, 1];
      const wingLen = 36;
      for (const dir of wingDirs) {
        const arm = new THREE.Mesh(this.trackGeos.wingArm, this.mats.stoneRoad);
        arm.position.set(dir * (halfJ + wingLen * 0.5), -0.7, 0);
        arm.receiveShadow = true;
        turnWings.add(arm);

        for (const zSide of [-1, 1]) {
          const wCurb = new THREE.Mesh(this.trackGeos.wingCurb, this.mats.stoneWall);
          wCurb.position.set(dir * (halfJ + wingLen * 0.5), 0.36, zSide * (roadWidth * 0.5 + 0.35));
          wCurb.receiveShadow = true;
          turnWings.add(wCurb);
        }

        const wingArch = this.assetLib
          ? this.assetLib.createLODProp('temple_arch', 38)
          : buildTempleArchway(this.mats, roadWidth + 0.6, 5.6);
        wingArch.rotation.y = Math.PI / 2;
        wingArch.position.set(dir * (halfJ + 5.0), 0, 0);
        if (wingArch instanceof THREE.LOD) lods.push(wingArch);
        turnWings.add(wingArch);
      }

      if (pattern.tileKind === 'turn_fork') {
        const chevL = new THREE.Mesh(this.trackGeos.chevronForkPlane, this.mats.chevronLeftMat);
        chevL.rotation.x = -Math.PI / 2;
        chevL.position.set(-1.55, 0.04, 0.4);
        const chevR = new THREE.Mesh(this.trackGeos.chevronForkPlane, this.mats.chevronRightMat);
        chevR.rotation.x = -Math.PI / 2;
        chevR.position.set(1.55, 0.04, 0.4);
        cornerPivot.add(chevL, chevR);
      } else {
        const chevron = new THREE.Mesh(
          this.trackGeos.chevronPlane,
          pattern.tileKind === 'turn_left' ? this.mats.chevronLeftMat : this.mats.chevronRightMat,
        );
        chevron.rotation.x = -Math.PI / 2;
        chevron.position.set(0, 0.04, 0.4);
        cornerPivot.add(chevron);
      }
    } else {
      const slab = new THREE.Mesh(
        pattern.tileKind === 'narrow' ? this.trackGeos.narrowSlab : this.trackGeos.wideSlab,
        roadMat,
      );
      slab.position.set(0, -0.7, -len * 0.5);
      slab.receiveShadow = true;
      group.add(slab);

      if (pattern.tileKind === 'narrow') {
        for (const side of [-1, 1]) {
          for (const pz of [-2.5, -8.0, -13.5]) {
            const post = new THREE.Mesh(this.trackGeos.ropePost, this.mats.trunkMat);
            post.position.set(side * (roadWidth * 0.5 + 0.06), 0.5, pz);
            group.add(post);
          }
        }
      }
    }

    if (pattern.tileKind !== 'gap') {
      for (const sx of [-roadWidth * 0.36, roadWidth * 0.36]) {
        const pier = new THREE.Mesh(this.trackGeos.pier, this.mats.stoneWall);
        pier.position.set(sx, -3.9, -len * 0.5);
        group.add(pier);
      }
    }

    if (pattern.tileKind !== 'narrow' && !isTurn) {
      const halfW = roadWidth * 0.5 + 0.35;
      for (const side of [-1, 1]) {
        if (pattern.tileKind === 'gap') {
          for (const cz of [-2.6, -(len - 2.6)]) {
            const curb = new THREE.Mesh(this.trackGeos.gapCurb, this.mats.stoneWall);
            curb.position.set(side * halfW, 0.36, cz);
            curb.castShadow = true;
            curb.receiveShadow = true;
            group.add(curb);
          }
        } else {
          const curb = new THREE.Mesh(this.trackGeos.wideCurb, this.mats.stoneWall);
          curb.position.set(side * halfW, 0.36, -len * 0.5);
          curb.castShadow = true;
          curb.receiveShadow = true;
          group.add(curb);
        }
      }
    }

    for (const side of [-1, 1]) {
      const brazier = buildBrazierTorch(this.mats);
      const bx = side * (roadWidth * 0.5 + 0.38);
      brazier.group.position.set(bx, pattern.tileKind === 'narrow' ? -0.15 : 0.7, -3.2);
      group.add(brazier.group);
      flames.push({ flame: brazier.flame, core: brazier.core, phase: idx * 1.7 + side });
    }

    // Opening segment framing guardian cats & monkeys
    if (idx === 0) {
      for (const side of [-1, 1]) {
        const cat = buildTempleCat(this.mats, side < 0, 0.4 + side);
        cat.group.position.set(side * (roadWidth * 0.5 + 0.35), 0.72, -13.5);
        cat.group.rotation.y = side < 0 ? 0.65 : -0.65;
        group.add(cat.group);
        cats.push(cat);
      }
      const mLeft = buildMonkeyModel(this.mats, 0.6);
      mLeft.group.position.set(-4.25, 0.72, -6.8);
      mLeft.group.rotation.y = 0.72;
      const mRight = buildMonkeyModel(this.mats, 2.2);
      mRight.group.position.set(4.25, 0.72, -10.2);
      mRight.group.rotation.y = -0.72;
      group.add(mLeft.group, mRight.group);
      monkeys.push(mLeft, mRight);
    }

    // Scenic GLB Archways + Wildlife along straight segments
    if ((idx === 2 || (idx > 2 && idx % 3 === 0)) && pattern.tileKind === 'straight') {
      const arch = this.assetLib
        ? this.assetLib.createLODProp('temple_arch', 40)
        : buildTempleArchway(this.mats, roadWidth + 0.8, 6.2);
      arch.position.set(0, 0, -len + 2.0);
      if (arch instanceof THREE.LOD) lods.push(arch);
      group.add(arch);

      for (const side of [-1, 1]) {
        const cat = buildTempleCat(this.mats, side < 0, idx * 0.9 + side);
        cat.group.position.set(side * (roadWidth * 0.5 + 0.35), 0.72, -len + 4.4);
        cat.group.rotation.y = side < 0 ? 0.55 : -0.55;
        group.add(cat.group);
        cats.push(cat);
      }
    } else if (idx > 2 && idx % 2 === 0 && pattern.tileKind === 'straight') {
      const side = idx % 4 === 0 ? -1 : 1;
      const monkey = buildMonkeyModel(this.mats, idx * 1.3);
      monkey.group.position.set(side * (roadWidth * 0.5 + 0.35), 0.72, -10.5);
      monkey.group.rotation.y = side < 0 ? 0.75 : -0.75;
      group.add(monkey.group);
      monkeys.push(monkey);
    }

    // Roadside GLB LOD Banyans, Palms, Rocks & Ferns
    if (idx >= 2 && idx % 2 === 1 && pattern.tileKind === 'straight' && this.assetLib) {
      const side = idx % 4 === 1 ? -1 : 1;
      const treeLod = this.assetLib.createLODProp(idx % 3 === 0 ? 'banyan_tree' : 'palm_tree', 42);
      treeLod.position.set(side * 12.6, -5.3, -len * 0.5);
      treeLod.rotation.y = side < 0 ? 0.45 : -0.45;
      lods.push(treeLod);
      group.add(treeLod);

      const fernLod = this.assetLib.createLODProp('jungle_fern', 32);
      fernLod.scale.setScalar(1.15);
      fernLod.position.set(-side * 9.8, -4.7, -len * 0.35);
      lods.push(fernLod);
      group.add(fernLod);

      if (idx % 5 === 1) {
        const rockLod = this.assetLib.createLODProp('jungle_rock', 36);
        rockLod.position.set(side * 11.4, -4.8, -len * 0.78);
        rockLod.scale.setScalar(1.25);
        lods.push(rockLod);
        group.add(rockLod);
      }
    }

    // Sky-Ride Launch Dock (Hot-Air Balloon / Sky Glider boarding station)
    if (isSkyLaunch && pattern.skyRide) {
      const dockMat = this.mats.biomeMats[spawnAtm].metal;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 0.6, 0.24, 5.2), this.mats.woodBridgeMat);
      deck.position.set(0, 0.12, -8.0);
      deck.receiveShadow = true;
      const padTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.11, 8, 24), dockMat);
      padTrim.rotation.x = Math.PI / 2;
      padTrim.position.set(0, 0.28, -8.0);
      group.add(deck, padTrim);

      for (const sx of [-roadWidth * 0.42, roadWidth * 0.42]) {
        const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 10), dockMat);
        beacon.position.set(sx, 0.68, -8.0);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), this.mats.biolumMat);
        orb.position.set(sx, 1.55, -8.0);
        group.add(beacon, orb);
      }

      const parkedCraft =
        pattern.skyRide === 'balloon'
          ? buildHotAirBalloon(this.mats, spawnAtm).group
          : buildSkyGlider(this.mats, spawnAtm);
      parkedCraft.position.set(0, pattern.skyRide === 'balloon' ? 0.35 : 0.85, -8.0);
      group.add(parkedCraft);
      launchPad = {
        kind: pattern.skyRide,
        localZ: 8.0,
        triggered: false,
        parkedCraft,
      };
    }

    // Distinct per-biome obstacles so every map has its own recognizable barriers
    for (const spec of pattern.obstacles) {
      if (spec.kind === 'gap') {
        obstacles.push({
          kind: 'gap',
          spanLanes: spec.spanLanes,
          localZ: spec.localZ,
          phaseOffset: 0,
          mesh: new THREE.Object3D(),
          hit: false,
        });
      } else {
        const built = buildBiomeObstacle(this.mats, spec.kind, spawnAtm, roadWidth);
        const isLaneSized = spec.kind === 'pillar' || spec.kind === 'boulder';
        built.group.position.set(isLaneSized ? spec.lane * GAME_CONSTANTS.LANE_WIDTH : 0, 0, -spec.localZ);
        group.add(built.group);
        obstacles.push({
          kind: spec.kind,
          spanLanes: spec.spanLanes,
          localZ: spec.localZ,
          phaseOffset: spec.phaseOffset,
          mesh: built.group,
          pendulumPivot: built.pendulumPivot,
          hit: false,
        });
      }
    }

    // Pooled Gold Coins
    for (const cSpec of pattern.coins) {
      const coinMesh = this.acquireCoinMesh();
      coinMesh.position.set(cSpec.lane * GAME_CONSTANTS.LANE_WIDTH, cSpec.height, -cSpec.localZ);
      group.add(coinMesh);
      coins.push({
        lane: cSpec.lane,
        localZ: cSpec.localZ,
        baseY: cSpec.height,
        mesh: coinMesh,
        collected: false,
      });
    }

    let powerUp: PowerUpInstance | undefined;
    if (pattern.powerUp) {
      const pMesh = buildPowerUpMesh(pattern.powerUp.type);
      pMesh.position.set(pattern.powerUp.lane * GAME_CONSTANTS.LANE_WIDTH, pattern.powerUp.height, -pattern.powerUp.localZ);
      group.add(pMesh);
      powerUp = {
        type: pattern.powerUp.type,
        lane: pattern.powerUp.lane,
        localZ: pattern.powerUp.localZ,
        baseY: pattern.powerUp.height,
        mesh: pMesh,
        collected: false,
      };
    }

    let diamond: DiamondInstance | undefined;
    if (pattern.diamond) {
      const dMesh = buildDiamondMesh();
      dMesh.position.set(pattern.diamond.lane * GAME_CONSTANTS.LANE_WIDTH, pattern.diamond.height, -pattern.diamond.localZ);
      group.add(dMesh);
      diamond = {
        lane: pattern.diamond.lane,
        localZ: pattern.diamond.localZ,
        baseY: pattern.diamond.height,
        mesh: dMesh,
        collected: false,
      };
    }

    group.position.set(0, 0, zStart);
    this.trackGroup.add(group);

    return {
      id: idx,
      tileKind: pattern.tileKind,
      group,
      cornerPivot,
      turnWings,
      turnExitGroup,
      zStart,
      obstacles,
      coins,
      powerUp,
      diamond,
      launchPad,
      flames,
      cats,
      monkeys,
      lods,
      turned: false,
      missedTurnHandled: false,
    };
  }

  private retireSegment(seg: TrackSegment) {
    for (const c of seg.coins) {
      this.releaseCoinMesh(c.mesh);
    }
    this.trackGroup.remove(seg.group);
  }

  private clearSegments() {
    for (const seg of this.segments) {
      this.retireSegment(seg);
    }
    this.segments = [];
  }

  private resetExplorerPose() {
    if (!this.explorer) return;
    this.explorer.root.position.set(0, 0, 0);
    this.explorer.root.rotation.set(0, 0, 0);
    this.explorer.root.scale.set(1, 1, 1);
    this.explorer.shieldAura.visible = false;
    this.explorer.boostTrail.visible = false;
    this.explorer.transitionTo(this.phase === 'title' ? 'idle' : 'run', 0.05, true);
  }

  public resetWorld() {
    this.clearSegments();
    this.nextSegmentId = 0;
    this.sinceLastTurn = 0;
    this.sinceLastPowerUp = 0;
    this.sinceLastObstacle = 99;
    this.sinceLastDiamond = 0;
    this.sinceLastSkyRide = 0;
    this.skyRideCount = 0;
    this.furthestLocalZ = 16;

    this.endSkyRide(true);
    this.skyLandingSafeTimer = 0;

    this.elapsedRun = 0;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.runDiamonds = 0;
    this.runJumps = 0;
    this.runSlides = 0;
    this.runPowerUps = 0;
    this.currentSpeed = GAME_CONSTANTS.START_SPEED;
    this.hitstopTimer = 0;
    this.deathTimer = 0;
    this.pendingDeathReason = null;
    this.reviveUsedThisRun = false;
    this.invincibleTimer = 0;
    this.bannerText = null;
    this.bannerTimer = 0;

    this.activeAtmosphere = getAtmosphereForDistance(0, this.atmospherePreference, this.unlockedWorlds);
    this.audio.setAtmosphere(this.activeAtmosphere);
    this.applyJungleAtmosphere(this.activeAtmosphere, 1, true);

    this.lane = 0;
    this.targetLaneX = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.fastFalling = false;
    this.landAnimTimer = 0;
    this.turnAnimTimer = 0;
    this.stumbleAnimTimer = 0;
    this.stepAccum = 0;
    this.turnVisualAngle = 0;
    this.worldHeading = 0;
    this.turnCameraSwing = 0;
    this.queuedTurn = null;
    this.backdropGroup.rotation.y = 0;
    this.shakeTrauma = 0;

    this.stumbleTimer = 0;
    this.guardianDist = 9.0;
    this.activePowerUps = { magnet: 0, shield: 0, boost: 0, multiplier: 0 };

    for (let i = 0; i < 9; i++) {
      const seg = this.createSegment(this.furthestLocalZ);
      this.segments.push(seg);
      this.furthestLocalZ -= GAME_CONSTANTS.SEGMENT_LENGTH;
    }
    this.syncSegmentVisibility();

    this.resetExplorerPose();
    if (this.explorer) {
      this.explorer.shadow.visible = true;
    }
    if (this.guardian) {
      this.guardian.root.position.set(0, 0, this.guardianDist);
      this.guardian.setLunging(false);
    }
    this.pushHud(true);
  }

  public startGame(fromUserGesture = true) {
    if (!this.assetReady) {
      this.pendingStartGesture = fromUserGesture;
      return;
    }
    if (fromUserGesture) {
      this.audio.unlock();
      this.audio.playUiClick();
    }
    this.phase = 'playing';
    this.resetWorld();
    const charDef = CHARACTER_DEFS[this.currentCharacter];
    this.activatePowerUp(charDef.startPowerUp.type, {
      durationOverride: charDef.startPowerUp.duration,
      silent: true,
    });
    this.showBanner(`${charDef.name} · ${charDef.skillName}`, 1.7);
    this.audio.setGameplayActive(true);
    document.body.dataset.state = 'playing';
    this.pushHud(true);
  }

  public reviveRun() {
    if (this.phase !== 'gameover' || this.reviveUsedThisRun) return;
    this.audio.unlock();
    this.audio.playRevive();

    this.reviveUsedThisRun = true;
    this.phase = 'playing';
    this.deathTimer = 0;
    this.pendingDeathReason = null;
    this.stumbleTimer = 0;
    this.guardianDist = 11.5;
    this.invincibleTimer = GAME_CONSTANTS.REVIVE_INVINCIBLE_SEC;

    this.lane = 0;
    this.targetLaneX = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.fastFalling = false;
    this.landAnimTimer = 0;
    this.turnAnimTimer = 0;
    this.stumbleAnimTimer = 0;
    this.resetExplorerPose();
    this.guardian?.setLunging(false);

    for (const seg of this.segments) {
      for (const obs of seg.obstacles) {
        const oz = seg.zStart - obs.localZ;
        if (oz > -26 && oz < 10) {
          obs.hit = true;
          if (obs.kind !== 'gap') {
            obs.mesh.visible = false;
          }
        }
      }
      if (this.isTurnTile(seg.tileKind) && !seg.turned) {
        const cz = seg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5;
        if (cz > -16 && cz < 12) seg.turned = true;
      }
    }

    this.showBanner('Sanctum Revive · Shielded', 1.6);
    this.spawnBurst(0, 1.2, 0, 24, 0xffd257, 6.4);
    this.audio.setGameplayActive(true);
    document.body.dataset.state = 'playing';
    this.lastTimestamp = performance.now();
    this.pushHud(true);
  }

  public pauseGame() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.audio.setGameplayActive(false);
    document.body.dataset.state = 'paused';
    this.pushHud(true);
  }

  public resumeGame() {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.audio.unlock();
    this.audio.setGameplayActive(true);
    document.body.dataset.state = 'playing';
    this.lastTimestamp = performance.now();
    this.pushHud(true);
  }

  public returnToTitle() {
    this.phase = 'title';
    this.audio.setGameplayActive(false);
    this.resetWorld();
    document.body.dataset.state = 'title';
    this.pushHud(true);
  }

  public setQuality(q: QualityPreset) {
    this.quality = q;
    this.applyQualitySettings(q);
    this.pushHud(true);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.audio.setMuted(muted);
    this.pushHud(true);
  }

  public setMusicEnabled(enabled: boolean) {
    this.audio.setMusicEnabled(enabled);
  }

  public setSfxEnabled(enabled: boolean) {
    this.audio.setSfxEnabled(enabled);
  }

  public setWeatherEnabled(enabled: boolean) {
    this.weatherEnabled = enabled;
    this.pushHud(true);
  }

  public playUiSound(kind: 'click' | 'unlock' | 'claim' = 'click') {
    this.audio.unlock();
    if (kind === 'unlock') this.audio.playUnlock();
    else if (kind === 'claim') this.audio.playMissionClaim();
    else this.audio.playUiClick();
  }

  public setUnlockedWorlds(worlds: AtmosphereId[]) {
    this.unlockedWorlds = worlds.length > 0 ? worlds : ['jungle'];
    const next = getAtmosphereForDistance(this.distance, this.atmospherePreference, this.unlockedWorlds);
    this.activeAtmosphere = next;
    this.audio.setAtmosphere(next);
    this.applyJungleAtmosphere(next, 1, true);
    this.pushHud(true);
  }

  public setAtmospherePreference(pref: AtmospherePreference) {
    this.atmospherePreference = pref;
    const next = getAtmosphereForDistance(this.distance, pref, this.unlockedWorlds);
    this.activeAtmosphere = next;
    this.audio.setAtmosphere(next);
    this.applyJungleAtmosphere(next, 1, true);
    if (this.phase === 'title') {
      this.resetWorld();
    }
    this.renderFrame();
    this.pushHud(true);
  }

  public setCharacterAppearance(charId: CharacterId, accentId: AccentId) {
    this.currentCharacter = charId;
    this.currentAccent = accentId;
    if (this.explorer) {
      this.explorer.setAppearance(charId, accentId);
      this.renderFrame();
    }
    this.pushHud(true);
  }

  private applyQualitySettings(q: QualityPreset) {
    const cfg = QUALITY_SCALE[q];
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
      if (this.waterReflector) this.waterReflector.visible = false;
      this.mats.waterMat.opacity = 0.94;
      this.mats.waterShaderRefs.uReflectMix.value = 0.68;
    } else {
      const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(Math.max(0.5, baseDpr * cfg.scale));
      this.renderer.shadowMap.enabled = cfg.shadows;
      this.dirLight.castShadow = cfg.shadows;
      this.dirLight.shadow.mapSize.set(q === 'ultra' ? 2048 : 1024, q === 'ultra' ? 2048 : 1024);
      if (this.ssaoPass) {
        this.ssaoPass.enabled = q === 'ultra';
      }
      const useReflector = q !== 'low' && Boolean(this.waterReflector);
      if (this.waterReflector) this.waterReflector.visible = useReflector;
      this.mats.waterMat.opacity = useReflector ? 0.68 : 0.94;
      this.mats.waterShaderRefs.uReflectMix.value = useReflector ? 0.36 : 0.66;
    }
    this.container.classList.toggle('sharpen-pass', cfg.sharpen);
    this.handleResize();
  }

  private handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    const pr = this.renderer.getPixelRatio();
    const dw = Math.max(1, Math.floor(w * pr));
    const dh = Math.max(1, Math.floor(h * pr));
    if (this.depthTarget) {
      this.depthTarget.setSize(dw, dh);
    }
    if (this.ssaoPass) {
      this.ssaoPass.uniforms.uResolution.value.set(dw, dh);
    }
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.initialized && !this.disposed) {
      this.renderFrame();
    }
  }

  public triggerLeft() {
    if (this.phase !== 'playing' || this.deathTimer > 0) return;
    if (this.tryExecuteTurn('left')) return;
    if (this.lane > -1) {
      this.lane = (this.lane - 1) as LaneIndex;
      this.targetLaneX = this.lane * GAME_CONSTANTS.LANE_WIDTH;
      this.audio.playLaneSwitch();
    }
  }

  public triggerRight() {
    if (this.phase !== 'playing' || this.deathTimer > 0) return;
    if (this.tryExecuteTurn('right')) return;
    if (this.lane < 1) {
      this.lane = (this.lane + 1) as LaneIndex;
      this.targetLaneX = this.lane * GAME_CONSTANTS.LANE_WIDTH;
      this.audio.playLaneSwitch();
    }
  }

  public triggerJump() {
    if (this.phase !== 'playing' || this.deathTimer > 0) return;
    this.audio.unlock();
    this.jumpBufferTimer = GAME_CONSTANTS.JUMP_BUFFER;
  }

  public triggerSlide() {
    if (this.phase !== 'playing' || this.deathTimer > 0) return;
    this.audio.unlock();
    if (!this.isGrounded) {
      this.fastFalling = true;
      this.playerVy = Math.min(this.playerVy, -18);
    }
    if (this.slideTimer <= 0) {
      this.runSlides++;
    }
    this.slideTimer = GAME_CONSTANTS.SLIDE_DURATION;
    this.audio.playSlide();
    this.spawnBurst(this.playerX, 0.2, 0.2, 6, 0xcab082, 3.0);
  }

  private isTurnTile(kind: TileKind): boolean {
    return kind === 'turn_left' || kind === 'turn_right' || kind === 'turn_fork';
  }

  private syncSegmentVisibility() {
    let blockedAfterTurn = false;
    for (const seg of this.segments) {
      seg.group.visible = !blockedAfterTurn;
      if (this.isTurnTile(seg.tileKind) && !seg.turned) {
        blockedAfterTurn = true;
      }
    }
  }

  private getActiveTurnSegment(): TrackSegment | null {
    for (const seg of this.segments) {
      if (this.isTurnTile(seg.tileKind) && !seg.turned) {
        const centerZ = seg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5;
        if (centerZ >= -30.0 && centerZ <= 6.5) {
          return seg;
        }
      }
    }
    return null;
  }

  private executeTurn(seg: TrackSegment, dir: 'left' | 'right') {
    if (seg.turned) return;
    seg.turned = true;
    this.queuedTurn = null;

    const len = GAME_CONSTANTS.SEGMENT_LENGTH;
    const centerZ = seg.zStart - len * 0.5;
    for (const s of this.segments) {
      s.zStart -= centerZ;
      s.group.position.z = s.zStart;
    }
    this.furthestLocalZ -= centerZ;

    if (seg.cornerPivot) {
      seg.cornerPivot.rotation.y = dir === 'left' ? -Math.PI / 2 : Math.PI / 2;
    }
    if (seg.turnWings) {
      seg.turnWings.visible = false;
    }
    if (seg.turnExitGroup) {
      seg.turnExitGroup.visible = true;
    }

    this.turnCameraSwing = dir === 'left' ? -Math.PI / 2 : Math.PI / 2;
    this.worldHeading += dir === 'left' ? Math.PI / 2 : -Math.PI / 2;
    this.backdropGroup.rotation.y = -(this.worldHeading + this.turnCameraSwing);

    this.turnVisualAngle = dir === 'left' ? 0.35 : -0.35;
    this.turnAnimTimer = 0.34;
    this.turnAnimDir = dir;
    this.lane = 0;
    this.targetLaneX = 0;
    this.playerX = 0;
    this.syncSegmentVisibility();
    this.audio.playTurn();
    this.showBanner(dir === 'left' ? 'Turned Left' : 'Turned Right', 0.9);
    this.spawnBurst(0, 0.6, -0.5, 10, 0xf2b84b, 4.5);
    this.pushHud(true);
  }

  private tryExecuteTurn(dir: 'left' | 'right'): boolean {
    const seg = this.getActiveTurnSegment();
    if (!seg) return false;
    const valid =
      seg.tileKind === 'turn_fork' ||
      (seg.tileKind === 'turn_left' && dir === 'left') ||
      (seg.tileKind === 'turn_right' && dir === 'right');
    if (!valid) return false;

    const centerZ = seg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5;
    if (centerZ >= -9.5) {
      this.executeTurn(seg, dir);
    } else {
      // Allow instant switching between left/right on a fork while queued
      this.queuedTurn = { segId: seg.id, dir };
      this.showBanner(dir === 'left' ? 'Left Turn Queued' : 'Right Turn Queued', 0.8);
      this.pushHud(true);
    }
    return true;
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame();
      return;
    }
    if (this.phase === 'gameover' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame();
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (e.code === 'KeyM') {
      this.setMuted(!this.muted);
      return;
    }

    if (e.code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'gameover')) {
      this.startGame();
      return;
    }

    if (this.phase !== 'playing') return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.triggerLeft();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.triggerRight();
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.triggerJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.triggerSlide();
        break;
    }
  }

  private handleTouchStart(e: TouchEvent) {
    if (e.touches.length === 0) return;
    this.touchActive = true;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  }

  private handleTouchMove(e: TouchEvent) {
    if (e.cancelable) e.preventDefault();
    if (!this.touchActive || e.touches.length === 0) return;
    const dx = e.touches[0].clientX - this.touchStartX;
    const dy = e.touches[0].clientY - this.touchStartY;
    const minSwipe = 28;
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    this.touchActive = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) this.triggerRight();
      else this.triggerLeft();
    } else {
      if (dy < 0) this.triggerJump();
      else this.triggerSlide();
    }
  }

  private handleTouchEnd(e: TouchEvent) {
    if (!this.touchActive || e.changedTouches.length === 0) return;
    this.touchActive = false;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    const dy = e.changedTouches[0].clientY - this.touchStartY;
    const minSwipe = 28;
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) this.triggerRight();
      else this.triggerLeft();
    } else {
      if (dy < 0) this.triggerJump();
      else this.triggerSlide();
    }
  }

  private showBanner(text: string, dur: number) {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  private spawnBurst(x: number, y: number, z: number, count: number, hexColor: number, speed: number) {
    const budget = QUALITY_SCALE[this.quality].particleBudget;
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor % budget;
      this.particleCursor++;
      const p = this.particles[idx];
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + Math.random() * 0.3;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = (Math.random() - 0.5) * speed * 1.4;
      p.vy = (0.3 + Math.random() * 0.9) * speed;
      p.vz = (Math.random() - 0.5) * speed * 1.4;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.sx = 0.65 + Math.random() * 0.85;
      p.sy = p.sx;
      p.sz = p.sx;
      p.gravityScale = 2.2;
      p.color.setHex(hexColor);
    }
  }

  private applyHit(fatal: boolean, reason: DeathReason) {
    if (this.invincibleTimer > 0) return;

    const boostActive = this.activePowerUps.boost > 0;
    const shieldActive = this.activePowerUps.shield > 0;
    const charDef = CHARACTER_DEFS[this.currentCharacter];
    const res = resolveStumbleHit({
      stumbleTimer: this.stumbleTimer,
      shieldActive,
      boostActive,
      fatal,
      stumbleWindowMult: charDef.stumbleWindowMult,
    });

    if (res.shieldConsumed) {
      this.activePowerUps.shield = 0;
      this.audio.playShieldBreak();
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
      this.hitstopTimer = 0.045;
      this.showBanner('Aegis Shattered', 1.1);
      this.spawnBurst(this.playerX, 1.1, 0, 18, 0xe6b84c, 6.2);
      this.pushHud(true);
      return;
    }

    if (res.died) {
      this.audio.playDeath();
      this.audio.setGameplayActive(false);
      this.shakeTrauma = 1.0;
      this.hitstopTimer = 0.065;
      this.deathTimer = 0.65;
      this.pendingDeathReason = reason;
      this.guardianDist = 1.15;
      if (this.explorer) {
        this.explorer.transitionTo(reason === 'chasm' ? 'fall' : 'death', 0.08, true);
      }
      if (this.guardian && reason !== 'chasm') {
        this.guardian.setLunging(true);
      }
      this.spawnBurst(this.playerX, Math.max(0.4, this.playerY + 0.9), 0, 24, 0xd94136, 7.0);
      this.pushHud(true);
      return;
    }

    if (res.newStumbleTimer > this.stumbleTimer) {
      this.stumbleTimer = res.newStumbleTimer;
      this.stumbleAnimTimer = 0.52;
      this.audio.playStumble();
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.68);
      this.hitstopTimer = 0.04;
      this.showBanner('Panther Alerted', 1.4);
      this.spawnBurst(this.playerX, 1.0, 0, 14, 0xd94136, 5.2);
      this.pushHud(true);
    }
  }

  private activatePowerUp(type: PowerUpType, opts?: { durationOverride?: number; silent?: boolean }) {
    const upgrades = this.callbacks.getUpgrades();
    const charDef = CHARACTER_DEFS[this.currentCharacter];
    const dur = opts?.durationOverride ?? getPowerUpDuration(type, upgrades[type] ?? 1) * charDef.powerUpDurMult;
    this.activePowerUps[type] = dur;
    this.powerUpMax[type] = dur;
    if (!opts?.silent) {
      this.runPowerUps++;
      this.audio.playPowerUp();
      const labelMap: Record<PowerUpType, string> = {
        magnet: 'Coin Magnet',
        shield: 'Aegis Shield',
        boost: 'Hyper Boost',
        multiplier: '2x Multiplier',
      };
      const colorMap: Record<PowerUpType, number> = {
        magnet: 0x6ec4e8,
        shield: 0xe6b84c,
        boost: 0xf27835,
        multiplier: 0x7cd179,
      };
      this.showBanner(labelMap[type], 1.15);
      this.spawnBurst(this.playerX, 1.2, 0, 16, colorMap[type], 5.5);
    }
    this.pushHud(true);
  }

  private updateParticles(dt: number) {
    const count = this.particles.length;
    const weatherMode = JUNGLE_ATMOSPHERES[this.activeAtmosphere].weather;
    const spawnChance = !this.weatherEnabled ? 0 : this.isSoftwareGl ? 0.25 : 0.72;

    if (Math.random() < spawnChance) {
      const budget = QUALITY_SCALE[this.quality].particleBudget;
      const p = this.particles[this.particleCursor % budget];
      this.particleCursor++;
      p.active = true;

      if (weatherMode === 'fireflies') {
        p.x = (Math.random() - 0.5) * 16;
        p.y = 0.6 + Math.random() * 4.2;
        p.z = -Math.random() * 32;
        p.vx = (Math.random() - 0.5) * 0.9;
        p.vy = 0.35 + Math.random() * 0.65;
        p.vz = this.phase === 'playing' ? this.currentSpeed * 0.28 : 0.3;
        p.maxLife = 2.0 + Math.random() * 1.2;
        p.life = p.maxLife;
        p.sx = 0.45;
        p.sy = 0.45;
        p.sz = 0.45;
        p.gravityScale = 0;
        p.color.setHex(Math.random() < 0.65 ? 0x5ef2ff : 0x8dffaa);
      } else if (weatherMode === 'embers') {
        p.x = (Math.random() - 0.5) * 16;
        p.y = 0.4 + Math.random() * 3.8;
        p.z = -Math.random() * 30;
        p.vx = (Math.random() - 0.5) * 1.2;
        p.vy = 0.6 + Math.random() * 0.9;
        p.vz = this.phase === 'playing' ? this.currentSpeed * 0.32 : 0.4;
        p.maxLife = 1.6 + Math.random() * 0.9;
        p.life = p.maxLife;
        p.sx = 0.45;
        p.sy = 0.45;
        p.sz = 0.45;
        p.gravityScale = 0;
        p.color.setHex(Math.random() < 0.5 ? 0xff923d : 0xffcf6e);
      } else if (weatherMode === 'mist') {
        p.x = (Math.random() - 0.5) * 18;
        p.y = 0.8 + Math.random() * 4.4;
        p.z = -Math.random() * 32;
        p.vx = (Math.random() - 0.5) * 1.1;
        p.vy = -0.15 + Math.random() * 0.3;
        p.vz = this.phase === 'playing' ? this.currentSpeed * 0.25 : 0.35;
        p.maxLife = 1.9 + Math.random() * 1.1;
        p.life = p.maxLife;
        p.sx = 0.7;
        p.sy = 0.5;
        p.sz = 0.7;
        p.gravityScale = 0;
        p.color.setHex(Math.random() < 0.5 ? 0xc7edff : 0x93d8ff);
      } else if (weatherMode === 'pollen') {
        p.x = (Math.random() - 0.5) * 16;
        p.y = 1.0 + Math.random() * 4.6;
        p.z = -Math.random() * 30;
        p.vx = (Math.random() - 0.5) * 0.7;
        p.vy = -0.25 + Math.random() * 0.45;
        p.vz = this.phase === 'playing' ? this.currentSpeed * 0.28 : 0.35;
        p.maxLife = 1.9 + Math.random() * 1.0;
        p.life = p.maxLife;
        p.sx = 0.48;
        p.sy = 0.48;
        p.sz = 0.48;
        p.gravityScale = 0;
        p.color.setHex(Math.random() < 0.5 ? 0xffdf78 : 0xf2b84b);
      } else {
        p.x = (Math.random() - 0.5) * 16;
        p.y = 1.2 + Math.random() * 5.2;
        p.z = -Math.random() * 30;
        p.vx = (Math.random() - 0.5) * 0.8;
        p.vy = -0.6 + Math.random() * 0.3;
        p.vz = this.phase === 'playing' ? this.currentSpeed * 0.32 : 0.4;
        p.maxLife = 1.8 + Math.random() * 1.1;
        p.life = p.maxLife;
        p.sx = 0.5;
        p.sy = 0.5;
        p.sz = 0.5;
        p.gravityScale = 0;
        p.color.setHex(Math.random() < 0.5 ? 0x99e066 : 0xffe48f);
      }
    }

    // Waterfall mist spray particles
    if (this.weatherEnabled && Math.random() < (this.isSoftwareGl ? 0.16 : 0.48)) {
      const budget = QUALITY_SCALE[this.quality].particleBudget;
      const p = this.particles[this.particleCursor % budget];
      this.particleCursor++;
      const wfSide = Math.random() < 0.5 ? -25.5 : 26.5;
      const wfZ = wfSide < 0 ? -61.5 : -73.5;
      p.active = true;
      p.x = wfSide + (Math.random() - 0.5) * 6.5;
      p.y = -4.8 + Math.random() * 1.4;
      p.z = wfZ + (Math.random() - 0.5) * 4.0;
      p.vx = (Math.random() - 0.5) * 1.6;
      p.vy = 1.4 + Math.random() * 2.2;
      p.vz = (Math.random() - 0.5) * 1.4;
      p.maxLife = 1.1 + Math.random() * 0.7;
      p.life = p.maxLife;
      p.sx = 1.6;
      p.sy = 1.3;
      p.sz = 1.6;
      p.gravityScale = 0;
      p.color.setHex(0xe8fbff);
    }

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0 || p.y < -6) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      if (p.gravityScale > 0) {
        p.vy -= 4.2 * dt * p.gravityScale;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = Math.min(1, p.life / p.maxLife);
      _vec3.set(p.x, p.y, p.z);
      _scale.set(p.sx * t, p.sy * t, p.sz * t);
      _quat.identity();
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
  }

  private startSkyRide(kind: SkyRideKind) {
    this.endSkyRide(true);
    const charDef = CHARACTER_DEFS[this.currentCharacter];
    this.skyRideActive = true;
    this.skyRideKind = kind;
    this.skyRideElapsed = 0;
    this.skyRideDuration = SKY_RIDE_CONSTANTS.DURATION_SEC * charDef.skyRideDurMult;
    this.skyRingSpawnAccum = 0;
    this.slideTimer = 0;
    this.playerVy = 0;
    this.isGrounded = false;
    this.fastFalling = false;

    if (kind === 'balloon') {
      const built = buildHotAirBalloon(this.mats, this.activeAtmosphere);
      this.skyRideCraft = built.group;
      this.skyRideFlame = built.flame;
      this.showBanner('Hot-Air Balloon Sky Cruise', 2.0);
    } else {
      this.skyRideCraft = buildSkyGlider(this.mats, this.activeAtmosphere);
      this.skyRideFlame = null;
      this.showBanner('Sky Glider Flight', 2.0);
    }
    this.scene.add(this.skyRideCraft);
    if (this.explorer) {
      this.explorer.shadow.visible = false;
    }
    this.audio.playBalloonLaunch();
    this.spawnBurst(this.playerX, 1.4, 0, 22, 0xffd257, 6.2);
    this.pushHud(true);
  }

  private endSkyRide(silent = false) {
    if (this.skyRideCraft) {
      this.scene.remove(this.skyRideCraft);
      this.skyRideCraft = null;
      this.skyRideFlame = null;
    }
    for (const r of this.skyRings) {
      this.skyRingsGroup.remove(r.group);
    }
    this.skyRings = [];
    const wasActive = this.skyRideActive;
    this.skyRideActive = false;
    this.skyRideElapsed = 0;
    if (this.explorer) {
      this.explorer.shadow.visible = true;
    }
    if (wasActive && !silent) {
      this.playerY = 0;
      this.playerVy = 0;
      this.isGrounded = true;
      this.landAnimTimer = 0.25;
      this.skyLandingSafeTimer = 2.0;
      this.clearNearbyGroundObstacles(28);
      this.audio.playBalloonLand();
      this.showBanner('Back on the Temple Track!', 1.4);
      this.spawnBurst(this.playerX, 0.5, 0, 14, 0xffd257, 4.5);
      this.pushHud(true);
    }
  }

  private clearNearbyGroundObstacles(aheadMeters: number) {
    for (const seg of this.segments) {
      for (const obs of seg.obstacles) {
        const oz = seg.zStart - obs.localZ;
        if (oz > -aheadMeters && oz < 12) {
          obs.hit = true;
          if (obs.kind !== 'gap') obs.mesh.visible = false;
        }
      }
      if (this.isTurnTile(seg.tileKind) && !seg.turned) {
        const cz = seg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5;
        if (cz > -aheadMeters && cz < 12) {
          this.executeTurn(seg, seg.tileKind === 'turn_right' ? 'right' : 'left');
        }
      }
    }
  }

  private spawnSkyRing(zPos: number) {
    const lane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(Math.random() * 3)];
    const y = SKY_RIDE_CONSTANTS.CRUISE_ALTITUDE + 0.65 + (Math.random() - 0.5) * 0.8;
    const gate = buildSkyRingGate(this.mats);
    const hasDiamond = this.skyRingIndex % 3 === 2;
    let diamondMesh: THREE.Group | undefined;
    if (hasDiamond) {
      diamondMesh = buildDiamondMesh();
      diamondMesh.scale.setScalar(1.25);
      gate.add(diamondMesh);
    }
    this.skyRingIndex++;
    gate.position.set(lane * GAME_CONSTANTS.LANE_WIDTH, y, zPos);
    this.skyRingsGroup.add(gate);
    this.skyRings.push({
      group: gate,
      z: zPos,
      lane,
      y,
      hasDiamond,
      diamondMesh,
      collected: false,
    });
  }

  private updateCameraTitle(time: number) {
    const portraitBoost = this.camera.aspect < 1 ? Math.min(18, (1 - this.camera.aspect) * 30) : 0;
    const sway = Math.sin(time * 0.42) * 1.1;
    this.camera.position.set(sway, 3.6 + Math.sin(time * 0.7) * 0.14, 7.6 + portraitBoost * 0.12);
    this.camera.lookAt(sway * 0.18, 1.85, -14);
    this.camera.fov = 58 + portraitBoost;
    this.camera.updateProjectionMatrix();
  }

  private stepSimulation(rawDt: number) {
    const dt = Math.min(rawDt, 0.05);
    this.worldTime += dt;

    // Update Flow-Map water, wind-swaying foliage, volumetric shafts, and waterfalls
    const waterSpeed = this.phase === 'playing' ? 0.48 + this.currentSpeed * 0.032 : 0.32;
    this.mats.waterShaderRefs.uTime.value = this.worldTime;
    this.mats.waterShaderRefs.uFlowSpeed.value = waterSpeed;
    this.mats.waterfallShaderMat.uniforms.uTime.value = this.worldTime;
    this.mats.windTimeUniform.value = this.worldTime;
    this.volumetricMat.uniforms.uTime.value = this.worldTime;

    // Update LOD distances against camera
    for (const lod of this.backdropLODs) {
      lod.update(this.camera);
    }
    for (const seg of this.segments) {
      if (!seg.group.visible) continue;
      for (const lod of seg.lods) {
        lod.update(this.camera);
      }
    }

    // Drifting sky clouds
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 115) c.group.position.x = -115;
    }

    // Rigged GLB soaring birds
    for (const b of this.birds) {
      b.mixer.update(dt);
      b.group.position.x = b.baseX + Math.sin(this.worldTime * 0.45 + b.phase) * 6.5;
      b.group.position.y = b.baseY + Math.cos(this.worldTime * 0.85 + b.phase) * 1.1;
      b.group.position.z = b.baseZ + Math.cos(this.worldTime * 0.35 + b.phase) * 5.0;
      b.group.rotation.y = Math.cos(this.worldTime * 0.45 + b.phase) * 0.35;
    }

    for (const bf of this.butterflies) {
      const flap = Math.sin(this.worldTime * 16 + bf.phase) * 0.85;
      bf.leftWing.rotation.y = flap;
      bf.rightWing.rotation.y = -flap;
      bf.group.position.x = bf.baseX + Math.sin(this.worldTime * 1.4 + bf.phase) * 0.8;
      bf.group.position.y = bf.baseY + Math.sin(this.worldTime * 2.9 + bf.phase) * 0.35;
      bf.group.position.z = bf.baseZ + Math.cos(this.worldTime * 1.2 + bf.phase) * 0.8;
    }

    for (let i = 0; i < this.torchLights.length; i++) {
      const base = JUNGLE_ATMOSPHERES[this.activeAtmosphere].lanternIntensity;
      const f = Math.max(0.5, base + Math.sin(this.worldTime * 9.5 + i * 2.1) * 0.65 + Math.cos(this.worldTime * 17.3 + i) * 0.3);
      this.torchLights[i].intensity = f;
    }

    for (const seg of this.segments) {
      for (const fl of seg.flames) {
        const sy = 0.85 + Math.sin(this.worldTime * 14 + fl.phase) * 0.22;
        fl.flame.scale.set(1, sy, 1);
        fl.core.scale.set(1, 0.9 + Math.cos(this.worldTime * 19 + fl.phase) * 0.18, 1);
      }
      for (const cat of seg.cats) {
        cat.tail.rotation.y = Math.sin(this.worldTime * 2.8 + cat.phase) * 0.38;
        cat.head.rotation.y = Math.sin(this.worldTime * 1.3 + cat.phase) * 0.25;
      }
      for (const m of seg.monkeys) {
        m.body.position.y = Math.abs(Math.sin(this.worldTime * 4.5 + m.phase)) * 0.15;
        m.leftArm.rotation.x = -0.5 + Math.sin(this.worldTime * 6 + m.phase) * 0.6;
        m.rightArm.rotation.x = -0.5 - Math.sin(this.worldTime * 6 + m.phase) * 0.6;
      }
      for (const obs of seg.obstacles) {
        if (obs.kind === 'pendulum' && obs.pendulumPivot) {
          obs.pendulumPivot.rotation.z = Math.sin(this.worldTime * 2.15 + obs.phaseOffset) * 0.78;
        }
      }
      for (const coin of seg.coins) {
        if (!coin.collected) {
          coin.mesh.rotation.y = this.worldTime * 3.1 + coin.localZ * 0.4;
        }
      }
      if (seg.powerUp && !seg.powerUp.collected) {
        seg.powerUp.mesh.rotation.y = this.worldTime * 2.6;
        seg.powerUp.mesh.position.y = seg.powerUp.baseY + Math.sin(this.worldTime * 3.8) * 0.18;
      }
      if (seg.diamond && !seg.diamond.collected) {
        seg.diamond.mesh.rotation.y = this.worldTime * 3.2;
        seg.diamond.mesh.position.y = seg.diamond.baseY + Math.sin(this.worldTime * 4.2) * 0.16;
      }
    }

    this.updateParticles(dt);

    if (this.phase === 'title') {
      this.applyJungleAtmosphere(this.activeAtmosphere, dt);
      if (this.explorer) {
        this.explorer.transitionTo('idle', 0.18);
        this.explorer.update(dt, 1);
      }
      if (this.guardian) {
        this.guardian.root.visible = false;
      }
      this.updateCameraTitle(this.worldTime);
      return;
    }

    if (this.phase === 'paused' || this.phase === 'gameover') {
      return;
    }

    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.explorer) {
        this.explorer.update(dt, 1);
      }
      if (this.pendingDeathReason === 'chasm') {
        this.playerY -= 16 * dt;
        if (this.explorer) this.explorer.root.position.y = this.playerY;
      }
      if (this.guardian) {
        this.guardian.root.visible = true;
        this.guardian.root.position.z = THREE.MathUtils.damp(this.guardian.root.position.z, 1.0, 10, dt);
        this.guardian.update(dt, 1.15);
      }
      this.updateGameplayCamera(dt);
      if (this.deathTimer <= 0 && this.pendingDeathReason) {
        const reason = this.pendingDeathReason;
        this.pendingDeathReason = null;
        this.phase = 'gameover';
        document.body.dataset.state = 'gameover';
        this.callbacks.onRunEnd({
          score: Math.round(this.score),
          distance: Math.round(this.distance),
          coins: this.runCoins,
          diamonds: this.runDiamonds,
          reason,
          atmosphereName: JUNGLE_ATMOSPHERES[this.activeAtmosphere].name,
          jumps: this.runJumps,
          slides: this.runSlides,
          powerups: this.runPowerUps,
        });
        this.pushHud(true);
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateGameplayCamera(dt);
      return;
    }

    this.elapsedRun += dt;
    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    }
    if (this.stumbleTimer > 0) {
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    }
    if (this.landAnimTimer > 0) this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);
    if (this.turnAnimTimer > 0) this.turnAnimTimer = Math.max(0, this.turnAnimTimer - dt);
    if (this.stumbleAnimTimer > 0) this.stumbleAnimTimer = Math.max(0, this.stumbleAnimTimer - dt);

    (['magnet', 'shield', 'boost', 'multiplier'] as PowerUpType[]).forEach((k) => {
      if (this.activePowerUps[k] > 0) {
        this.activePowerUps[k] = Math.max(0, this.activePowerUps[k] - dt);
      }
    });

    const charDef = CHARACTER_DEFS[this.currentCharacter];
    const boostActive = this.activePowerUps.boost > 0;
    const multActive = this.activePowerUps.multiplier > 0 ? 2 : 1;
    const baseSpeed = computeRunSpeed(this.elapsedRun, boostActive, this.distance, charDef.speedMult);
    this.currentSpeed = this.skyRideActive ? baseSpeed + 3.5 : baseSpeed;

    const stepZ = this.currentSpeed * dt;
    this.distance += stepZ * (boostActive ? 1.35 : 1);
    this.score += computeScoreIncrement(stepZ, 0, multActive) * charDef.scoreMult;

    if (this.skyLandingSafeTimer > 0) {
      this.skyLandingSafeTimer = Math.max(0, this.skyLandingSafeTimer - dt);
    }

    const nextAtm = getAtmosphereForDistance(this.distance, this.atmospherePreference, this.unlockedWorlds);
    if (nextAtm !== this.activeAtmosphere) {
      this.activeAtmosphere = nextAtm;
      this.audio.setAtmosphere(nextAtm);
      this.showBanner(`Entering ${JUNGLE_ATMOSPHERES[nextAtm].name}`, 1.8);
    }
    this.applyJungleAtmosphere(this.activeAtmosphere, dt);

    for (const seg of this.segments) {
      seg.zStart += stepZ;
      seg.group.position.z = seg.zStart;
    }
    this.furthestLocalZ += stepZ;

    while (this.segments.length > 0 && this.segments[0].zStart - GAME_CONSTANTS.SEGMENT_LENGTH > 22) {
      const old = this.segments.shift()!;
      this.retireSegment(old);
      const newSeg = this.createSegment(this.furthestLocalZ);
      this.segments.push(newSeg);
      this.furthestLocalZ -= GAME_CONSTANTS.SEGMENT_LENGTH;
      this.syncSegmentVisibility();
    }

    if (this.queuedTurn && !this.skyRideActive) {
      const qSeg = this.segments.find((s) => s.id === this.queuedTurn!.segId && !s.turned);
      if (!qSeg) {
        this.queuedTurn = null;
      } else if (qSeg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5 >= -9.5) {
        this.executeTurn(qSeg, this.queuedTurn.dir);
      }
    }

    this.playerX = THREE.MathUtils.damp(this.playerX, this.targetLaneX, 14.5, dt);
    this.turnVisualAngle = THREE.MathUtils.damp(this.turnVisualAngle, 0, 9.5, dt);

    if (this.skyRideActive) {
      this.skyRideElapsed += dt;
      const progress = Math.min(1, this.skyRideElapsed / Math.max(1, this.skyRideDuration));
      const skyPhase = getSkyRidePhase(progress);
      this.playerY = computeSkyRideAltitude(progress, SKY_RIDE_CONSTANTS.CRUISE_ALTITUDE);

      if (this.skyRideCraft) {
        this.skyRideCraft.position.set(this.playerX, this.playerY - 0.12, 0);
        this.skyRideCraft.rotation.z = (this.targetLaneX - this.playerX) * -0.095;
        this.skyRideCraft.rotation.x =
          skyPhase === 'ascending' ? 0.08 : skyPhase === 'descending' ? -0.07 : Math.sin(this.worldTime * 2.2) * 0.03;
      }
      if (this.skyRideFlame) {
        const sc = 0.85 + Math.sin(this.worldTime * 26) * 0.25;
        this.skyRideFlame.scale.set(1, sc, 1);
      }

      if (skyPhase === 'cruising') {
        this.skyRingSpawnAccum += dt;
        if (this.skyRingSpawnAccum >= 1.15) {
          this.skyRingSpawnAccum = 0;
          this.spawnSkyRing(-46);
        }
      }

      for (let i = this.skyRings.length - 1; i >= 0; i--) {
        const r = this.skyRings[i];
        r.z += stepZ;
        r.group.position.z = r.z;
        r.group.rotation.z += dt * 1.4;
        if (r.diamondMesh) {
          r.diamondMesh.rotation.y += dt * 3.0;
        }
        if (!r.collected && Math.abs(r.z) < 1.8 && Math.abs(r.group.position.x - this.playerX) < 1.85 && Math.abs(r.y - (this.playerY + 0.8)) < 2.6) {
          r.collected = true;
          r.group.visible = false;
          this.runCoins += 5 * multActive;
          this.score += 75 * multActive * charDef.scoreMult;
          if (r.hasDiamond) {
            this.runDiamonds += 1;
            this.audio.playDiamond();
            this.showBanner('Sky Diamond +1 & +5 Coins', 1.25);
            this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 18, 0x54ecff, 5.5);
          } else {
            this.audio.playSkyRing();
            this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 10, 0xffd257, 4.4);
          }
        }
        if (r.z > 14) {
          this.skyRingsGroup.remove(r.group);
          this.skyRings.splice(i, 1);
        }
      }

      if (progress >= 1) {
        this.endSkyRide(false);
      }
    } else {
      if (this.isGrounded) this.coyoteTimer = GAME_CONSTANTS.COYOTE_TIME;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if (this.coyoteTimer > 0) {
          this.playerVy = GAME_CONSTANTS.JUMP_VELOCITY;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.slideTimer = 0;
          this.fastFalling = false;
          this.landAnimTimer = 0;
          this.runJumps++;
          this.audio.playJump();
          this.spawnBurst(this.playerX, 0.15, 0.2, 6, 0xc9b08a, 2.8);
        }
      }

      if (!this.isGrounded) {
        const grav = this.fastFalling ? GAME_CONSTANTS.FAST_FALL_GRAVITY : GAME_CONSTANTS.GRAVITY;
        this.playerVy -= grav * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= 0) {
          this.playerY = 0;
          this.playerVy = 0;
          this.isGrounded = true;
          this.fastFalling = false;
          this.landAnimTimer = 0.24;
          this.audio.playLand();
          this.spawnBurst(this.playerX, 0.1, 0, 8, 0xbba27d, 3.6);
        }
      }

      if (this.slideTimer > 0) {
        this.slideTimer = Math.max(0, this.slideTimer - dt);
      }
    }

    this.stepAccum += stepZ * 0.62;
    const stride = Math.sin(this.stepAccum);
    const isSliding = !this.skyRideActive && this.slideTimer > 0 && this.isGrounded;

    // Drive GLB SkinnedMesh AnimationMixer state machine
    if (this.explorer) {
      const seatOffset = this.skyRideActive ? (this.skyRideKind === 'balloon' ? 0.18 : -0.1) : 0;
      this.explorer.root.position.set(this.playerX, this.playerY + seatOffset, 0);
      this.explorer.root.rotation.y = this.turnVisualAngle;
      this.explorer.root.rotation.z = (this.targetLaneX - this.playerX) * -0.065;

      const animSpeedScale = THREE.MathUtils.clamp(this.currentSpeed / GAME_CONSTANTS.START_SPEED, 0.9, 1.85);
      if (this.skyRideActive) {
        this.explorer.transitionTo(this.skyRideKind === 'balloon' ? 'idle' : 'jump', 0.14);
        this.explorer.update(dt, 0.7);
      } else if (isSliding) {
        this.explorer.transitionTo('slide', 0.08);
        this.explorer.update(dt, 1.0);
      } else if (!this.isGrounded) {
        this.explorer.transitionTo('jump', 0.08);
        this.explorer.update(dt, 1.0);
      } else if (this.stumbleAnimTimer > 0) {
        this.explorer.transitionTo('stumble', 0.07);
        this.explorer.update(dt, 1.0);
      } else if (this.turnAnimTimer > 0) {
        this.explorer.transitionTo(this.turnAnimDir === 'left' ? 'turn_left' : 'turn_right', 0.07);
        this.explorer.update(dt, 1.0);
      } else if (this.landAnimTimer > 0) {
        this.explorer.transitionTo('land', 0.07);
        this.explorer.update(dt, 1.0);
      } else {
        this.explorer.transitionTo(boostActive || this.currentSpeed > 23 ? 'sprint' : 'run', 0.14);
        this.explorer.update(dt, animSpeedScale);
      }

      if (!this.skyRideActive && this.isGrounded && !isSliding) {
        const curSide = stride >= 0 ? 1 : -1;
        if (curSide !== this.footstepSide) {
          this.footstepSide = curSide;
          this.audio.playFootstep();
          this.spawnBurst(this.playerX + curSide * 0.14, 0.08, 0.2, 3, 0xbca682, 1.9);
        }
      }

      const auraVisible = this.activePowerUps.shield > 0 || this.invincibleTimer > 0;
      this.explorer.shieldAura.visible = auraVisible;
      if (auraVisible) {
        this.explorer.shieldAura.rotation.y += dt * 2.2;
      }
      this.explorer.boostTrail.visible = boostActive;
      if (boostActive) {
        const flick = 0.85 + Math.sin(this.worldTime * 35) * 0.2;
        this.explorer.boostTrail.scale.set(flick, flick, flick);
      }
    }

    // Rigged GLB Demon Panther Guardian chase interpolation
    const targetGuardianZ = this.skyRideActive ? 14.5 : this.stumbleTimer > 0 ? 3.2 : 12.8;
    this.guardianDist = THREE.MathUtils.damp(this.guardianDist, targetGuardianZ, this.stumbleTimer > 0 ? 6.5 : 2.1, dt);
    if (this.guardian) {
      this.guardian.root.visible = !this.skyRideActive && this.guardianDist < 12.2;
      this.guardian.root.position.set(
        THREE.MathUtils.damp(this.guardian.root.position.x, this.playerX, 4.2, dt),
        0,
        this.guardianDist,
      );
      this.guardian.setLunging(false);
      this.guardian.update(dt, THREE.MathUtils.clamp(this.currentSpeed / GAME_CONSTANTS.START_SPEED, 1.0, 1.7));
    }

    // Collisions
    const playerHeight = isSliding ? GAME_CONSTANTS.PLAYER_SLIDE_HEIGHT : GAME_CONSTANTS.PLAYER_STAND_HEIGHT;
    const magnetActive = this.activePowerUps.magnet > 0;

    for (const seg of this.segments) {
      if (seg.launchPad && !seg.launchPad.triggered) {
        const lz = seg.zStart - seg.launchPad.localZ;
        if (Math.abs(lz) < 2.2 && !this.skyRideActive) {
          seg.launchPad.triggered = true;
          seg.launchPad.parkedCraft.visible = false;
          this.startSkyRide(seg.launchPad.kind);
        } else if (!this.skyRideActive) {
          seg.launchPad.parkedCraft.position.y =
            (seg.launchPad.kind === 'balloon' ? 0.35 : 0.85) + Math.sin(this.worldTime * 3.2) * 0.14;
        }
      }

      if (this.isTurnTile(seg.tileKind) && !seg.turned && !seg.missedTurnHandled) {
        const exitZ = seg.zStart - GAME_CONSTANTS.SEGMENT_LENGTH * 0.5 - 2.4;
        if (exitZ > 0.2) {
          seg.missedTurnHandled = true;
          const fallbackDir: 'left' | 'right' = seg.tileKind === 'turn_right' ? 'right' : 'left';
          if (this.skyRideActive || boostActive || this.activePowerUps.shield > 0 || this.invincibleTimer > 0) {
            this.executeTurn(seg, fallbackDir);
            if (!this.skyRideActive) this.showBanner('Auto Turn', 0.85);
          } else {
            this.applyHit(false, 'guardian');
            this.executeTurn(seg, fallbackDir);
          }
        }
      }

      for (const coin of seg.coins) {
        if (coin.collected) continue;
        const cz = seg.zStart - coin.localZ;
        const cx = coin.mesh.position.x;
        const cy = coin.mesh.position.y;
        const dx = cx - this.playerX;
        const dy = cy - (this.playerY + 0.9);
        const dz = cz;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (magnetActive && Math.abs(dz) < GAME_CONSTANTS.MAGNET_RADIUS && distSq < 64) {
          coin.mesh.position.x = THREE.MathUtils.damp(cx, this.playerX, 12, dt);
          coin.mesh.position.y = THREE.MathUtils.damp(cy, this.playerY + 1.0, 12, dt);
        }

        if (distSq < 1.35 || (Math.abs(dz) < 1.0 && Math.abs(dx) < 0.95 && Math.abs(dy) < 1.35)) {
          coin.collected = true;
          coin.mesh.visible = false;
          const prevBucket = Math.floor(this.runCoins / 25);
          this.runCoins += multActive;
          const nextBucket = Math.floor(this.runCoins / 25);
          if (nextBucket > prevBucket) {
            this.score += 150;
            if (this.activePowerUps.shield <= 0) {
              this.activatePowerUp('shield');
            } else {
              this.showBanner('Coin Surge +150', 1.1);
            }
          }
          this.score += computeScoreIncrement(0, 1, multActive) * charDef.scoreMult;
          this.audio.playCoin();
          this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 5, 0xffd66b, 3.2);
        }
      }

      if (seg.powerUp && !seg.powerUp.collected) {
        const pz = seg.zStart - seg.powerUp.localZ;
        const px = seg.powerUp.lane * GAME_CONSTANTS.LANE_WIDTH;
        if (Math.abs(pz) < 1.25 && Math.abs(px - this.playerX) < 1.3 && !this.skyRideActive) {
          seg.powerUp.collected = true;
          seg.powerUp.mesh.visible = false;
          this.activatePowerUp(seg.powerUp.type);
        }
      }

      if (seg.diamond && !seg.diamond.collected) {
        const dz = seg.zStart - seg.diamond.localZ;
        const dx = seg.diamond.mesh.position.x - this.playerX;
        const dy = seg.diamond.mesh.position.y - (this.playerY + 0.9);
        const dSq = dx * dx + dy * dy + dz * dz;
        if (magnetActive && Math.abs(dz) < GAME_CONSTANTS.MAGNET_RADIUS && dSq < 64) {
          seg.diamond.mesh.position.x = THREE.MathUtils.damp(seg.diamond.mesh.position.x, this.playerX, 12, dt);
          seg.diamond.mesh.position.y = THREE.MathUtils.damp(seg.diamond.mesh.position.y, this.playerY + 1.0, 12, dt);
        }
        if (dSq < 1.55 || (Math.abs(dz) < 1.1 && Math.abs(dx) < 1.1 && Math.abs(dy) < 1.5)) {
          seg.diamond.collected = true;
          seg.diamond.mesh.visible = false;
          this.runDiamonds += 1;
          this.score += 100 * multActive * charDef.scoreMult;
          this.audio.playDiamond();
          this.showBanner('Rare Diamond +1', 1.25);
          this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 18, 0x54ecff, 5.8);
          this.pushHud(true);
        }
      }

      if (this.skyRideActive || this.skyLandingSafeTimer > 0) continue;

      for (const obs of seg.obstacles) {
        if (obs.hit) continue;
        const oz = seg.zStart - obs.localZ;
        if (Math.abs(oz) > 1.05 && obs.kind !== 'gap') continue;

        if (obs.kind === 'gap') {
          if (Math.abs(oz) < 2.15 && this.playerY < 0.45 && !boostActive && this.invincibleTimer <= 0) {
            obs.hit = true;
            this.applyHit(true, 'chasm');
          }
        } else if (obs.kind === 'pillar' || obs.kind === 'boulder') {
          const px = obs.spanLanes[0] * GAME_CONSTANTS.LANE_WIDTH;
          if (Math.abs(this.playerX - px) < 1.08) {
            obs.hit = true;
            const grazing = Math.abs(this.playerX - px) > 0.72;
            this.applyHit(!grazing, 'pillar');
          }
        } else if (obs.kind === 'fire_beam' || obs.kind === 'hanging_branch') {
          if (this.playerY + playerHeight > 1.28) {
            obs.hit = true;
            this.applyHit(false, obs.kind === 'fire_beam' ? 'fire' : 'pillar');
          }
        } else if (obs.kind === 'low_wall' || obs.kind === 'fallen_tree' || obs.kind === 'broken_wall') {
          if (this.playerY < 0.86) {
            obs.hit = true;
            this.applyHit(false, 'pillar');
          }
        } else if (obs.kind === 'pendulum' && obs.pendulumPivot) {
          const swingAngle = obs.pendulumPivot.rotation.z;
          const bladeX = Math.sin(swingAngle) * 4.05;
          if (Math.abs(this.playerX - bladeX) < 1.12 && this.playerY < 1.95) {
            obs.hit = true;
            this.applyHit(false, 'pendulum');
          }
        }
      }
    }

    this.updateGameplayCamera(dt);

    const now = performance.now();
    if (now - this.lastHudPush >= 100) {
      this.pushHud(false);
      this.lastHudPush = now;
    }
  }

  private updateGameplayCamera(dt: number) {
    const portraitBoost = this.camera.aspect < 1 ? Math.min(18, (1 - this.camera.aspect) * 30) : 0;
    const boostActive = this.activePowerUps.boost > 0;
    const baseFov = this.skyRideActive ? 70 : boostActive ? 74 : this.stumbleTimer > 0 ? 66 : 62;
    const targetFov = baseFov + portraitBoost;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    this.turnCameraSwing = THREE.MathUtils.damp(this.turnCameraSwing, 0, 14, dt);
    if (Math.abs(this.turnCameraSwing) < 0.001) this.turnCameraSwing = 0;
    this.backdropGroup.rotation.y = -(this.worldHeading + this.turnCameraSwing);

    const shake = this.shakeTrauma * this.shakeTrauma;
    const sx = (Math.random() - 0.5) * 0.45 * shake;
    const sy = (Math.random() - 0.5) * 0.35 * shake;

    const desiredX = this.playerX * 0.62 + sx;
    const desiredY = this.skyRideActive
      ? this.playerY + 5.6 + sy
      : 5.25 + this.playerY * 0.45 + sy;
    const desiredZ = (this.skyRideActive ? 12.6 : 7.9) + portraitBoost * 0.14;

    const cosA = Math.cos(this.turnCameraSwing);
    const sinA = Math.sin(this.turnCameraSwing);
    const camX = desiredX * cosA + desiredZ * sinA;
    const camZ = -desiredX * sinA + desiredZ * cosA;

    const lx = this.playerX * 0.42;
    const lz = this.skyRideActive ? -20.0 : -13.0;
    const lookX = lx * cosA + lz * sinA;
    const lookZ = -lx * sinA + lz * cosA;
    const lookY = this.skyRideActive ? this.playerY + 1.15 : 1.35 + this.playerY * 0.35;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 16, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 12, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 16, dt);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, this.turnVisualAngle * 0.14, 9, dt);
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  private pushHud(force: boolean) {
    if (!force && this.phase !== 'playing') return;
    const turnSeg = this.phase === 'playing' && !this.skyRideActive ? this.getActiveTurnSegment() : null;
    const turnPrompt = turnSeg
      ? turnSeg.tileKind === 'turn_fork'
        ? 'fork'
        : turnSeg.tileKind === 'turn_left'
          ? 'left'
          : 'right'
      : null;
    const cfg = JUNGLE_ATMOSPHERES[this.activeAtmosphere];
    this.callbacks.onHudUpdate({
      phase: this.phase,
      score: Math.round(this.score),
      distance: Math.round(this.distance),
      runCoins: this.runCoins,
      runDiamonds: this.runDiamonds,
      speed: Math.round(this.currentSpeed),
      multiplier: this.activePowerUps.multiplier > 0 ? 2 : 1,
      stumbleRemaining: this.stumbleTimer,
      invincibleTimer: this.invincibleTimer,
      reviveUsedThisRun: this.reviveUsedThisRun,
      activePowerUps: { ...this.activePowerUps },
      powerUpMax: { ...this.powerUpMax },
      turnPrompt,
      queuedTurnDir: this.queuedTurn ? this.queuedTurn.dir : null,
      deathReason: this.pendingDeathReason,
      quality: this.quality,
      muted: this.muted,
      bannerText: this.bannerText,
      atmosphere: this.activeAtmosphere,
      atmosphereName: cfg.name,
      weather: cfg.weather,
      coinMeter: (this.runCoins % 25) / 25,
      characterSkillName: CHARACTER_DEFS[this.currentCharacter].skillName,
      skyRideActive: this.skyRideActive,
      skyRideKind: this.skyRideActive ? this.skyRideKind : null,
      skyRideProgress: this.skyRideActive
        ? Math.min(1, this.skyRideElapsed / Math.max(1, this.skyRideDuration))
        : 0,
      assetReady: this.assetReady,
      loadProgress: this.loadProgress,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private renderFrame() {
    if (!this.isSoftwareGl && this.composer && this.quality !== 'low') {
      if (this.ssaoPass?.enabled && this.depthTarget && this.depthMaterial) {
        const prevBg = this.scene.background;
        const prevFog = this.scene.fog;
        const prevOverride = this.scene.overrideMaterial;
        const prevTarget = this.renderer.getRenderTarget();

        this.scene.background = null;
        this.scene.fog = null;
        this.scene.overrideMaterial = this.depthMaterial;
        this.renderer.setRenderTarget(this.depthTarget);
        this.renderer.setClearColor(0xffffff, 1);
        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);

        this.renderer.setRenderTarget(prevTarget);
        this.scene.overrideMaterial = prevOverride;
        this.scene.fog = prevFog;
        this.scene.background = prevBg;
        this.ssaoPass.uniforms.tDepth.value = this.depthTarget.texture;
      }
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;

      this.stepSimulation(dt);
      this.renderFrame();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.container.removeEventListener('touchstart', this.onTouchStartBound);
    this.container.removeEventListener('touchmove', this.onTouchMoveBound);
    this.container.removeEventListener('touchend', this.onTouchEndBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.clearSegments();
    Object.values(this.trackGeos).forEach((g) => g.dispose());
    this.explorer?.dispose();
    this.audio.dispose();
    this.volumetricMat.dispose();
    this.waterReflector?.dispose();
    this.depthTarget?.dispose();
    this.depthMaterial?.dispose();
    this.composer?.dispose();
    this.textures.dispose();
    this.mats.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
