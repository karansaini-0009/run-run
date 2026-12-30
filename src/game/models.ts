import * as THREE from 'three';
import type { TempleTextureSet } from './textures';
import {
  applyFoliageWindShader,
  applyRoadContactAOShader,
  applyWaterFlowShader,
  createWaterfallShaderMaterial,
  type WaterShaderRefs,
} from './shaders';
import {
  ACCENT_DEFS,
  CHARACTER_DEFS,
  type AccentId,
  type AtmosphereId,
  type CharacterId,
  type ObstacleKind,
  type PowerUpType,
} from './rules';

export interface ExplorerRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftUpperArm: THREE.Group;
  leftForearm: THREE.Group;
  rightUpperArm: THREE.Group;
  rightForearm: THREE.Group;
  leftThigh: THREE.Group;
  leftShin: THREE.Group;
  rightThigh: THREE.Group;
  rightShin: THREE.Group;
  scarfTail: THREE.Mesh;
  shieldAura: THREE.Mesh;
  boostTrail: THREE.Mesh;
  dispose: () => void;
}

export interface GuardianRig {
  root: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
}

export interface TempleCatRig {
  group: THREE.Group;
  tail: THREE.Group;
  head: THREE.Group;
  phase: number;
}

export interface MonkeyRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  tail: THREE.Group;
  phase: number;
}

export interface BirdRig {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  phase: number;
  baseX: number;
  baseY: number;
  baseZ: number;
}

export interface ButterflyRig {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  phase: number;
  baseX: number;
  baseY: number;
  baseZ: number;
}

export interface SharedMaterials {
  stoneRoad: THREE.MeshStandardMaterial;
  woodBridgeMat: THREE.MeshStandardMaterial;
  mudBankMat: THREE.MeshStandardMaterial;
  stoneWall: THREE.MeshStandardMaterial;
  pillarMat: THREE.MeshStandardMaterial;
  bronzeMat: THREE.MeshStandardMaterial;
  darkIronMat: THREE.MeshStandardMaterial;
  steelBladeMat: THREE.MeshStandardMaterial;
  goldCoinMat: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  dangerRedGlowMat: THREE.MeshStandardMaterial;
  ivoryMat: THREE.MeshStandardMaterial;
  crimsonFlagMat: THREE.MeshStandardMaterial;
  flameMat: THREE.MeshBasicMaterial;
  emberCoreMat: THREE.MeshBasicMaterial;
  lanternGlowMat: THREE.MeshBasicMaterial;
  leafClusterMat: THREE.MeshStandardMaterial;
  palmFrondMat: THREE.MeshStandardMaterial;
  fernMat: THREE.MeshStandardMaterial;
  vineMat: THREE.MeshStandardMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  bloomMat: THREE.MeshStandardMaterial;
  biolumMat: THREE.MeshStandardMaterial;
  waterMat: THREE.MeshStandardMaterial;
  waterShaderRefs: WaterShaderRefs;
  waterfallShaderMat: THREE.ShaderMaterial;
  cloudMat: THREE.MeshBasicMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  chevronLeftMat: THREE.MeshBasicMaterial;
  chevronRightMat: THREE.MeshBasicMaterial;
  cliffRockMat: THREE.MeshStandardMaterial;
  catDarkMat: THREE.MeshStandardMaterial;
  catJadeMat: THREE.MeshStandardMaterial;
  catEyeMat: THREE.MeshBasicMaterial;
  monkeyFurMat: THREE.MeshStandardMaterial;
  monkeyFaceMat: THREE.MeshStandardMaterial;
  fabricNormal: THREE.Texture;
  windTimeUniform: { value: number };
  biomeMats: Record<
    AtmosphereId,
    {
      primary: THREE.MeshStandardMaterial;
      accent: THREE.MeshStandardMaterial;
      trim: THREE.MeshStandardMaterial;
      metal: THREE.MeshStandardMaterial;
    }
  >;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createSharedMaterials(tex: TempleTextureSet): SharedMaterials {
  const windTimeUniform = { value: 0 };

  const stoneRoad = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneAlbedo,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    displacementMap: tex.stoneDisplacement,
    displacementScale: 0.055,
    displacementBias: -0.025,
    roughnessMap: tex.stoneRoughness,
    aoMap: tex.stoneAO,
    aoMapIntensity: 0.85,
    roughness: 0.84,
    metalness: 0.06,
  });
  applyRoadContactAOShader(stoneRoad);

  const woodBridgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodBridgeAlbedo,
    normalMap: tex.woodBridgeNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: tex.woodBridgeRoughness,
    aoMap: tex.woodBridgeAO,
    aoMapIntensity: 0.82,
    roughness: 0.88,
    metalness: 0.05,
  });

  const mudBankMat = new THREE.MeshStandardMaterial({
    color: 0xc2b59f,
    map: tex.mudAlbedo,
    normalMap: tex.mudNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.9,
    metalness: 0.04,
  });

  const stoneWall = new THREE.MeshStandardMaterial({
    color: 0xd4cbb4,
    map: tex.wallMossAlbedo,
    normalMap: tex.wallNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: tex.wallAO,
    aoMapIntensity: 0.78,
    roughness: 0.88,
    metalness: 0.04,
  });

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xdfd4bc,
    map: tex.pillarAlbedo,
    normalMap: tex.pillarNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    emissive: new THREE.Color(0x1f9ce8),
    emissiveMap: tex.runeEmissive,
    emissiveIntensity: 0.02,
    roughness: 0.72,
    metalness: 0.1,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc9923d,
    roughness: 0.24,
    metalness: 0.9,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x26282b,
    roughness: 0.36,
    metalness: 0.84,
  });

  const steelBladeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e1e8,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x161d26,
    emissiveIntensity: 0.02,
  });

  const goldCoinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.coinAlbedo,
    roughness: 0.34,
    metalness: 0.82,
    emissive: 0x6b4104,
    emissiveIntensity: 0.03,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.barrierHazard,
    roughness: 0.48,
    metalness: 0.12,
  });

  const dangerRedGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd9261b,
    roughness: 0.42,
    metalness: 0.1,
  });

  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf4ebd4,
    roughness: 0.46,
    metalness: 0.06,
  });

  const crimsonFlagMat = new THREE.MeshStandardMaterial({
    color: 0xd9261b,
    roughness: 0.48,
    metalness: 0.06,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff8c24,
    transparent: true,
    opacity: 0.94,
  });

  const emberCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff099,
  });

  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
  });

  // Alpha-masked foliage materials (transparent: false + alphaTest eliminates depth-sorting pops & casts real shadows!)
  const leafClusterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.leafClusterAlbedo,
    alphaMap: tex.leafClusterAlpha,
    alphaTest: 0.42,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  });
  applyFoliageWindShader(leafClusterMat, windTimeUniform, 0.09);

  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.palmFrondAlbedo,
    alphaMap: tex.palmFrondAlpha,
    alphaTest: 0.4,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.66,
    metalness: 0.02,
  });
  applyFoliageWindShader(palmFrondMat, windTimeUniform, 0.14);

  const fernMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.fernAlbedo,
    alphaMap: tex.fernAlpha,
    alphaTest: 0.42,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.0,
  });
  applyFoliageWindShader(fernMat, windTimeUniform, 0.07);

  const vineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.vineAlbedo,
    alphaMap: tex.vineAlpha,
    alphaTest: 0.4,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.0,
  });
  applyFoliageWindShader(vineMat, windTimeUniform, 0.12);

  // Subtle shaded fallback canopy core for distant instanced treeline silhouettes
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x3b7336,
    map: tex.leafClusterAlbedo,
    normalMap: tex.wallNormal,
    roughness: 0.84,
    metalness: 0.0,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x997c62,
    map: tex.barkAlbedo,
    normalMap: tex.barkNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    displacementMap: tex.barkDisplacement,
    displacementScale: 0.035,
    displacementBias: -0.015,
    roughness: 0.92,
    metalness: 0.0,
  });

  const bloomMat = new THREE.MeshStandardMaterial({
    color: 0xf7a440,
    emissive: 0x5c3608,
    emissiveIntensity: 0.08,
    roughness: 0.48,
  });

  const biolumMat = new THREE.MeshStandardMaterial({
    color: 0x3ef0ff,
    emissive: 0x1ee6ff,
    emissiveIntensity: 0.14,
    roughness: 0.35,
    metalness: 0.05,
  });

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x167870,
    map: tex.waterAlbedo,
    normalMap: tex.waterNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.22,
    metalness: 0.24,
    emissive: 0x0a3832,
    emissiveIntensity: 0.06,
    transparent: true,
    opacity: 0.92,
  });
  const waterShaderRefs = applyWaterFlowShader(waterMat, tex.waterFlowMap, tex.waterNormal);

  const waterfallShaderMat = createWaterfallShaderMaterial(tex.waterfallAlbedo, tex.waterFlowMap);

  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xfff3db,
    map: tex.glowHalo,
    transparent: true,
    opacity: 0.42,
    fog: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: tex.shadowDisc,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });

  const chevronLeftMat = new THREE.MeshBasicMaterial({
    map: tex.turnChevronLeft,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const chevronRightMat = new THREE.MeshBasicMaterial({
    map: tex.turnChevronRight,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const cliffRockMat = new THREE.MeshStandardMaterial({
    color: 0x827868,
    map: tex.cliffAlbedo,
    normalMap: tex.cliffNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.93,
    metalness: 0.03,
  });

  const catDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1d1b22,
    roughness: 0.62,
    metalness: 0.14,
  });

  const catJadeMat = new THREE.MeshStandardMaterial({
    color: 0x2f6b56,
    normalMap: tex.stoneNormal,
    roughness: 0.4,
    metalness: 0.35,
  });

  const catEyeMat = new THREE.MeshBasicMaterial({
    color: 0xffe46b,
  });

  const monkeyFurMat = new THREE.MeshStandardMaterial({
    color: 0x6b4528,
    roughness: 0.85,
    metalness: 0.02,
  });

  const monkeyFaceMat = new THREE.MeshStandardMaterial({
    color: 0xd9a882,
    roughness: 0.7,
  });

  const all: THREE.Material[] = [
    stoneRoad,
    woodBridgeMat,
    mudBankMat,
    stoneWall,
    pillarMat,
    bronzeMat,
    darkIronMat,
    steelBladeMat,
    goldCoinMat,
    hazardMat,
    dangerRedGlowMat,
    ivoryMat,
    crimsonFlagMat,
    flameMat,
    emberCoreMat,
    lanternGlowMat,
    leafClusterMat,
    palmFrondMat,
    fernMat,
    vineMat,
    foliageMat,
    trunkMat,
    bloomMat,
    biolumMat,
    waterMat,
    waterfallShaderMat,
    cloudMat,
    contactShadowMat,
    chevronLeftMat,
    chevronRightMat,
    cliffRockMat,
    catDarkMat,
    catJadeMat,
    catEyeMat,
    monkeyFurMat,
    monkeyFaceMat,
  ];

  const biomeSpecs: Record<
    AtmosphereId,
    { primary: number; accent: number; trim: number; metal: number; emissive?: number }
  > = {
    jungle: { primary: 0x2d5e43, accent: 0xd98a2b, trim: 0xf4ebd4, metal: 0xc9923d },
    crimson: { primary: 0x993d24, accent: 0xff6b2b, trim: 0xf7d7a8, metal: 0x5c3728, emissive: 0x451203 },
    sapphire: { primary: 0x2d5b7a, accent: 0x45d6ff, trim: 0xeaf8ff, metal: 0xb9ccd9, emissive: 0x0a3852 },
    moonlit: { primary: 0x222a40, accent: 0x52c4ff, trim: 0xd6e6ff, metal: 0x7385a8, emissive: 0x153b6e },
    kingdom: { primary: 0xc9ae79, accent: 0xd93829, trim: 0xfff5db, metal: 0xe0a938 },
  };
  const biomeMats = {} as SharedMaterials['biomeMats'];
  (Object.keys(biomeSpecs) as AtmosphereId[]).forEach((atm) => {
    const sp = biomeSpecs[atm];
    const primary = new THREE.MeshStandardMaterial({
      color: sp.primary,
      normalMap: tex.pillarNormal,
      roughness: 0.62,
      metalness: 0.14,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: sp.accent,
      emissive: sp.emissive ?? 0x000000,
      emissiveIntensity: sp.emissive ? 0.18 : 0.0,
      roughness: 0.42,
      metalness: 0.22,
    });
    const trim = new THREE.MeshStandardMaterial({
      color: sp.trim,
      roughness: 0.38,
      metalness: 0.12,
    });
    const metal = new THREE.MeshStandardMaterial({
      color: sp.metal,
      roughness: 0.26,
      metalness: 0.85,
    });
    biomeMats[atm] = { primary, accent, trim, metal };
    all.push(primary, accent, trim, metal);
  });

  return {
    stoneRoad,
    woodBridgeMat,
    mudBankMat,
    stoneWall,
    pillarMat,
    bronzeMat,
    darkIronMat,
    steelBladeMat,
    goldCoinMat,
    hazardMat,
    dangerRedGlowMat,
    ivoryMat,
    crimsonFlagMat,
    flameMat,
    emberCoreMat,
    lanternGlowMat,
    leafClusterMat,
    palmFrondMat,
    fernMat,
    vineMat,
    foliageMat,
    trunkMat,
    bloomMat,
    biolumMat,
    waterMat,
    waterShaderRefs,
    waterfallShaderMat,
    cloudMat,
    contactShadowMat,
    chevronLeftMat,
    chevronRightMat,
    cliffRockMat,
    catDarkMat,
    catJadeMat,
    catEyeMat,
    monkeyFurMat,
    monkeyFaceMat,
    fabricNormal: tex.fabricNormal,
    windTimeUniform,
    biomeMats,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

function createBeveledBlockGeo(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  bevelSize = 0.03,
  bevelThickness = 0.03,
): THREE.BufferGeometry {
  const w = Math.max(0.02, width - bevelSize * 2);
  const h = Math.max(0.02, height - bevelSize * 2);
  const d = Math.max(0.02, depth - bevelThickness * 2);
  const r = Math.min(radius, w * 0.48, h * 0.48);
  const hw = w * 0.5;
  const hh = h * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

export function buildExplorerModel(
  mats: SharedMaterials,
  charId: CharacterId = 'aria',
  accentId: AccentId = 'crimson',
): ExplorerRig {
  const def = CHARACTER_DEFS[charId];
  const acc = ACCENT_DEFS[accentId];

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.9, 0);
  root.add(pelvis);

  const tunicMat = new THREE.MeshStandardMaterial({
    color: def.tunicColor,
    normalMap: mats.fabricNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.82,
    metalness: 0.03,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: def.pantsColor,
    normalMap: mats.fabricNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.88,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: def.skinColor, roughness: 0.54, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: def.hairColor, roughness: 0.58, metalness: 0.08 });
  const bootMat = new THREE.MeshStandardMaterial({ color: def.bootColor, roughness: 0.44, metalness: 0.14 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.88, metalness: 0.05 });
  const packMat = new THREE.MeshStandardMaterial({
    color: def.packColor,
    normalMap: mats.fabricNormal,
    roughness: 0.52,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: acc.color,
    normalMap: mats.fabricNormal,
    roughness: 0.68,
    metalness: 0.05,
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: def.bootColor, roughness: 0.56, metalness: 0.08 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf9f9f9 });
  const irisMat = new THREE.MeshBasicMaterial({ color: charId === 'sora' ? 0x2f7ec7 : 0x3b6e4c });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x151312 });
  const ownedMats = [
    tunicMat,
    pantsMat,
    skinMat,
    hairMat,
    bootMat,
    soleMat,
    packMat,
    accentMat,
    gloveMat,
    eyeWhiteMat,
    irisMat,
    pupilMat,
  ];

  // Sculpted athletic hips, contoured utility belt, beveled brass buckle & rounded hip satchel
  const hipGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.09),
      new THREE.Vector2(0.175, -0.085),
      new THREE.Vector2(0.195, 0.0),
      new THREE.Vector2(0.18, 0.09),
      new THREE.Vector2(0.0, 0.095),
    ],
    18,
  );
  hipGeo.scale(1.15, 1, 0.84);
  const hipMesh = new THREE.Mesh(hipGeo, pantsMat);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  const beltCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.065, -0.175),
      new THREE.Vector3(0.17, 0.065, -0.125),
      new THREE.Vector3(0.225, 0.065, 0),
      new THREE.Vector3(0.165, 0.065, 0.13),
      new THREE.Vector3(0, 0.065, 0.172),
      new THREE.Vector3(-0.165, 0.065, 0.13),
      new THREE.Vector3(-0.225, 0.065, 0),
      new THREE.Vector3(-0.17, 0.065, -0.125),
    ],
    true,
  );
  const belt = new THREE.Mesh(new THREE.TubeGeometry(beltCurve, 24, 0.036, 8, true), packMat);
  pelvis.add(belt);

  const beltBuckle = new THREE.Mesh(createBeveledBlockGeo(0.095, 0.072, 0.036, 0.02, 0.012, 0.012), mats.bronzeMat);
  beltBuckle.position.set(0, 0.068, -0.185);
  const pouch = new THREE.Mesh(createBeveledBlockGeo(0.095, 0.135, 0.115, 0.03, 0.018, 0.018), packMat);
  pouch.position.set(-0.23, 0.01, 0.02);
  pouch.rotation.z = 0.08;
  const pouchLatch = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mats.bronzeMat);
  pouchLatch.position.set(-0.275, 0.01, 0.02);
  pelvis.add(beltBuckle, pouch, pouchLatch);

  // Flowing curved, tapered cloth sash ribbon (pivoted at top waist attachment y=0)
  const sashGeo = new THREE.PlaneGeometry(0.13, 0.46, 3, 10);
  const sashPos = sashGeo.attributes.position;
  for (let i = 0; i < sashPos.count; i++) {
    const px = sashPos.getX(i);
    const py = sashPos.getY(i);
    const t = (0.23 - py) / 0.46; // 0 at top -> 1 at bottom tip
    const taper = 1.0 - t * 0.48;
    const waveZ = Math.sin(t * Math.PI * 1.6) * 0.045 + t * t * 0.05;
    sashPos.setXYZ(i, px * taper, py - 0.23, waveZ);
  }
  sashGeo.computeVertexNormals();
  const doubleSashMat = accentMat.clone();
  doubleSashMat.side = THREE.DoubleSide;
  ownedMats.push(doubleSashMat);
  const scarfTail = new THREE.Mesh(sashGeo, doubleSashMat);
  scarfTail.position.set(0.16, 0.06, 0.16);
  scarfTail.rotation.x = 0.3;
  scarfTail.rotation.z = -0.14;
  scarfTail.castShadow = true;
  pelvis.add(scarfTail);

  // Sculpted Athletic Upper Torso (Lathe ribcage + tailored expedition vest lapels + curved bandolier)
  const torso = new THREE.Group();
  torso.position.set(0, 0.1, 0);
  pelvis.add(torso);

  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.172, 0.14),
    new THREE.Vector2(0.195, 0.28),
    new THREE.Vector2(0.238, 0.44),
    new THREE.Vector2(0.205, 0.525),
    new THREE.Vector2(0.088, 0.565),
    new THREE.Vector2(0.0, 0.565),
  ];
  const chestGeo = new THREE.LatheGeometry(torsoPts, 20);
  chestGeo.scale(1.18, 1.0, 0.78);
  const chestMesh = new THREE.Mesh(chestGeo, tunicMat);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Sculpted vest lapels framing the chest
  for (const sx of [-1, 1]) {
    const lapelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.095, 0.53, -0.075),
      new THREE.Vector3(sx * 0.115, 0.36, -0.165),
      new THREE.Vector3(sx * 0.08, 0.16, -0.155),
      new THREE.Vector3(sx * 0.065, 0.04, -0.142),
    ]);
    const lapel = new THREE.Mesh(new THREE.TubeGeometry(lapelCurve, 12, 0.026, 8, false), packMat);
    torso.add(lapel);
  }

  // Curved diagonal leather expedition strap wrapping smoothly over chest & back
  const strapCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.185, 0.5, -0.03),
      new THREE.Vector3(-0.08, 0.38, -0.175),
      new THREE.Vector3(0.07, 0.22, -0.165),
      new THREE.Vector3(0.195, 0.09, -0.02),
      new THREE.Vector3(0.11, 0.18, 0.165),
      new THREE.Vector3(-0.05, 0.36, 0.175),
      new THREE.Vector3(-0.175, 0.49, 0.06),
    ],
    true,
  );
  const bandolier = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 26, 0.028, 8, true), packMat);
  torso.add(bandolier);

  const chestMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 14), mats.bronzeMat);
  chestMedallion.rotation.x = Math.PI / 2;
  chestMedallion.position.set(-0.04, 0.35, -0.182);
  torso.add(chestMedallion);

  // Draped fabric scarf collar (gently waved torus)
  const collarGeo = new THREE.TorusGeometry(0.132, 0.042, 12, 22);
  const collarPos = collarGeo.attributes.position;
  for (let i = 0; i < collarPos.count; i++) {
    const x = collarPos.getX(i);
    const y = collarPos.getY(i);
    const z = collarPos.getZ(i);
    const fold = Math.sin(Math.atan2(y, x) * 5.0) * 0.01;
    collarPos.setXYZ(i, x, y, z + fold);
  }
  collarGeo.computeVertexNormals();
  const scarfCollar = new THREE.Mesh(collarGeo, accentMat);
  scarfCollar.rotation.x = Math.PI / 2 + 0.12;
  scarfCollar.position.set(0, 0.525, 0);
  torso.add(scarfCollar);

  // Organic Beveled Expedition Field Backpack + Rolled Bedroll + Shoulder Harness
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.29, 0.21);
  const mainPack = new THREE.Mesh(createBeveledBlockGeo(0.29, 0.35, 0.16, 0.075, 0.034, 0.034), packMat);
  mainPack.castShadow = true;
  const frontPocket = new THREE.Mesh(createBeveledBlockGeo(0.21, 0.16, 0.06, 0.04, 0.018, 0.018), packMat);
  frontPocket.position.set(0, -0.05, 0.082);
  const topFlap = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.19, 6, 12), accentMat);
  topFlap.rotation.z = Math.PI / 2;
  topFlap.position.set(0, 0.19, -0.01);
  const latch = new THREE.Mesh(createBeveledBlockGeo(0.055, 0.065, 0.025, 0.015, 0.008, 0.008), mats.bronzeMat);
  latch.position.set(0, 0.02, 0.112);
  const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 16), mats.bronzeMat);
  ropeCoil.rotation.y = Math.PI / 2;
  ropeCoil.position.set(-0.165, 0.01, 0.01);
  packGroup.add(mainPack, frontPocket, topFlap, latch, ropeCoil);

  if (def.hasLantern) {
    const lanternHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.13, 10), mats.bronzeMat);
    lanternHousing.position.set(0.185, -0.06, 0.03);
    const lanternCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), mats.biolumMat);
    lanternCore.position.set(0.185, -0.06, 0.03);
    packGroup.add(lanternHousing, lanternCore);
  }
  torso.add(packGroup);

  // Sculpted Head, Jaw/Cheek Contour, Expressive Eyes & Flowing Hair
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.076, 0.12, 14), skinMat);
  neck.position.y = 0.045;
  head.add(neck);

  // Sculpted face skull with subtle jawline & cheekbone taper
  const skullGeo = new THREE.SphereGeometry(0.148, 22, 18);
  const skullPos = skullGeo.attributes.position;
  for (let i = 0; i < skullPos.count; i++) {
    let x = skullPos.getX(i);
    let y = skullPos.getY(i);
    let z = skullPos.getZ(i);
    if (y < -0.02) {
      // Taper lower jaw & project chin gently forward (-Z)
      const jawT = Math.min(1, (-0.02 - y) / 0.13);
      x *= 1.0 - jawT * 0.28;
      if (z < 0) z -= jawT * 0.018;
    }
    if (y > -0.02 && y < 0.05 && z < -0.05) {
      // Subtle cheekbone definition
      x *= 1.04;
    }
    skullPos.setXYZ(i, x * 0.92, y * 1.08, z * 0.98);
  }
  skullGeo.computeVertexNormals();
  const cranium = new THREE.Mesh(skullGeo, skinMat);
  cranium.position.y = 0.21;
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted nose bridge & ears
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 4, 8), skinMat);
  nose.rotation.x = 0.48;
  nose.position.set(0, 0.2, -0.142);
  head.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(side * 0.135, 0.205, 0.008);
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeWhiteMat);
    eye.scale.set(1.0, 0.85, 0.65);
    eye.position.set(side * 0.048, 0.228, -0.134);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), irisMat);
    iris.position.set(side * 0.048, 0.228, -0.144);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), pupilMat);
    pupil.position.set(side * 0.048, 0.228, -0.149);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.034, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + side * -0.12;
    brow.position.set(side * 0.05, 0.256, -0.134);
    head.add(eye, iris, pupil, brow);
  }

  // Layered hair crown + curved swept hair locks + organic curved ponytail
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.156, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCrown.position.set(0, 0.225, 0.016);
  hairCrown.rotation.x = 0.22;
  head.add(hairCrown);

  for (const hx of [-1, 1]) {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx * 0.03, 0.34, -0.09),
      new THREE.Vector3(hx * 0.105, 0.28, -0.115),
      new THREE.Vector3(hx * 0.135, 0.2, -0.06),
    ]);
    const lock = new THREE.Mesh(new THREE.TubeGeometry(bangCurve, 10, 0.025, 8, false), hairMat);
    head.add(lock);
  }

  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, 0.135),
    new THREE.Vector3(0, 0.21, 0.22),
    new THREE.Vector3(0.02, 0.11, 0.265),
    new THREE.Vector3(0.01, 0.01, 0.24),
  ]);
  const ponytail = new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 14, 0.038, 10, false), hairMat);
  ponytail.castShadow = true;
  head.add(ponytail);

  if (def.hasHat) {
    // Curved adventurer fedora brim (pinched front/back wave, smooth Lathe crown)
    const brimGeo = new THREE.CylinderGeometry(0.28, 0.305, 0.026, 24, 1);
    const bPos = brimGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const by = bPos.getY(i);
      const bz = bPos.getZ(i);
      const r = Math.hypot(bx, bz);
      const curl = (r / 0.3) * (Math.abs(bx) * 0.09 - Math.max(0, -bz) * 0.05);
      bPos.setY(i, by + curl);
    }
    brimGeo.computeVertexNormals();
    const brim = new THREE.Mesh(brimGeo, packMat);
    brim.position.set(0, 0.312, 0.01);
    brim.rotation.x = -0.06;
    brim.castShadow = true;

    const crownPts = [
      new THREE.Vector2(0.0, 0.13),
      new THREE.Vector2(0.115, 0.135),
      new THREE.Vector2(0.145, 0.1),
      new THREE.Vector2(0.165, 0.0),
      new THREE.Vector2(0.0, 0.0),
    ];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 20), packMat);
    crown.position.set(0, 0.31, 0.01);
    const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.166, 0.036, 20), accentMat);
    hatRibbon.position.set(0, 0.335, 0.01);
    head.add(brim, crown, hatRibbon);
  } else if (def.hasGoggles) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.018, 8, 20), packMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.285, 0);
    head.add(strap);
    for (const gx of [-0.052, 0.052]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 16), mats.bronzeMat);
      frame.position.set(gx, 0.295, -0.145);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.biolumMat);
      lens.scale.set(1, 1, 0.45);
      lens.position.set(gx, 0.295, -0.142);
      head.add(frame, lens);
    }
  }

  // Contoured Lathe Arm Segments + Rolled Sleeve Cuffs + Articulated Gloved Hands
  const bicepGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.27),
      new THREE.Vector2(0.052, -0.26),
      new THREE.Vector2(0.064, -0.21),
      new THREE.Vector2(0.072, -0.18),
      new THREE.Vector2(0.069, -0.04),
      new THREE.Vector2(0.074, 0),
      new THREE.Vector2(0, 0),
    ],
    14,
  );
  const forearmGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.26),
      new THREE.Vector2(0.041, -0.25),
      new THREE.Vector2(0.054, -0.12),
      new THREE.Vector2(0.055, 0),
      new THREE.Vector2(0, 0),
    ],
    14,
  );

  const makeArm = (side: -1 | 1, withCompass: boolean) => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.285, 0.46, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 14), tunicMat);
    upper.add(shoulder);

    const bicep = new THREE.Mesh(bicepGeo, tunicMat);
    bicep.castShadow = true;
    upper.add(bicep);

    const sleeveRoll = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 14), tunicMat);
    sleeveRoll.rotation.x = Math.PI / 2;
    sleeveRoll.position.y = -0.22;
    upper.add(sleeveRoll);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.28, 0);
    upper.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), skinMat);
    forearm.add(elbow);

    const lower = new THREE.Mesh(forearmGeo, skinMat);
    lower.castShadow = true;
    forearm.add(lower);

    if (withCompass) {
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.13, 14), mats.bronzeMat);
      bracer.position.y = -0.165;
      const compassDial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 12), mats.biolumMat);
      compassDial.rotation.z = Math.PI / 2;
      compassDial.position.set(0.058, -0.165, 0);
      forearm.add(bracer, compassDial);
    }

    // Sculpted fingerless leather glove + thumb
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.045, 6, 10), gloveMat);
    palm.scale.set(0.85, 1.0, 1.05);
    palm.position.y = -0.268;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.028, 4, 8), skinMat);
    thumb.position.set(-side * 0.03, -0.27, -0.032);
    thumb.rotation.x = 0.55;
    forearm.add(palm, thumb);

    return { upper, forearm };
  };

  const leftArm = makeArm(-1, false);
  const rightArm = makeArm(1, true);
  torso.add(leftArm.upper, rightArm.upper);

  // Contoured Lathe Thigh + Calf + Sculpted Knee Guard + Multi-Part Rounded Hiking Boot
  const thighGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.43),
      new THREE.Vector2(0.072, -0.41),
      new THREE.Vector2(0.092, -0.22),
      new THREE.Vector2(0.094, -0.02),
      new THREE.Vector2(0, 0),
    ],
    16,
  );
  const calfGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.35),
      new THREE.Vector2(0.054, -0.33),
      new THREE.Vector2(0.076, -0.15),
      new THREE.Vector2(0.072, 0),
      new THREE.Vector2(0, 0),
    ],
    16,
  );

  const makeLeg = (side: -1 | 1) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.115, -0.02, 0);

    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), pantsMat);
    thigh.add(hipBall);

    const thighMesh = new THREE.Mesh(thighGeo, pantsMat);
    thighMesh.castShadow = true;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.43, 0);
    thigh.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), pantsMat);
    shin.add(knee);

    const kneePad = new THREE.Mesh(createBeveledBlockGeo(0.092, 0.088, 0.036, 0.035, 0.015, 0.015), packMat);
    kneePad.position.set(0, 0.005, -0.062);
    shin.add(kneePad);

    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.castShadow = true;
    shin.add(calf);

    // Sculpted Hiking Boot (padded cuff + contoured ankle + rounded toe vamp + lugged rubber sole)
    const bootCollar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.018, 8, 16), packMat);
    bootCollar.rotation.x = Math.PI / 2;
    bootCollar.position.set(0, -0.295, -0.005);
    shin.add(bootCollar);

    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.07, 0.115, 16), bootMat);
    bootAnkle.position.set(0, -0.355, -0.008);
    bootAnkle.castShadow = true;
    shin.add(bootAnkle);

    const bootVamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.125, 8, 14), bootMat);
    bootVamp.rotation.x = Math.PI / 2;
    bootVamp.scale.set(1.08, 1.0, 0.78);
    bootVamp.position.set(0, -0.398, -0.058);
    bootVamp.castShadow = true;
    shin.add(bootVamp);

    const bootSole = new THREE.Mesh(createBeveledBlockGeo(0.124, 0.038, 0.255, 0.055, 0.012, 0.012), soleMat);
    bootSole.position.set(0, -0.435, -0.052);
    bootSole.castShadow = true;
    shin.add(bootSole);

    return { thigh, shin };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg.thigh, rightLeg.thigh);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xe6b84c,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldAura.position.y = 1.05;
  shieldAura.visible = false;
  root.add(shieldAura);

  const boostTrail = new THREE.Mesh(
    new THREE.ConeGeometry(0.68, 2.4, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf27835,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  boostTrail.rotation.x = -Math.PI / 2;
  boostTrail.position.set(0, 1.05, 1.35);
  boostTrail.visible = false;
  root.add(boostTrail);

  return {
    root,
    pelvis,
    torso,
    head,
    leftUpperArm: leftArm.upper,
    leftForearm: leftArm.forearm,
    rightUpperArm: rightArm.upper,
    rightForearm: rightArm.forearm,
    leftThigh: leftLeg.thigh,
    leftShin: leftLeg.shin,
    rightThigh: rightLeg.thigh,
    rightShin: rightLeg.shin,
    scarfTail,
    shieldAura,
    boostTrail,
    dispose: () => {
      for (const m of ownedMats) m.dispose();
    },
  };
}

export function buildGuardianModel(mats: SharedMaterials): GuardianRig {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  root.add(torso);

  const hideMat = mats.catDarkMat;
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.36, metalness: 0.72 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xebe0c7, roughness: 0.28, metalness: 0.1 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });

  // Muscular feline torso (Lathe spine + powerful ribcage + lean waist)
  const beastChestGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -1.1),
      new THREE.Vector2(0.46, -0.95),
      new THREE.Vector2(0.54, -0.35),
      new THREE.Vector2(0.76, 0.25),
      new THREE.Vector2(0.84, 0.65),
      new THREE.Vector2(0.52, 1.0),
      new THREE.Vector2(0.0, 1.05),
    ],
    20,
  );
  beastChestGeo.rotateX(-Math.PI / 2);
  beastChestGeo.scale(0.95, 0.84, 1.0);
  const chest = new THREE.Mesh(beastChestGeo, hideMat);
  chest.position.set(0, 1.44, 0.12);
  chest.castShadow = true;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.09, 10, 18), mats.bronzeMat);
  collar.position.set(0, 1.56, -0.58);
  torso.add(collar);

  // Curved shoulder armor shells & swept bronze horns
  for (const sx of [-0.74, 0.74]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), armorMat);
    pauldron.position.set(sx, 1.66, -0.34);
    pauldron.rotation.z = sx < 0 ? 0.55 : -0.55;
    torso.add(pauldron);

    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.02, 1.82, -0.32),
      new THREE.Vector3(sx * 1.24, 2.15, -0.22),
      new THREE.Vector3(sx * 1.18, 2.46, 0.04),
    ]);
    const spike = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.085, 8, false), mats.bronzeMat);
    torso.add(spike);
  }

  // Sculpted feline skull, brow ridge, snout & fangs
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 16), hideMat);
  head.scale.set(0.94, 0.86, 1.14);
  head.position.set(0, 1.84, -0.84);
  torso.add(head);

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 6, 12), hideMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.scale.set(1.08, 1.0, 0.84);
  muzzle.position.set(0, 1.72, -1.2);
  torso.add(muzzle);

  for (const hx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), hideMat);
    ear.position.set(hx * 0.25, 2.24, -0.78);
    ear.rotation.z = hx * -0.24;
    torso.add(ear);

    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx * 0.26, 2.08, -0.74),
      new THREE.Vector3(hx * 0.44, 2.38, -0.58),
      new THREE.Vector3(hx * 0.38, 2.66, -0.35),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.068, 8, false), armorMat);
    torso.add(horn);

    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 8), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(hx * 0.11, 1.6, -1.3);
    torso.add(fang);
  }

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
  leftEye.scale.set(1.2, 0.72, 0.8);
  leftEye.position.set(-0.17, 1.9, -1.23);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
  rightEye.scale.set(1.2, 0.72, 0.8);
  rightEye.position.set(0.17, 1.9, -1.23);
  torso.add(leftEye, rightEye);

  // Curved whip-like S-tail
  const tail = new THREE.Group();
  tail.position.set(0, 1.38, 0.92);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, 0.48),
    new THREE.Vector3(0.12, 0.52, 0.92),
    new THREE.Vector3(-0.06, 0.78, 1.25),
  ]);
  const tailSeg = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.075, 8, false), hideMat);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), mats.bronzeMat);
  tailTip.rotation.x = Math.PI * 0.35;
  tailTip.position.set(-0.06, 0.84, 1.34);
  tail.add(tailSeg, tailTip);
  torso.add(tail);

  const limbGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -1.04),
      new THREE.Vector2(0.13, -0.96),
      new THREE.Vector2(0.15, -0.55),
      new THREE.Vector2(0.21, -0.15),
      new THREE.Vector2(0.19, 0),
      new THREE.Vector2(0, 0),
    ],
    12,
  );

  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.4, -0.48);
    const arm = new THREE.Mesh(limbGeo, hideMat);
    arm.castShadow = true;
    g.add(arm);
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.16, 6, 10), armorMat);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(0, -1.02, -0.06);
    g.add(paw);
    for (const cx of [-0.08, 0, 0.08]) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 6), mats.steelBladeMat);
      claw.rotation.x = -Math.PI * 0.45;
      claw.position.set(cx, -1.06, -0.22);
      g.add(claw);
    }
    return g;
  };
  const leftArm = makeArm(-0.62);
  const rightArm = makeArm(0.62);
  torso.add(leftArm, rightArm);

  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.0, 0.55);
    const leg = new THREE.Mesh(limbGeo, hideMat);
    leg.castShadow = true;
    g.add(leg);
    return g;
  };
  const leftLeg = makeLeg(-0.55);
  const rightLeg = makeLeg(0.55);
  torso.add(leftLeg, rightLeg);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return { root, torso, leftArm, rightArm, leftLeg, rightLeg, tail, leftEye, rightEye };
}

export function buildTempleCat(mats: SharedMaterials, living: boolean, phase: number): TempleCatRig {
  const group = new THREE.Group();
  const coatMat = living ? mats.catDarkMat : mats.catJadeMat;

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.34, 8, 12), coatMat);
  body.position.set(0, 0.34, 0);
  body.rotation.x = -0.28;
  body.castShadow = true;
  group.add(body);

  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), coatMat);
  haunch.position.set(0, 0.22, 0.14);
  group.add(haunch);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.034, 8, 16), mats.bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56, -0.08);
  group.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.72, -0.1);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), coatMat);
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.07, 4, 8), coatMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, -0.14);
  head.add(snout);

  for (const ex of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.18, 8), coatMat);
    ear.position.set(ex, 0.17, 0);
    ear.rotation.z = ex < 0 ? 0.18 : -0.18;
    head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.catEyeMat);
    eye.position.set(ex * 0.65, 0.02, -0.15);
    head.add(eye);
  }
  group.add(head);

  for (const px of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.34, 6, 8), coatMat);
    leg.position.set(px, 0.21, -0.16);
    group.add(leg);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.12, 0.24);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.16, 0.16),
    new THREE.Vector3(0, 0.42, 0.22),
    new THREE.Vector3(0, 0.56, 0.14),
  ]);
  const t1 = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.036, 8, false), coatMat);
  tail.add(t1);
  group.add(tail);

  return { group, tail, head, phase };
}

export function buildMonkeyModel(mats: SharedMaterials, phase: number): MonkeyRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.18, 8, 12), mats.monkeyFurMat);
  torso.scale.set(0.92, 1.12, 0.9);
  torso.position.y = 0.34;
  body.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mats.monkeyFurMat);
  head.position.set(0, 0.64, -0.04);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.monkeyFaceMat);
  face.position.set(0, 0.62, -0.1);
  body.add(head, face);

  for (const sx of [-0.15, 0.15]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.monkeyFaceMat);
    ear.position.set(sx, 0.65, -0.04);
    body.add(ear);
  }

  const makeArm = (sx: number) => {
    const ag = new THREE.Group();
    ag.position.set(sx * 0.19, 0.5, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 4, 8), mats.monkeyFurMat);
    arm.position.y = -0.18;
    ag.add(arm);
    return ag;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  const tail = new THREE.Group();
  tail.position.set(0, 0.24, 0.16);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, 0.22),
    new THREE.Vector3(0, 0.42, 0.16),
    new THREE.Vector3(0, 0.48, 0.32),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.032, 8, false), mats.monkeyFurMat);
  tail.add(tailMesh);
  body.add(tail);

  return { group, body, leftArm, rightArm, tail, phase };
}

export function buildTempleBird(mats: SharedMaterials, phase: number, baseX: number, baseY: number, baseZ: number): BirdRig {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 10), mats.bronzeMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const makeWing = (side: number) => {
    const wg = new THREE.Group();
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.1);
    wingShape.quadraticCurveTo(side * 0.45, 0.14, side * 0.92, -0.04);
    wingShape.quadraticCurveTo(side * 0.55, -0.18, 0, -0.1);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);
    const feather = new THREE.Mesh(wingGeo, mats.catDarkMat);
    wg.add(feather);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  group.add(leftWing, rightWing);
  group.position.set(baseX, baseY, baseZ);

  return { group, leftWing, rightWing, phase, baseX, baseY, baseZ };
}

export function buildButterfly(phase: number, baseX: number, baseY: number, baseZ: number, colorHex: number): ButterflyRig {
  const group = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide });
  const leftWing = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10, 0, Math.PI), wingMat);
  leftWing.rotation.x = -Math.PI / 2;
  leftWing.position.x = -0.02;
  const rightWing = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10, Math.PI, Math.PI), wingMat);
  rightWing.rotation.x = -Math.PI / 2;
  rightWing.position.x = 0.02;
  group.add(leftWing, rightWing);
  group.position.set(baseX, baseY, baseZ);
  return { group, leftWing, rightWing, phase, baseX, baseY, baseZ };
}

/**
 * Generates an angular, naturally fractured rock geometry without UV seam cracks
 * by displacing vertices using continuous 3D trigonometric noise on position.
 */
export function createCraggyRockGeometry(radius = 1.0, seed = 42): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const n1 = Math.sin(nx * 3.1 + seed) * Math.cos(ny * 2.7 - seed * 0.6) * Math.sin(nz * 3.4 + seed * 0.3);
    const n2 = Math.cos(nx * 6.3 - ny * 4.9 + nz * 5.7 + seed * 1.3) * 0.35;
    const facet = 1.0 + n1 * 0.24 + n2 * 0.14;
    // Flatten bottom slightly so boulders sit heavily in water/mud
    const baseY = y < 0 ? y * 0.78 : y;
    pos.setXYZ(i, x * facet, baseY * facet, z * facet);
  }
  geo.computeVertexNormals();
  return geo;
}

// Helper for curved volumetric alpha-masked botanical foliage cluster sprays
function addLeafSprayCluster(
  parent: THREE.Group,
  mats: SharedMaterials,
  pos: THREE.Vector3,
  size: number,
  rand: () => number,
) {
  const cluster = new THREE.Group();
  cluster.position.copy(pos);
  const cardGeo = new THREE.PlaneGeometry(size * 1.14, size * 1.14, 3, 3);
  const cPos = cardGeo.attributes.position;
  const halfS = size * 0.57;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    const rNorm = Math.min(1, (px * px + py * py) / (halfS * halfS * 1.4));
    cPos.setZ(i, (1.0 - rNorm) * size * 0.22);
  }
  cardGeo.computeVertexNormals();

  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(cardGeo, mats.leafClusterMat);
    card.rotation.y = (i / 3) * Math.PI + rand() * 0.4;
    card.rotation.x = (rand() - 0.5) * 0.5;
    card.castShadow = true;
    card.receiveShadow = true;
    cluster.add(card);
  }
  // Curved canopy top cap so overhead view looks lush & organic
  const cap = new THREE.Mesh(cardGeo, mats.leafClusterMat);
  cap.rotation.x = -Math.PI / 2 + (rand() - 0.5) * 0.25;
  cap.rotation.z = rand() * Math.PI;
  cap.position.y = size * 0.14;
  cap.castShadow = true;
  cluster.add(cap);
  parent.add(cluster);
}

/**
 * Recursive Procedural Fractal Banyan / Jungle Canopy Tree
 * Trunk -> Buttress Roots -> Primary Boughs -> Secondary Limbs -> Tertiary Twigs
 * crowned with crossed alpha-masked foliage sprays & hanging liana vines.
 */
export function buildBanyanTree(mats: SharedMaterials, height = 11.8, seed = 101): THREE.Group {
  const rand = seededRand(seed);
  const group = new THREE.Group();

  // 1. Fluted buttress roots gripping the riverbank
  for (let r = 0; r < 5; r++) {
    const ang = (r / 5) * Math.PI * 2 + rand() * 0.35;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 1.9, 0, Math.sin(ang) * 1.9),
      new THREE.Vector3(Math.cos(ang) * 0.95, 1.5 + rand() * 0.5, Math.sin(ang) * 0.95),
      new THREE.Vector3(Math.cos(ang) * 0.3, 3.3, Math.sin(ang) * 0.3),
    ]);
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 7, 0.34, 6, false), mats.trunkMat);
    rootMesh.castShadow = true;
    rootMesh.receiveShadow = true;
    group.add(rootMesh);
  }

  // 2. Curved organic main trunk (subdivided TubeGeometry supporting bark displacementMap)
  const trunkTop = new THREE.Vector3((rand() - 0.5) * 0.8, height * 0.62, (rand() - 0.5) * 0.8);
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rand() - 0.5) * 0.7, height * 0.22, (rand() - 0.5) * 0.6),
    new THREE.Vector3((rand() - 0.5) * 0.6, height * 0.44, (rand() - 0.5) * 0.6),
    trunkTop,
  ]);
  const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.62, 9, false), mats.trunkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  // 3. Recursive Fractal Branching Generator (depth 3 -> twigs + alpha-masked leaf clusters)
  const growBranch = (
    start: THREE.Vector3,
    dir: THREE.Vector3,
    length: number,
    radius: number,
    depth: number,
  ) => {
    const mid = start
      .clone()
      .addScaledVector(dir, length * 0.52)
      .add(new THREE.Vector3((rand() - 0.5) * 0.5, 0.28, (rand() - 0.5) * 0.5));
    const end = start.clone().addScaledVector(dir, length);

    const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
    const segs = depth >= 2 ? 7 : 5;
    const radSegs = depth >= 2 ? 7 : 5;
    const branchGeo = new THREE.TubeGeometry(bCurve, segs, radius, radSegs, false);
    const branchMesh = new THREE.Mesh(branchGeo, mats.trunkMat);
    branchMesh.castShadow = depth >= 2;
    group.add(branchMesh);

    if (depth <= 1) {
      // Terminal twig -> lush alpha-masked leaf cluster + occasional hanging liana vine
      addLeafSprayCluster(group, mats, end, 4.4 + rand() * 1.4, rand);
      if (rand() < 0.48) {
        const vineLen = 3.2 + rand() * 2.6;
        const vineGeo = new THREE.PlaneGeometry(0.95, vineLen);
        const vineA = new THREE.Mesh(vineGeo, mats.vineMat);
        vineA.position.set(end.x, end.y - vineLen * 0.5, end.z);
        vineA.rotation.y = rand() * Math.PI;
        group.add(vineA);
      }
      return;
    }

    const childCount = depth === 3 ? 3 : 2;
    for (let c = 0; c < childCount; c++) {
      const yaw = (c / childCount) * Math.PI * 2 + rand() * 0.85;
      const spread = 0.55 + rand() * 0.35;
      const nextDir = new THREE.Vector3(
        dir.x * 0.55 + Math.cos(yaw) * spread,
        Math.max(0.28, dir.y * 0.72 + rand() * 0.22),
        dir.z * 0.55 + Math.sin(yaw) * spread,
      ).normalize();
      growBranch(end, nextDir, length * (0.68 + rand() * 0.14), radius * 0.58, depth - 1);
    }

    if (depth === 2) {
      addLeafSprayCluster(group, mats, end, 3.8 + rand() * 0.9, rand);
    }
  };

  // Crown + 4 main fractal boughs
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + rand() * 0.45;
    const pitch = b === 0 ? 0.88 : 0.45 + rand() * 0.25;
    const bDir = new THREE.Vector3(Math.cos(ang) * (1 - pitch * 0.4), pitch, Math.sin(ang) * (1 - pitch * 0.4)).normalize();
    growBranch(trunkTop, bDir, height * (0.34 + rand() * 0.08), 0.34, 2);
  }
  addLeafSprayCluster(group, mats, trunkTop.clone().add(new THREE.Vector3(0, height * 0.38, 0)), 5.2, rand);

  return group;
}

/**
 * Curved Fibrous Palm Tree with Curved Alpha-Masked Pinnate Fronds
 */
export function buildPalmTree(mats: SharedMaterials, height = 9.8, seed = 202): THREE.Group {
  const rand = seededRand(seed);
  const group = new THREE.Group();

  const leanX = 1.1 + rand() * 0.9;
  const leanZ = (rand() - 0.5) * 0.9;
  const topPos = new THREE.Vector3(leanX, height, leanZ);
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.22, height * 0.36, leanZ * 0.2),
    new THREE.Vector3(leanX * 0.65, height * 0.72, leanZ * 0.6),
    topPos,
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.27, 8, false), mats.trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Build shared arched palm frond geometry once per tree crown
  const frondGeo = new THREE.PlaneGeometry(3.8, 1.85, 7, 1);
  const posAttr = frondGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    // Shift so base attaches at x=0 and tip arcs outward & gracefully droops downward
    const normX = (px + 1.9) / 3.8; // 0 -> 1
    posAttr.setX(i, normX * 3.8);
    posAttr.setZ(i, Math.sin(normX * Math.PI) * 0.36 - normX * normX * 1.18);
  }
  frondGeo.computeVertexNormals();

  const crown = new THREE.Group();
  crown.position.copy(topPos);
  const frondCount = 10;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2 + rand() * 0.2;
    const tier = i % 2;
    const frond = new THREE.Mesh(frondGeo, mats.palmFrondMat);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = ang;
    frond.rotation.x = -Math.PI / 2 + (tier === 0 ? -0.18 : 0.22);
    frond.castShadow = true;
    crown.add(frond);
  }
  group.add(crown);
  return group;
}

export function buildFernCluster(mats: SharedMaterials, scale = 1.0, seed = 303): THREE.Group {
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1.5 * scale, 1.45 * scale, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const yNorm = (pos.getY(i) + 0.725 * scale) / (1.45 * scale);
    pos.setZ(i, yNorm * yNorm * 0.48 * scale);
  }
  geo.computeVertexNormals();

  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(geo, mats.fernMat);
    frond.rotation.y = (i / 5) * Math.PI * 2 + rand() * 0.3;
    frond.rotation.x = -0.45 - rand() * 0.25;
    frond.position.y = 0.52 * scale;
    group.add(frond);
  }
  return group;
}

export function buildBioluminescentCluster(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const specs: [number, number, number, number][] = [
    [0, 0.45, 0, 0.24],
    [-0.24, 0.32, 0.14, 0.17],
    [0.22, 0.28, -0.12, 0.15],
  ];
  for (const [x, h, z, r] of specs) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, h, 6), mats.pillarMat);
    stem.position.set(x, h * 0.5, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.85, 10), mats.biolumMat);
    cap.position.set(x, h + r * 0.3, z);
    group.add(stem, cap);
  }
  return group;
}

export function buildColossalStatue(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const baseLower = new THREE.Mesh(createBeveledBlockGeo(4.8, 1.3, 4.8, 0.25, 0.12, 0.12), mats.stoneWall);
  baseLower.position.y = 0.65;
  baseLower.receiveShadow = true;
  baseLower.castShadow = true;
  const baseUpper = new THREE.Mesh(createBeveledBlockGeo(3.9, 1.0, 3.9, 0.22, 0.1, 0.1), mats.pillarMat);
  baseUpper.position.y = 1.75;
  baseUpper.receiveShadow = true;

  const robeGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.88, 0),
      new THREE.Vector2(1.62, 2.2),
      new THREE.Vector2(1.42, 4.6),
      new THREE.Vector2(1.58, 5.8),
      new THREE.Vector2(1.22, 6.4),
      new THREE.Vector2(0, 6.4),
    ],
    18,
  );
  const robe = new THREE.Mesh(robeGeo, mats.pillarMat);
  robe.position.y = 2.2;
  robe.castShadow = true;
  robe.receiveShadow = true;

  const shoulders = new THREE.Mesh(createBeveledBlockGeo(3.85, 1.55, 1.95, 0.45, 0.18, 0.18), mats.pillarMat);
  shoulders.position.y = 8.45;
  shoulders.castShadow = true;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.2, 8, 18), mats.bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 9.25;

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 1.85, 12), mats.pillarMat);
  head.position.y = 10.15;
  head.castShadow = true;
  const brow = new THREE.Mesh(createBeveledBlockGeo(1.72, 0.34, 0.6, 0.1, 0.05, 0.05), mats.stoneWall);
  brow.position.set(0, 10.55, 0.68);
  const noseBridge = new THREE.Mesh(createBeveledBlockGeo(0.3, 0.72, 0.42, 0.08, 0.04, 0.04), mats.pillarMat);
  noseBridge.position.set(0, 10.05, 0.92);

  for (const ex of [-0.36, 0.36]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.biolumMat);
    eye.position.set(ex, 10.28, 0.9);
    group.add(eye);
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.0, 1.15, 12), mats.bronzeMat);
  crown.position.y = 11.55;
  group.add(baseLower, baseUpper, robe, shoulders, collar, head, brow, noseBridge, crown);
  return group;
}

export function buildWaterfallColumn(mats: SharedMaterials, width = 6.5, height = 24): THREE.Group {
  const group = new THREE.Group();
  const topY = height - 6;

  // Subdivided displaced craggy cliffs flanking & backing the waterfall
  const cragGeo = createCraggyRockGeometry(1.0, 77);
  for (const [cx, cy, cz, sx, sy, sz] of [
    [0, height * 0.44 - 6, -3.5, width * 0.72, height * 0.56, 3.4],
    [-width * 0.68, height * 0.36 - 6, -2.2, 4.2, height * 0.48, 3.8],
    [width * 0.68, height * 0.4 - 6, -2.2, 4.4, height * 0.52, 3.8],
    [-width * 0.4, topY - 1.2, -3.2, 4.8, 3.6, 3.4],
    [width * 0.4, topY - 0.6, -3.2, 5.2, 4.2, 3.6],
  ]) {
    const crag = new THREE.Mesh(cragGeo, mats.cliffRockMat);
    crag.position.set(cx, cy, cz);
    crag.scale.set(sx, sy, sz);
    crag.rotation.set(0.12 * cx, 0.2 * cy, 0.08);
    group.add(crag);
  }

  // Overhanging alpha-masked fern & foliage crest atop the cliff
  const rand = seededRand(881);
  for (const mx of [-width * 0.52, 0, width * 0.52]) {
    addLeafSprayCluster(group, mats, new THREE.Vector3(mx, topY + 0.8, -1.6), 4.6, rand);
  }

  // Flow-map animated cascading water sheet + frothy plunge ring
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.waterfallShaderMat);
  sheet.position.set(0, height * 0.5 - 6, -0.35);
  const splashPool = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.78, width * 0.96, 0.45, 16), mats.waterfallShaderMat);
  splashPool.position.set(0, -5.22, 0.45);
  group.add(sheet, splashPool);
  return group;
}

export function buildBrazierTorch(mats: SharedMaterials): { group: THREE.Group; flame: THREE.Mesh; core: THREE.Mesh } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.26, 8), mats.pillarMat);
  base.position.y = 0.13;
  const shaftPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.21, 0.05),
    new THREE.Vector2(0.15, 0.8),
    new THREE.Vector2(0.12, 1.45),
    new THREE.Vector2(0.2, 1.56),
    new THREE.Vector2(0, 1.56),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 12), mats.pillarMat);
  shaft.position.y = 0.22;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.21, 0.26, 14), mats.bronzeMat);
  bowl.position.y = 1.88;
  const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), mats.darkIronMat);
  coals.position.y = 1.98;
  const flamePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.08, 0.54),
    new THREE.Vector2(0, 0.68),
  ];
  const flame = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 10), mats.flameMat);
  flame.position.y = 1.98;
  const core = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 8), mats.emberCoreMat);
  core.position.y = 1.99;
  core.scale.set(0.6, 0.68, 0.6);
  group.add(base, shaft, bowl, coals, flame, core);
  return { group, flame, core };
}

export function buildTempleArchway(mats: SharedMaterials, width = 8.4, height = 6.2): THREE.Group {
  const group = new THREE.Group();
  const colW = 1.15;
  const half = width * 0.5;

  const colPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(colW * 0.58, 0),
    new THREE.Vector2(colW * 0.52, height * 0.18),
    new THREE.Vector2(colW * 0.54, height * 0.52),
    new THREE.Vector2(colW * 0.46, height * 0.92),
    new THREE.Vector2(colW * 0.52, height),
    new THREE.Vector2(0, height),
  ];
  const colGeo = new THREE.LatheGeometry(colPts, 16);

  for (const sx of [-half, half]) {
    const plinth = new THREE.Mesh(createBeveledBlockGeo(colW + 0.48, 0.72, colW + 0.48, 0.12, 0.06, 0.06), mats.stoneWall);
    plinth.position.set(sx, 0.36, 0);
    plinth.receiveShadow = true;
    const column = new THREE.Mesh(colGeo, mats.pillarMat);
    column.position.set(sx, 0, 0);
    column.castShadow = true;
    column.receiveShadow = true;
    const cap = new THREE.Mesh(createBeveledBlockGeo(colW + 0.62, 0.56, colW + 0.62, 0.12, 0.06, 0.06), mats.stoneWall);
    cap.position.set(sx, height + 0.15, 0);
    group.add(plinth, column, cap);
  }

  const lintel1 = new THREE.Mesh(createBeveledBlockGeo(width + 2.4, 0.96, 1.68, 0.14, 0.07, 0.07), mats.stoneWall);
  lintel1.position.set(0, height + 0.72, 0);
  lintel1.castShadow = true;
  lintel1.receiveShadow = true;
  const lintel2 = new THREE.Mesh(createBeveledBlockGeo(width + 1.1, 0.58, 1.28, 0.12, 0.06, 0.06), mats.pillarMat);
  lintel2.position.set(0, height + 1.42, 0);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), mats.bronzeMat);
  crest.scale.set(1.8, 0.85, 0.8);
  crest.position.set(0, height + 2.05, 0);

  // Hanging alpha-masked vines draped beneath the archway lintel
  const vineGeo = new THREE.PlaneGeometry(0.9, 2.2);
  for (const vx of [-width * 0.28, width * 0.26]) {
    const vine = new THREE.Mesh(vineGeo, mats.vineMat);
    vine.position.set(vx, height - 0.65, 0.62);
    group.add(vine);
  }

  group.add(lintel1, lintel2, crest);
  return group;
}

export function buildFallenPillarObstacle(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(createBeveledBlockGeo(2.2, 0.44, 1.75, 0.14, 0.06, 0.06), mats.hazardMat);
  base.position.y = 0.22;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 2.55, 16), mats.darkIronMat);
  body.position.y = 1.52;
  body.castShadow = true;
  body.receiveShadow = true;
  const warnBand = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.52, 16), mats.hazardMat);
  warnBand.position.y = 1.58;
  const cap = new THREE.Mesh(createBeveledBlockGeo(2.05, 0.36, 1.6, 0.12, 0.05, 0.05), mats.crimsonFlagMat);
  cap.position.y = 2.86;
  for (const sx of [-0.72, 0.72]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 8), mats.ivoryMat);
    tusk.rotation.x = Math.PI * 0.25;
    tusk.position.set(sx, 2.35, 0.75);
    group.add(tusk);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(base, body, warnBand, cap, shadow);
  return group;
}

export function buildBoulderObstacle(mats: SharedMaterials): THREE.Group {
  // Armored Spiked Siege Drum — bold iron, crimson & ivory silhouette (dodge left/right)
  const group = new THREE.Group();
  const base = new THREE.Mesh(createBeveledBlockGeo(2.15, 0.36, 1.85, 0.1, 0.04, 0.04), mats.crimsonFlagMat);
  base.position.y = 0.18;
  base.castShadow = true;

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 1.72, 18), mats.darkIronMat);
  drum.rotation.z = Math.PI / 2;
  drum.position.y = 1.28;
  drum.castShadow = true;
  drum.receiveShadow = true;

  const centerStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.62, 18), mats.hazardMat);
  centerStripe.rotation.z = Math.PI / 2;
  centerStripe.position.y = 1.28;

  for (const sx of [-0.94, 0.94]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 14), mats.bronzeMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx, 1.28, 0);
    const frame = new THREE.Mesh(createBeveledBlockGeo(0.24, 1.95, 1.7, 0.08, 0.03, 0.03), mats.crimsonFlagMat);
    frame.position.set(sx * 0.95, 1.05, 0);
    group.add(hub, frame);
  }

  for (const sx of [-0.55, 0.55]) {
    for (const sy of [0.88, 1.66]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 8), mats.ivoryMat);
      spike.rotation.x = Math.PI / 2;
      spike.position.set(sx, sy, 0.98);
      group.add(spike);
    }
  }

  const crest = new THREE.Mesh(createBeveledBlockGeo(1.4, 0.34, 0.55, 0.08, 0.03, 0.03), mats.ivoryMat);
  crest.position.set(0, 2.38, 0);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 14), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;

  group.add(base, drum, centerStripe, crest, shadow);
  return group;
}

export function buildFireBeamObstacle(mats: SharedMaterials, spanWidth: number): THREE.Group {
  // Serrated Crimson-Banner Overhead Gate — high visibility slide cue with 1.54m+ bottom clearance
  const group = new THREE.Group();
  const half = spanWidth * 0.5;
  for (const sx of [-half, half]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.1, 14), mats.darkIronMat);
    post.position.set(sx, 2.05, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(createBeveledBlockGeo(0.92, 0.52, 0.92, 0.1, 0.04, 0.04), mats.hazardMat);
    collar.position.set(sx, 1.98, 0);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mats.ivoryMat);
    finial.position.set(sx, 4.25, 0);
    group.add(post, collar, finial);
  }

  const upperBeam = new THREE.Mesh(createBeveledBlockGeo(spanWidth + 0.3, 0.72, 0.68, 0.08, 0.03, 0.03), mats.hazardMat);
  upperBeam.position.y = 2.28;
  upperBeam.castShadow = true;

  const bannerStrip = new THREE.Mesh(createBeveledBlockGeo(spanWidth - 0.15, 0.38, 0.74, 0.06, 0.025, 0.025), mats.crimsonFlagMat);
  bannerStrip.position.y = 1.96;

  // Crisp brushed-steel teeth hanging just above slide clearance (~1.54m bottom tip)
  const teethCount = 9;
  for (let i = 0; i < teethCount; i++) {
    const x = -spanWidth * 0.42 + (i / (teethCount - 1)) * spanWidth * 0.84;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), mats.steelBladeMat);
    tooth.rotation.x = Math.PI;
    tooth.position.set(x, 1.66, 0);
    group.add(tooth);
  }

  // Painted matte threshold line flat on road so player reads exact slide plane
  const groundStrip = new THREE.Mesh(new THREE.BoxGeometry(spanWidth - 0.4, 0.05, 0.42), mats.hazardMat);
  groundStrip.position.y = 0.025;

  group.add(upperBeam, bannerStrip, groundStrip);
  return group;
}

export function buildHangingBranchObstacle(mats: SharedMaterials, spanWidth: number): THREE.Group {
  // Canopy Timber Gate with 3 Hanging Crimson & Ivory Pennants (1.60m+ slide clearance)
  const group = new THREE.Group();
  const half = spanWidth * 0.5 + 0.35;
  for (const sx of [-half, half]) {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 3.9, 12), mats.trunkMat);
    stump.position.set(sx, 1.95, 0);
    stump.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.46, 12), mats.hazardMat);
    band.position.set(sx, 1.95, 0);
    group.add(stump, band);
  }

  const boughCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-half - 0.2, 2.38, 0),
    new THREE.Vector3(-half * 0.3, 2.18, 0.12),
    new THREE.Vector3(half * 0.3, 2.22, -0.12),
    new THREE.Vector3(half + 0.2, 2.38, 0),
  ]);
  const bough = new THREE.Mesh(new THREE.TubeGeometry(boughCurve, 14, 0.34, 10, false), mats.trunkMat);
  bough.castShadow = true;

  const warnRail = new THREE.Mesh(createBeveledBlockGeo(spanWidth - 0.1, 0.32, 0.58, 0.06, 0.025, 0.025), mats.hazardMat);
  warnRail.position.y = 1.96;

  // 3 hanging crimson + ivory pennant banners signaling slide-under
  for (const px of [-spanWidth * 0.3, 0, spanWidth * 0.3]) {
    const pennant = new THREE.Mesh(createBeveledBlockGeo(1.15, 0.34, 0.12, 0.04, 0.015, 0.015), mats.crimsonFlagMat);
    pennant.position.set(px, 1.72, 0.24);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 4), mats.ivoryMat);
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.position.set(px, 1.56, 0.24);
    group.add(pennant, tip);
  }

  // Alpha-masked foliage crest atop the bough
  const leafPlane = new THREE.PlaneGeometry(1.35, 1.15);
  for (let i = -2; i <= 2; i++) {
    const leaf = new THREE.Mesh(leafPlane, mats.leafClusterMat);
    leaf.position.set(i * (spanWidth / 5.5), 2.7, 0.12);
    leaf.rotation.y = i * 0.45;
    group.add(leaf);
  }
  group.add(bough, warnRail);
  return group;
}

export function buildLowWallObstacle(mats: SharedMaterials, spanWidth: number): THREE.Group {
  // Ivory & Crimson Spear-Tip Barricade — crisp jump-over cue
  const group = new THREE.Group();
  const plinth = new THREE.Mesh(createBeveledBlockGeo(spanWidth, 0.32, 0.88, 0.08, 0.03, 0.03), mats.darkIronMat);
  plinth.position.y = 0.16;
  const wall = new THREE.Mesh(createBeveledBlockGeo(spanWidth - 0.12, 0.56, 0.78, 0.08, 0.035, 0.035), mats.crimsonFlagMat);
  wall.position.y = 0.58;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const trim = new THREE.Mesh(createBeveledBlockGeo(spanWidth + 0.14, 0.28, 0.94, 0.06, 0.025, 0.025), mats.hazardMat);
  trim.position.y = 0.98;
  const spikesCount = 7;
  for (let i = 0; i < spikesCount; i++) {
    const x = -spanWidth * 0.42 + (i / (spikesCount - 1)) * spanWidth * 0.84;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 8), mats.ivoryMat);
    tooth.rotation.x = 0.22;
    tooth.position.set(x, 1.32, 0.08);
    group.add(tooth);
  }
  group.add(plinth, wall, trim);
  return group;
}

export function buildFallenTreeObstacle(mats: SharedMaterials, spanWidth: number): THREE.Group {
  // Painted Hurdle Log with alternating crimson/ivory bands & upright corner marker posts
  const group = new THREE.Group();
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, spanWidth + 0.6, 16, 4), mats.trunkMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.52;
  log.castShadow = true;
  for (const bx of [-spanWidth * 0.28, 0, spanWidth * 0.28]) {
    const warnBand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.92, 16), mats.hazardMat);
    warnBand.rotation.z = Math.PI / 2;
    warnBand.position.set(bx, 0.52, 0);
    group.add(warnBand);
  }
  for (const bx of [-spanWidth * 0.14, spanWidth * 0.14]) {
    const ivoryBand = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.44, 16), mats.ivoryMat);
    ivoryBand.rotation.z = Math.PI / 2;
    ivoryBand.position.set(bx, 0.52, 0);
    group.add(ivoryBand);
  }
  for (const sx of [-spanWidth * 0.45, spanWidth * 0.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.28, 10), mats.crimsonFlagMat);
    post.position.set(sx, 0.64, 0);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.ivoryMat);
    finial.position.set(sx, 1.32, 0);
    group.add(post, finial);
  }
  group.add(log);
  return group;
}

export function buildBrokenWallObstacle(mats: SharedMaterials, spanWidth: number): THREE.Group {
  // Stepped Ivory Limestone & Safety-Gold/Crimson Coping Barricade
  const group = new THREE.Group();
  const stoneWall = new THREE.Mesh(createBeveledBlockGeo(spanWidth, 0.56, 0.84, 0.08, 0.035, 0.035), mats.ivoryMat);
  stoneWall.position.y = 0.28;
  stoneWall.castShadow = true;
  const capBand = new THREE.Mesh(createBeveledBlockGeo(spanWidth + 0.14, 0.44, 0.92, 0.08, 0.035, 0.035), mats.hazardMat);
  capBand.position.y = 0.78;
  capBand.castShadow = true;
  for (const sx of [-spanWidth * 0.44, spanWidth * 0.44]) {
    const post = new THREE.Mesh(createBeveledBlockGeo(0.48, 1.26, 0.98, 0.08, 0.03, 0.03), mats.crimsonFlagMat);
    post.position.set(sx, 0.63, 0);
    const cap = new THREE.Mesh(createBeveledBlockGeo(0.54, 0.24, 1.02, 0.06, 0.02, 0.02), mats.ivoryMat);
    cap.position.set(sx, 1.32, 0);
    group.add(post, cap);
  }
  group.add(stoneWall, capBand);
  return group;
}

export function buildPendulumObstacle(mats: SharedMaterials): { group: THREE.Group; pivot: THREE.Group } {
  const group = new THREE.Group();
  const arch = buildTempleArchway(mats, 8.1, 5.2);
  group.add(arch);

  const pivot = new THREE.Group();
  pivot.position.set(0, 5.55, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.15, 10), mats.darkIronMat);
  rod.position.y = -2.075;
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.22, 16, 1, false, 0, Math.PI), mats.steelBladeMat);
  blade.rotation.x = Math.PI / 2;
  blade.rotation.z = Math.PI;
  blade.position.y = -4.0;
  const rim = new THREE.Mesh(createBeveledBlockGeo(2.75, 0.3, 0.3, 0.06, 0.025, 0.025), mats.hazardMat);
  rim.position.y = -3.96;
  const collar = new THREE.Mesh(createBeveledBlockGeo(1.1, 0.42, 0.36, 0.06, 0.025, 0.025), mats.crimsonFlagMat);
  collar.position.y = -3.65;
  const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), mats.ivoryMat);
  spikeL.rotation.z = Math.PI / 2;
  spikeL.position.set(-1.55, -4.1, 0);
  const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), mats.ivoryMat);
  spikeR.rotation.z = -Math.PI / 2;
  spikeR.position.set(1.55, -4.1, 0);

  pivot.add(rod, blade, rim, collar, spikeL, spikeR);
  group.add(pivot);
  return { group, pivot };
}

export function buildCoinMesh(mats: SharedMaterials): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18);
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, mats.goldCoinMat);
}

export function buildPowerUpMesh(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();
  const colorMap: Record<PowerUpType, number> = {
    magnet: 0x6ec4e8,
    shield: 0xe6b84c,
    boost: 0xf27835,
    multiplier: 0x7cd179,
  };
  const col = colorMap[type];
  const coreMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.65,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffe08a,
    emissive: 0x805010,
    emissiveIntensity: 0.15,
    roughness: 0.26,
    metalness: 0.85,
  });

  const gem =
    type === 'shield'
      ? new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), coreMat)
      : type === 'boost'
        ? new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.88, 6), coreMat)
        : type === 'magnet'
          ? new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 8, 16, Math.PI * 1.3), coreMat)
          : new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), coreMat);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.05, 8, 20), ringMat);
  group.add(gem, halo);
  return group;
}

export function buildDiamondMesh(): THREE.Group {
  const group = new THREE.Group();
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x4ee8ff,
    emissive: 0x0b6482,
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.35,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xdff8ff,
    emissive: 0x1e6078,
    emissiveIntensity: 0.12,
    roughness: 0.2,
    metalness: 0.85,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gemMat);
  gem.scale.set(0.95, 1.32, 0.95);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 20), ringMat);
  group.add(gem, ring);
  return group;
}

/**
 * Distinct, high-readability obstacle meshes tailored to each of the 5 worlds so
 * every biome plays and looks unique.
 */
export function buildBiomeObstacle(
  mats: SharedMaterials,
  kind: ObstacleKind,
  atmosphere: AtmosphereId,
  spanWidth: number,
): { group: THREE.Group; pendulumPivot?: THREE.Group } {
  const bm = mats.biomeMats[atmosphere];
  const group = new THREE.Group();

  if (kind === 'pillar') {
    const base = new THREE.Mesh(createBeveledBlockGeo(2.1, 0.42, 1.75, 0.12, 0.05, 0.05), bm.primary);
    base.position.y = 0.21;
    base.castShadow = true;

    if (atmosphere === 'jungle') {
      // Carved Jade Totem Column with Amber Sun Crest
      const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 2.55, 8), bm.primary);
      totem.position.y = 1.5;
      totem.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.46, 8), bm.accent);
      band.position.y = 1.65;
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), bm.trim);
      crest.position.y = 3.05;
      const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), mats.vineMat);
      vine.position.set(0, 1.6, 0.96);
      group.add(base, totem, band, crest, vine);
    } else if (atmosphere === 'crimson') {
      // Sandstone Magma Obelisk with Ember Bands
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.98, 2.95, 4), bm.primary);
      obelisk.rotation.y = Math.PI / 4;
      obelisk.position.y = 1.7;
      obelisk.castShadow = true;
      const emberRing = new THREE.Mesh(createBeveledBlockGeo(1.65, 0.36, 1.65, 0.08, 0.03, 0.03), bm.accent);
      emberRing.position.y = 1.35;
      const topSpike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.85, 4), bm.trim);
      topSpike.rotation.y = Math.PI / 4;
      topSpike.position.y = 3.4;
      group.add(base, obelisk, emberRing, topSpike);
    } else if (atmosphere === 'sapphire') {
      // Glacial Cyan Crystal Spire on Slate Plinth
      const slate = new THREE.Mesh(createBeveledBlockGeo(1.75, 1.55, 1.55, 0.14, 0.06, 0.06), bm.primary);
      slate.position.y = 1.05;
      slate.castShadow = true;
      const crystalMain = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.95, 6), bm.accent);
      crystalMain.position.y = 2.65;
      const sideShardL = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.25, 5), bm.trim);
      sideShardL.position.set(-0.62, 2.1, 0.25);
      sideShardL.rotation.z = 0.25;
      const sideShardR = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.25, 5), bm.trim);
      sideShardR.position.set(0.62, 2.1, -0.2);
      sideShardR.rotation.z = -0.25;
      group.add(base, slate, crystalMain, sideShardL, sideShardR);
    } else if (atmosphere === 'moonlit') {
      // Midnight Obsidian Astral Monolith
      const mono = new THREE.Mesh(createBeveledBlockGeo(1.62, 2.85, 1.35, 0.16, 0.06, 0.06), bm.primary);
      mono.position.y = 1.65;
      mono.castShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.11, 8, 20), bm.accent);
      ring.position.y = 2.05;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), bm.trim);
      orb.position.y = 3.45;
      group.add(base, mono, ring, orb);
    } else {
      // Forgotten Kingdom Royal Marble Lion Column
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.84, 2.5, 14), bm.trim);
      shaft.position.y = 1.5;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(createBeveledBlockGeo(1.95, 0.42, 1.75, 0.1, 0.04, 0.04), bm.metal);
      cap.position.y = 2.85;
      const banner = new THREE.Mesh(createBeveledBlockGeo(1.2, 1.4, 0.14, 0.04, 0.02, 0.02), bm.accent);
      banner.position.set(0, 1.55, 0.86);
      group.add(base, shaft, cap, banner);
    }

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 14), mats.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);
    return { group };
  }

  if (kind === 'boulder') {
    const base = new THREE.Mesh(createBeveledBlockGeo(2.05, 0.32, 1.75, 0.1, 0.04, 0.04), bm.primary);
    base.position.y = 0.16;

    if (atmosphere === 'sapphire') {
      // Alpine Bronze Waterwheel Drum
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 1.55, 16), bm.metal);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.y = 1.28;
      wheel.castShadow = true;
      const iceBand = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.54, 16), bm.accent);
      iceBand.rotation.z = Math.PI / 2;
      iceBand.position.y = 1.28;
      group.add(base, wheel, iceBand);
    } else if (atmosphere === 'moonlit') {
      // Celestial Astral Sphere Boulder
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 1), bm.primary);
      orb.position.y = 1.28;
      orb.castShadow = true;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 8, 22), bm.accent);
      halo.rotation.x = Math.PI * 0.35;
      halo.position.y = 1.28;
      group.add(base, orb, halo);
    } else if (atmosphere === 'kingdom') {
      // Gilded Royal Chariot Drum
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.65, 16), bm.trim);
      drum.rotation.z = Math.PI / 2;
      drum.position.y = 1.28;
      drum.castShadow = true;
      const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.52, 16), bm.metal);
      goldBand.rotation.z = Math.PI / 2;
      goldBand.position.y = 1.28;
      const crest = new THREE.Mesh(createBeveledBlockGeo(1.3, 0.34, 0.48, 0.06, 0.02, 0.02), bm.accent);
      crest.position.set(0, 2.35, 0);
      group.add(base, drum, goldBand, crest);
    } else if (atmosphere === 'crimson') {
      // Canyon Magma-Banded Crag Drum
      const rock = new THREE.Mesh(createCraggyRockGeometry(1.02, 83), bm.primary);
      rock.position.y = 1.28;
      rock.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 8, 18), bm.accent);
      band.position.y = 1.28;
      group.add(base, rock, band);
    } else {
      // Jungle Mossy Carved Drum
      return { group: buildBoulderObstacle(mats) };
    }

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.22, 14), mats.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);
    return { group };
  }

  if (kind === 'fire_beam' || kind === 'hanging_branch') {
    const half = spanWidth * 0.5 + 0.25;
    for (const sx of [-half, half]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.1, 12), bm.primary);
      post.position.set(sx, 2.05, 0);
      post.castShadow = true;
      const collar = new THREE.Mesh(createBeveledBlockGeo(0.92, 0.5, 0.92, 0.1, 0.04, 0.04), bm.accent);
      collar.position.set(sx, 1.98, 0);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), bm.trim);
      finial.position.set(sx, 4.25, 0);
      group.add(post, collar, finial);
    }

    const upperBeam = new THREE.Mesh(createBeveledBlockGeo(spanWidth + 0.35, 0.72, 0.68, 0.08, 0.03, 0.03), bm.primary);
    upperBeam.position.y = 2.28;
    upperBeam.castShadow = true;
    const strip = new THREE.Mesh(createBeveledBlockGeo(spanWidth - 0.15, 0.36, 0.74, 0.06, 0.02, 0.02), bm.accent);
    strip.position.y = 1.94;
    group.add(upperBeam, strip);

    const dropCount = atmosphere === 'moonlit' ? 7 : 9;
    for (let i = 0; i < dropCount; i++) {
      const x = -spanWidth * 0.42 + (i / (dropCount - 1)) * spanWidth * 0.84;
      const drop =
        atmosphere === 'sapphire'
          ? new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.46, 6), bm.accent)
          : atmosphere === 'kingdom'
            ? new THREE.Mesh(createBeveledBlockGeo(0.34, 0.42, 0.16, 0.04, 0.015, 0.015), bm.metal)
            : new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), bm.trim);
      if (atmosphere !== 'kingdom') drop.rotation.x = Math.PI;
      drop.position.set(x, 1.66, 0);
      group.add(drop);
    }

    if (kind === 'hanging_branch' && atmosphere === 'jungle') {
      const leafPlane = new THREE.PlaneGeometry(1.35, 1.15);
      for (let i = -2; i <= 2; i++) {
        const leaf = new THREE.Mesh(leafPlane, mats.leafClusterMat);
        leaf.position.set(i * (spanWidth / 5.5), 2.72, 0.12);
        leaf.rotation.y = i * 0.45;
        group.add(leaf);
      }
    }

    const groundStrip = new THREE.Mesh(new THREE.BoxGeometry(spanWidth - 0.4, 0.05, 0.4), bm.accent);
    groundStrip.position.y = 0.025;
    group.add(groundStrip);
    return { group };
  }

  if (kind === 'low_wall' || kind === 'fallen_tree' || kind === 'broken_wall') {
    if (kind === 'fallen_tree' && atmosphere === 'jungle') {
      return { group: buildFallenTreeObstacle(mats, spanWidth) };
    }
    const plinth = new THREE.Mesh(createBeveledBlockGeo(spanWidth, 0.34, 0.88, 0.08, 0.03, 0.03), bm.primary);
    plinth.position.y = 0.17;
    const body = new THREE.Mesh(createBeveledBlockGeo(spanWidth - 0.12, 0.56, 0.78, 0.08, 0.03, 0.03), bm.trim);
    body.position.y = 0.6;
    body.castShadow = true;
    const topBand = new THREE.Mesh(createBeveledBlockGeo(spanWidth + 0.14, 0.28, 0.94, 0.06, 0.025, 0.025), bm.accent);
    topBand.position.y = 0.96;
    group.add(plinth, body, topBand);

    const teeth = 7;
    for (let i = 0; i < teeth; i++) {
      const x = -spanWidth * 0.42 + (i / (teeth - 1)) * spanWidth * 0.84;
      const fin =
        atmosphere === 'kingdom'
          ? new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), bm.metal)
          : new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 6), bm.metal);
      fin.position.set(x, 1.28, 0.04);
      group.add(fin);
    }
    return { group };
  }

  if (kind === 'pendulum') {
    const arch = buildTempleArchway(mats, 8.1, 5.2);
    group.add(arch);

    const pivot = new THREE.Group();
    pivot.position.set(0, 5.55, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.15, 10), bm.metal);
    rod.position.y = -2.075;
    const blade = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.36, 0.22, 16, 1, false, 0, Math.PI),
      atmosphere === 'kingdom' ? bm.metal : mats.steelBladeMat,
    );
    blade.rotation.x = Math.PI / 2;
    blade.rotation.z = Math.PI;
    blade.position.y = -4.0;
    const rim = new THREE.Mesh(createBeveledBlockGeo(2.75, 0.3, 0.3, 0.06, 0.025, 0.025), bm.accent);
    rim.position.y = -3.96;
    const collar = new THREE.Mesh(createBeveledBlockGeo(1.1, 0.42, 0.36, 0.06, 0.025, 0.025), bm.primary);
    collar.position.y = -3.65;
    const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), bm.trim);
    spikeL.rotation.z = Math.PI / 2;
    spikeL.position.set(-1.55, -4.1, 0);
    const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), bm.trim);
    spikeR.rotation.z = -Math.PI / 2;
    spikeR.position.set(1.55, -4.1, 0);

    pivot.add(rod, blade, rim, collar, spikeL, spikeR);
    group.add(pivot);
    return { group, pendulumPivot: pivot };
  }

  return { group };
}

export function buildHotAirBalloon(mats: SharedMaterials, atmosphere: AtmosphereId): { group: THREE.Group; flame: THREE.Mesh } {
  const bm = mats.biomeMats[atmosphere];
  const group = new THREE.Group();

  // Open-top wicker basket gondola (character sits inside at y=0.15)
  const floor = new THREE.Mesh(createBeveledBlockGeo(1.48, 0.16, 1.48, 0.18, 0.04, 0.04), mats.woodBridgeMat);
  floor.position.y = 0.08;
  floor.castShadow = true;
  group.add(floor);

  for (const [wx, wz, sx, sz] of [
    [0, 0.68, 1.46, 0.12],
    [0, -0.68, 1.46, 0.12],
    [-0.68, 0, 0.12, 1.46],
    [0.68, 0, 0.12, 1.46],
  ]) {
    const wall = new THREE.Mesh(createBeveledBlockGeo(sx, 0.86, sz, 0.04, 0.02, 0.02), mats.trunkMat);
    wall.position.set(wx, 0.5, wz);
    wall.castShadow = true;
    group.add(wall);
  }

  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 4), mats.bronzeMat);
  basketRim.rotation.x = Math.PI / 2;
  basketRim.rotation.z = Math.PI / 4;
  basketRim.scale.set(1.0, 1.0, 1.0);
  basketRim.position.y = 0.96;
  group.add(basketRim);

  // 4 Suspension Ropes rising cleanly outside explorer's silhouette
  for (const [rx, rz] of [
    [-0.66, -0.66],
    [0.66, -0.66],
    [-0.66, 0.66],
    [0.66, 0.66],
  ]) {
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx, 0.95, rz),
      new THREE.Vector3(rx * 1.12, 1.85, rz * 1.12),
      new THREE.Vector3(rx * 0.95, 2.75, rz * 0.95),
    ]);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 8, 0.03, 6, false), mats.bronzeMat);
    group.add(rope);
  }

  // Brass Burner Ring & Flame
  const burnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), mats.bronzeMat);
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.y = 2.25;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 10), mats.flameMat);
  flame.position.y = 2.58;
  group.add(burnerRing, flame);

  // Sculpted Multi-Colored Teardrop Envelope
  const envPts = [
    new THREE.Vector2(0.0, 2.55),
    new THREE.Vector2(0.68, 2.58),
    new THREE.Vector2(1.42, 3.25),
    new THREE.Vector2(2.15, 4.18),
    new THREE.Vector2(2.26, 4.98),
    new THREE.Vector2(1.75, 5.75),
    new THREE.Vector2(0.85, 6.18),
    new THREE.Vector2(0.0, 6.28),
  ];
  const envelope = new THREE.Mesh(new THREE.LatheGeometry(envPts, 24), bm.accent);
  envelope.castShadow = true;
  group.add(envelope);

  const stripeBelt = new THREE.Mesh(new THREE.TorusGeometry(2.23, 0.24, 10, 24), bm.trim);
  stripeBelt.rotation.x = Math.PI / 2;
  stripeBelt.position.y = 4.65;
  const upperBand = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.16, 8, 22), bm.metal);
  upperBand.rotation.x = Math.PI / 2;
  upperBand.position.y = 5.65;
  const throatRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 8, 18), mats.bronzeMat);
  throatRing.rotation.x = Math.PI / 2;
  throatRing.position.y = 2.6;
  const topCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.bronzeMat);
  topCrown.position.y = 6.45;
  group.add(stripeBelt, upperBand, throatRing, topCrown);

  return { group, flame };
}

export function buildSkyGlider(mats: SharedMaterials, atmosphere: AtmosphereId): THREE.Group {
  const bm = mats.biomeMats[atmosphere];
  const group = new THREE.Group();

  // Delta Bamboo & Silk Wing Canopy
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.35);
  wingShape.lineTo(3.15, -0.85);
  wingShape.lineTo(1.2, -1.15);
  wingShape.lineTo(0, -0.65);
  wingShape.lineTo(-1.2, -1.15);
  wingShape.lineTo(-3.15, -0.85);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);
  const canopy = new THREE.Mesh(wingGeo, bm.accent);
  canopy.position.y = 2.28;
  canopy.castShadow = true;
  group.add(canopy);

  const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), mats.bronzeMat);
  keel.rotation.x = Math.PI / 2;
  keel.position.set(0, 2.18, -0.1);
  const spreader = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.6, 8), mats.trunkMat);
  spreader.rotation.z = Math.PI / 2;
  spreader.position.set(0, 2.16, 0.52);

  // Harness trapeze bar above explorer's seat/hands
  for (const sx of [-0.55, 0.55]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 6), mats.bronzeMat);
    strut.position.set(sx, 1.68, -0.1);
    group.add(strut);
  }
  const trapeze = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 8), bm.trim);
  trapeze.rotation.z = Math.PI / 2;
  trapeze.position.set(0, 1.18, -0.1);

  const crestFin = new THREE.Mesh(createBeveledBlockGeo(0.14, 0.58, 0.95, 0.04, 0.02, 0.02), bm.trim);
  crestFin.position.set(0, 2.58, 0.8);

  group.add(keel, spreader, trapeze, crestFin);
  return group;
}

export function buildSkyRingGate(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.14, 10, 26), mats.goldCoinMat);
  const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.05, 8, 24), mats.biolumMat);
  for (const sx of [-1.72, 1.72]) {
    const wing = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.bronzeMat);
    wing.position.set(sx, 0, 0);
    group.add(wing);
  }
  group.add(ring, innerHalo);
  return group;
}

