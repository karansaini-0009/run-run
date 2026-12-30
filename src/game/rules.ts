export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type QualityPreset = 'low' | 'medium' | 'ultra';

export type PowerUpType = 'magnet' | 'shield' | 'boost' | 'multiplier';

export type AtmosphereId = 'jungle' | 'crimson' | 'sapphire' | 'moonlit' | 'kingdom';

export type AtmospherePreference = 'cycle' | AtmosphereId;

export type WeatherKind = 'sunbeams' | 'embers' | 'mist' | 'fireflies' | 'pollen';

export type CharacterId = 'aria' | 'kaelen' | 'sora' | 'kieran' | 'talia';

export type AccentId = 'crimson' | 'emerald' | 'gold' | 'cobalt';

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  title: string;
  description: string;
  unlockCost: number;
  skillName: string;
  skillDescription: string;
  specs: {
    speedLabel: string;
    agilityLabel: string;
    fortuneLabel: string;
  };
  speedMult: number;
  powerUpDurMult: number;
  skyRideDurMult: number;
  stumbleWindowMult: number;
  diamondChanceMult: number;
  scoreMult: number;
  startPowerUp: { type: PowerUpType; duration: number };
  tunicColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  bootColor: number;
  packColor: number;
  hasHat: boolean;
  hasGoggles: boolean;
  hasLantern: boolean;
  badgeColor: string;
}

export const CHARACTER_ORDER: CharacterId[] = ['aria', 'kaelen', 'sora', 'kieran', 'talia'];

export const CHARACTER_DEFS: Record<CharacterId, CharacterDefinition> = {
  aria: {
    id: 'aria',
    name: 'Aria Vance',
    title: 'Jungle Archaeologist',
    description: 'Agile relic seeker equipped with expedition satchel, field compass, and weathered leather hat.',
    unlockCost: 0,
    skillName: 'Relic Intuition',
    skillDescription: 'Starts every run with a 6s Coin Magnet and +15% longer power-up durations.',
    specs: {
      speedLabel: 'Balanced (1.00x)',
      agilityLabel: 'Relic +15% Dur',
      fortuneLabel: 'Start Magnet',
    },
    speedMult: 1.0,
    powerUpDurMult: 1.15,
    skyRideDurMult: 1.0,
    stumbleWindowMult: 1.0,
    diamondChanceMult: 1.0,
    scoreMult: 1.0,
    startPowerUp: { type: 'magnet', duration: 6 },
    tunicColor: 0x3b6e5c,
    pantsColor: 0x38342e,
    skinColor: 0xd9a47e,
    hairColor: 0x3b2314,
    bootColor: 0x4d2f1a,
    packColor: 0x6b4528,
    hasHat: true,
    hasGoggles: false,
    hasLantern: false,
    badgeColor: '#56b881',
  },
  kaelen: {
    id: 'kaelen',
    name: 'Kaelen Voss',
    title: 'Canopy Pathfinder',
    description: 'Cliffside explorer wearing a rugged slate tunic, brass expedition goggles, and leather pack.',
    unlockCost: 10000,
    skillName: 'Iron Aegis',
    skillDescription: 'Starts runs with an 8s Aegis Shield, +6% sprint pace, and 35% faster stumble recovery.',
    specs: {
      speedLabel: 'Swift (+6%)',
      agilityLabel: 'Fast Recovery',
      fortuneLabel: 'Start Shield',
    },
    speedMult: 1.06,
    powerUpDurMult: 1.0,
    skyRideDurMult: 1.0,
    stumbleWindowMult: 0.65,
    diamondChanceMult: 1.15,
    scoreMult: 1.05,
    startPowerUp: { type: 'shield', duration: 8 },
    tunicColor: 0x324b69,
    pantsColor: 0x4a3b30,
    skinColor: 0xc98f68,
    hairColor: 0x1e1815,
    bootColor: 0x3b281c,
    packColor: 0x7d4c2a,
    hasHat: false,
    hasGoggles: true,
    hasLantern: false,
    badgeColor: '#e87a48',
  },
  sora: {
    id: 'sora',
    name: 'Sora Ren',
    title: 'Night Sanctum Scout',
    description: 'Midnight temple tracker carrying a relic lantern and bronze bracers.',
    unlockCost: 13000,
    skillName: 'Diamond Sense',
    skillDescription: 'Doubles rare Diamond finds during runs, grants +25% score bonus, and starts with 2x Multiplier.',
    specs: {
      speedLabel: 'Agile (+4%)',
      agilityLabel: '2x Rare Gems',
      fortuneLabel: '+25% Score',
    },
    speedMult: 1.04,
    powerUpDurMult: 1.05,
    skyRideDurMult: 1.0,
    stumbleWindowMult: 0.85,
    diamondChanceMult: 2.0,
    scoreMult: 1.25,
    startPowerUp: { type: 'multiplier', duration: 8 },
    tunicColor: 0x26293d,
    pantsColor: 0x1b1d29,
    skinColor: 0xe3b698,
    hairColor: 0x151824,
    bootColor: 0x242630,
    packColor: 0x33384a,
    hasHat: false,
    hasGoggles: false,
    hasLantern: true,
    badgeColor: '#75b8ff',
  },
  kieran: {
    id: 'kieran',
    name: 'Kieran Thorne',
    title: 'Skyward Aeronaut',
    description: 'Canyon balloonist sporting crimson aviator brass goggles, leather harness, and sky-crest boots.',
    unlockCost: 17000,
    skillName: 'Skybound Tailwind',
    skillDescription: '+10% sprint pace, starts with 6s Hyper Boost, +30% longer Balloon & Glider sky rides, and 1.5x Diamonds.',
    specs: {
      speedLabel: 'Rapid (+10%)',
      agilityLabel: '+30% Sky Ride',
      fortuneLabel: 'Start Boost',
    },
    speedMult: 1.1,
    powerUpDurMult: 1.1,
    skyRideDurMult: 1.3,
    stumbleWindowMult: 0.8,
    diamondChanceMult: 1.5,
    scoreMult: 1.2,
    startPowerUp: { type: 'boost', duration: 6 },
    tunicColor: 0x7d3524,
    pantsColor: 0x3b2c20,
    skinColor: 0xd49d76,
    hairColor: 0x472816,
    bootColor: 0x2b1d12,
    packColor: 0x8c5628,
    hasHat: false,
    hasGoggles: true,
    hasLantern: true,
    badgeColor: '#ff9c4a',
  },
  talia: {
    id: 'talia',
    name: 'Talia Crown',
    title: 'Sun Citadel Empress',
    description: 'Regal temple champion dressed in royal indigo and hammered sun-gold expedition vestments.',
    unlockCost: 22000,
    skillName: 'Imperial Fortune',
    skillDescription: '+45% score bonus, +35% relic durations, 2.5x rare Diamond rate, and starts with a 10s Aegis Shield.',
    specs: {
      speedLabel: 'Swift (+8%)',
      agilityLabel: '2.5x Rare Gems',
      fortuneLabel: '+45% Score',
    },
    speedMult: 1.08,
    powerUpDurMult: 1.35,
    skyRideDurMult: 1.15,
    stumbleWindowMult: 0.7,
    diamondChanceMult: 2.5,
    scoreMult: 1.45,
    startPowerUp: { type: 'shield', duration: 10 },
    tunicColor: 0x4b2f6e,
    pantsColor: 0x271b3d,
    skinColor: 0xbf8661,
    hairColor: 0x16111c,
    bootColor: 0x382616,
    packColor: 0x9c7227,
    hasHat: true,
    hasGoggles: false,
    hasLantern: true,
    badgeColor: '#ffd166',
  },
};

export interface AccentDefinition {
  id: AccentId;
  name: string;
  hex: string;
  color: number;
}

export const ACCENT_ORDER: AccentId[] = ['crimson', 'emerald', 'gold', 'cobalt'];

export const ACCENT_DEFS: Record<AccentId, AccentDefinition> = {
  crimson: { id: 'crimson', name: 'Crimson Sash', hex: '#c83e33', color: 0xc83e33 },
  emerald: { id: 'emerald', name: 'Jade Sash', hex: '#2e9c6a', color: 0x2e9c6a },
  gold: { id: 'gold', name: 'Sun Gold', hex: '#d99e2b', color: 0xd99e2b },
  cobalt: { id: 'cobalt', name: 'Sapphire', hex: '#387de0', color: 0x387de0 },
};

export interface JungleAtmosphereConfig {
  id: AtmosphereId;
  name: string;
  subtitle: string;
  description: string;
  unlockCostDiamonds: number;
  weather: WeatherKind;
  isNight: boolean;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunOpacity: number;
  moonOpacity: number;
  starsOpacity: number;
  cloudColor: number;
  cloudOpacity: number;
  dirLightColor: number;
  dirLightIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  lanternColor: number;
  lanternIntensity: number;
  roadTint: number;
  wallTint: number;
  pillarTint: number;
  waterColor: number;
  waterEmissive: number;
  foliageTint: number;
  botanicalTint: number;
  cliffTint: number;
  accentHex: string;
}

export const ATMOSPHERE_ORDER: AtmosphereId[] = ['jungle', 'crimson', 'sapphire', 'moonlit', 'kingdom'];

export const JUNGLE_ATMOSPHERES: Record<AtmosphereId, JungleAtmosphereConfig> = {
  jungle: {
    id: 'jungle',
    name: 'Emerald Jungle',
    subtitle: 'Sunlit rainforest canopy & turquoise rapids',
    description: 'Lush mossy flagstones, twin jungle waterfalls, soaring birds, and dense rainforest canopy.',
    unlockCostDiamonds: 0,
    weather: 'sunbeams',
    isNight: false,
    skyTop: '#1c4454',
    skyMid: '#437c78',
    skyHorizon: '#b9cc9e',
    fogColor: 0x4f6d54,
    fogDensity: 0.0082,
    sunColor: 0xf7dca0,
    sunOpacity: 0.72,
    moonOpacity: 0.0,
    starsOpacity: 0.0,
    cloudColor: 0xf0e4ca,
    cloudOpacity: 0.45,
    dirLightColor: 0xfce0a6,
    dirLightIntensity: 2.25,
    hemiSky: 0x93cbd9,
    hemiGround: 0x324727,
    hemiIntensity: 0.85,
    lanternColor: 0xe6882e,
    lanternIntensity: 4.5,
    roadTint: 0xddd4c2,
    wallTint: 0xc2c8b0,
    pillarTint: 0xdfd4bc,
    waterColor: 0x16736a,
    waterEmissive: 0x072622,
    foliageTint: 0x2f6e30,
    botanicalTint: 0xd8ebc4,
    cliffTint: 0x878374,
    accentHex: '#5fd178',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Canyon',
    subtitle: 'Terracotta mesas, amber dusk & ember winds',
    description: 'Carved red-sandstone viaducts winding through sun-baked canyon gorges and warm amber spires.',
    unlockCostDiamonds: 50,
    weather: 'embers',
    isNight: false,
    skyTop: '#3d1c1d',
    skyMid: '#8a3e29',
    skyHorizon: '#d48d55',
    fogColor: 0x703b2a,
    fogDensity: 0.0084,
    sunColor: 0xffb366,
    sunOpacity: 0.78,
    moonOpacity: 0.0,
    starsOpacity: 0.0,
    cloudColor: 0xe8ae7b,
    cloudOpacity: 0.44,
    dirLightColor: 0xffbe7d,
    dirLightIntensity: 2.2,
    hemiSky: 0xe09b6c,
    hemiGround: 0x452218,
    hemiIntensity: 0.82,
    lanternColor: 0xf07d24,
    lanternIntensity: 5.5,
    roadTint: 0xd9b393,
    wallTint: 0xb87654,
    pillarTint: 0xdcb38c,
    waterColor: 0x6e3726,
    waterEmissive: 0x261009,
    foliageTint: 0x5c5b2a,
    botanicalTint: 0xc9b47b,
    cliffTint: 0x9c553b,
    accentHex: '#f07d48',
  },
  sapphire: {
    id: 'sapphire',
    name: 'Sapphire Rapids',
    subtitle: 'Glacial turquoise falls & crisp alpine mist',
    description: 'High-altitude slate aqueducts suspended above roaring sapphire rapids and misty granite peaks.',
    unlockCostDiamonds: 70,
    weather: 'mist',
    isNight: false,
    skyTop: '#163554',
    skyMid: '#377396',
    skyHorizon: '#a9cedb',
    fogColor: 0x466d82,
    fogDensity: 0.0086,
    sunColor: 0xe6f3ff,
    sunOpacity: 0.68,
    moonOpacity: 0.0,
    starsOpacity: 0.0,
    cloudColor: 0xdbeff7,
    cloudOpacity: 0.48,
    dirLightColor: 0xe8f3ff,
    dirLightIntensity: 2.15,
    hemiSky: 0x9ad4eb,
    hemiGround: 0x293b47,
    hemiIntensity: 0.88,
    lanternColor: 0x59b8ff,
    lanternIntensity: 4.5,
    roadTint: 0xcfd6db,
    wallTint: 0x96aab8,
    pillarTint: 0xd4dee3,
    waterColor: 0x166d96,
    waterEmissive: 0x072638,
    foliageTint: 0x246159,
    botanicalTint: 0xbce3d6,
    cliffTint: 0x6a7c87,
    accentHex: '#52c4ff',
  },
  moonlit: {
    id: 'moonlit',
    name: 'Moonlit Sanctum',
    subtitle: 'Silver full moon, fireflies & quiet ruins',
    description: 'Midnight temple causeways lit by crisp silver moonlight, drifting fireflies, and ancient stone.',
    unlockCostDiamonds: 100,
    weather: 'fireflies',
    isNight: true,
    skyTop: '#060c18',
    skyMid: '#10243f',
    skyHorizon: '#24415c',
    fogColor: 0x122236,
    fogDensity: 0.0092,
    sunColor: 0xc8dcf7,
    sunOpacity: 0.0,
    moonOpacity: 0.92,
    starsOpacity: 0.9,
    cloudColor: 0x284061,
    cloudOpacity: 0.36,
    dirLightColor: 0xb0cefa,
    dirLightIntensity: 1.7,
    hemiSky: 0x638cc2,
    hemiGround: 0x1b252e,
    hemiIntensity: 0.78,
    lanternColor: 0xe89438,
    lanternIntensity: 6.5,
    roadTint: 0x99a8bd,
    wallTint: 0x7b8d9e,
    pillarTint: 0xa7b6cc,
    waterColor: 0x0f3959,
    waterEmissive: 0x071d30,
    foliageTint: 0x245249,
    botanicalTint: 0x568899,
    cliffTint: 0x616f82,
    accentHex: '#73c2ff',
  },
  kingdom: {
    id: 'kingdom',
    name: 'Forgotten Kingdom',
    subtitle: 'Golden limestone citadel & sunlit ruins',
    description: 'Sun-bleached sandstone arches, overgrown olive moss, and warm afternoon dust over ancient ruins.',
    unlockCostDiamonds: 300,
    weather: 'pollen',
    isNight: false,
    skyTop: '#2a4552',
    skyMid: '#6a826f',
    skyHorizon: '#d9c698',
    fogColor: 0x756d51,
    fogDensity: 0.008,
    sunColor: 0xf7d88d,
    sunOpacity: 0.74,
    moonOpacity: 0.0,
    starsOpacity: 0.0,
    cloudColor: 0xf0e0ba,
    cloudOpacity: 0.44,
    dirLightColor: 0xfce1a4,
    dirLightIntensity: 2.22,
    hemiSky: 0xd9cfa8,
    hemiGround: 0x453e26,
    hemiIntensity: 0.84,
    lanternColor: 0xe69c35,
    lanternIntensity: 4.5,
    roadTint: 0xe3d2ae,
    wallTint: 0xc2b086,
    pillarTint: 0xe8d9b7,
    waterColor: 0x2a6e63,
    waterEmissive: 0x0d2621,
    foliageTint: 0x4c6b2d,
    botanicalTint: 0xd4db9e,
    cliffTint: 0x998c6b,
    accentHex: '#e8b954',
  },
};

export const WORLD_CYCLE_DISTANCE_M = 220;

export function getAtmosphereForDistance(
  distanceMeters: number,
  preference: AtmospherePreference,
  unlockedWorlds: AtmosphereId[] = ATMOSPHERE_ORDER,
): AtmosphereId {
  const pool: AtmosphereId[] =
    unlockedWorlds.length > 0 ? ATMOSPHERE_ORDER.filter((id) => unlockedWorlds.includes(id)) : ['jungle'];
  const validPool: AtmosphereId[] = pool.length > 0 ? pool : ['jungle'];
  if (preference !== 'cycle') {
    return validPool.includes(preference) ? preference : validPool[0];
  }
  const index = Math.floor(Math.max(0, distanceMeters) / WORLD_CYCLE_DISTANCE_M) % validPool.length;
  return validPool[index];
}

export type ObstacleKind =
  | 'pillar'
  | 'boulder'
  | 'fire_beam'
  | 'hanging_branch'
  | 'pendulum'
  | 'gap'
  | 'low_wall'
  | 'fallen_tree'
  | 'broken_wall';

export type SkyRideKind = 'balloon' | 'glider';

export type TileKind =
  | 'straight'
  | 'narrow'
  | 'gap'
  | 'turn_left'
  | 'turn_right'
  | 'turn_fork'
  | 'balloon_launch'
  | 'glider_launch';

export const SKY_RIDE_CONSTANTS = {
  DURATION_SEC: 10.5,
  CRUISE_ALTITUDE: 15.5,
  ASCENT_FRAC: 0.2,
  DESCENT_FRAC: 0.22,
  FIRST_BALLOON_DISTANCE_M: 2000,
  FIRST_GLIDER_DISTANCE_M: 5000,
  MIN_GAP_SEGMENTS: 20,
  REPEAT_SEGMENTS: 188,
} as const;

export function getSkyRidePhase(progress01: number): 'ascending' | 'cruising' | 'descending' {
  const p = Math.max(0, Math.min(1, progress01));
  if (p < SKY_RIDE_CONSTANTS.ASCENT_FRAC) return 'ascending';
  if (p > 1 - SKY_RIDE_CONSTANTS.DESCENT_FRAC) return 'descending';
  return 'cruising';
}

export function computeSkyRideAltitude(
  progress01: number,
  cruiseAlt = SKY_RIDE_CONSTANTS.CRUISE_ALTITUDE,
): number {
  const p = Math.max(0, Math.min(1, progress01));
  const asc = SKY_RIDE_CONSTANTS.ASCENT_FRAC;
  const desc = SKY_RIDE_CONSTANTS.DESCENT_FRAC;
  if (p < asc) {
    const t = p / asc;
    const ease = t * t * (3 - 2 * t);
    return ease * cruiseAlt;
  }
  if (p > 1 - desc) {
    const t = (1 - p) / desc;
    const ease = t * t * (3 - 2 * t);
    return ease * cruiseAlt;
  }
  return cruiseAlt + Math.sin(((p - asc) / (1 - asc - desc)) * Math.PI * 2) * 0.45;
}

export type LaneIndex = -1 | 0 | 1;

export type DeathReason = 'guardian' | 'chasm' | 'pillar' | 'fire' | 'pendulum';

export interface UpgradeDefinition {
  id: PowerUpType;
  name: string;
  description: string;
  baseDuration: number;
  durationPerLevel: number;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  color: string;
}

export const UPGRADE_DEFS: Record<PowerUpType, UpgradeDefinition> = {
  magnet: {
    id: 'magnet',
    name: 'Coin Magnet',
    description: 'Pulls nearby temple gold coins across all three lanes.',
    baseDuration: 7,
    durationPerLevel: 2,
    maxLevel: 5,
    baseCost: 150,
    costStep: 150,
    color: '#6ec4e8',
  },
  shield: {
    id: 'shield',
    name: 'Aegis Shield',
    description: 'Absorbs one fatal obstacle hit or guardian lunge.',
    baseDuration: 10,
    durationPerLevel: 2.5,
    maxLevel: 5,
    baseCost: 200,
    costStep: 200,
    color: '#e6b84c',
  },
  boost: {
    id: 'boost',
    name: 'Hyper Boost',
    description: 'Blazing sprint with invincibility, FOV surge, and faster travel.',
    baseDuration: 4,
    durationPerLevel: 1,
    maxLevel: 5,
    baseCost: 250,
    costStep: 225,
    color: '#f27835',
  },
  multiplier: {
    id: 'multiplier',
    name: 'Sun Multiplier',
    description: 'Doubles score and coin pickup value while active.',
    baseDuration: 8,
    durationPerLevel: 2,
    maxLevel: 5,
    baseCost: 180,
    costStep: 180,
    color: '#7cd179',
  },
};

export type MissionMetric = 'distance' | 'coins' | 'jumps' | 'slides' | 'powerups';

export interface MissionDef {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  reward: number;
  isDaily?: boolean;
}

export interface MissionState {
  id: string;
  progress: number;
  claimed: boolean;
}

export const MISSION_CATALOG: MissionDef[] = [
  { id: 'dist_300', title: 'Explore 300m Total Distance', metric: 'distance', target: 300, reward: 120 },
  { id: 'coins_50', title: 'Collect 50 Gold Coins', metric: 'coins', target: 50, reward: 140 },
  { id: 'jumps_10', title: 'Vault 10 Barriers or Chasms', metric: 'jumps', target: 10, reward: 110 },
  { id: 'slides_8', title: 'Slide Under 8 Beams or Boughs', metric: 'slides', target: 8, reward: 125 },
  { id: 'power_3', title: 'Activate 3 Ancient Relics', metric: 'powerups', target: 3, reward: 150 },
  { id: 'daily_800', title: 'Daily Challenge: Sprint 800m Total', metric: 'distance', target: 800, reward: 320, isDaily: true },
];

export interface RunMissionStats {
  distance: number;
  coins: number;
  jumps: number;
  slides: number;
  powerups: number;
}

export interface SaveData {
  coins: number;
  diamonds: number;
  bestScore: number;
  bestDistance: number;
  upgrades: Record<PowerUpType, number>;
  unlockedWorlds: AtmosphereId[];
  atmospherePreference: AtmospherePreference;
  unlockedCharacters: CharacterId[];
  selectedCharacter: CharacterId;
  selectedAccent: AccentId;
  missions: Record<string, MissionState>;
  quality: QualityPreset;
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  weatherEnabled: boolean;
}

function createInitialMissions(): Record<string, MissionState> {
  const out: Record<string, MissionState> = {};
  for (const m of MISSION_CATALOG) {
    out[m.id] = { id: m.id, progress: 0, claimed: false };
  }
  return out;
}

export const DEFAULT_SAVE_DATA: SaveData = {
  coins: 400,
  diamonds: 2,
  bestScore: 0,
  bestDistance: 0,
  upgrades: {
    magnet: 1,
    shield: 1,
    boost: 1,
    multiplier: 1,
  },
  unlockedWorlds: ['jungle'],
  atmospherePreference: 'cycle',
  unlockedCharacters: ['aria'],
  selectedCharacter: 'aria',
  selectedAccent: 'crimson',
  missions: createInitialMissions(),
  quality: 'ultra',
  muted: false,
  musicEnabled: true,
  sfxEnabled: true,
  weatherEnabled: true,
};

export const SAVE_STORAGE_KEY = 'sanctum_run_save_v3';

export const GAME_CONSTANTS = {
  LANE_WIDTH: 2.35,
  SEGMENT_LENGTH: 16,
  START_SPEED: 13.5,
  MAX_SPEED: 30.0,
  SPEED_ACCEL_PER_SEC: 0.15,
  BOOST_SPEED_BONUS: 12.5,
  GRAVITY: 42.0,
  FAST_FALL_GRAVITY: 115.0,
  JUMP_VELOCITY: 14.8,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER: 0.14,
  SLIDE_DURATION: 0.68,
  PLAYER_STAND_HEIGHT: 1.85,
  PLAYER_SLIDE_HEIGHT: 0.85,
  STUMBLE_WINDOW: 5.0,
  SAFE_START_SEGMENTS: 5,
  TURN_WINDOW_HALF: 4.4,
  MAGNET_RADIUS: 6.8,
  REVIVE_COST: 100,
  REVIVE_INVINCIBLE_SEC: 3.0,
} as const;

export const QUALITY_SCALE: Record<QualityPreset, { scale: number; sharpen: boolean; label: string; shadows: boolean; particleBudget: number }> = {
  low: { scale: 0.65, sharpen: false, label: 'Low · 0.65x', shadows: false, particleBudget: 90 },
  medium: { scale: 0.8, sharpen: true, label: 'Medium · 0.80x', shadows: true, particleBudget: 160 },
  ultra: { scale: 1.0, sharpen: true, label: 'Ultra · SSAO', shadows: true, particleBudget: 240 },
};

export interface UpgradeCostInfo {
  level: number;
  maxLevel: number;
  isMaxed: boolean;
  cost: number;
  currentDuration: number;
  nextDuration: number;
}

export function getUpgradeInfo(id: PowerUpType, level: number): UpgradeCostInfo {
  const def = UPGRADE_DEFS[id];
  const clamped = Math.max(1, Math.min(def.maxLevel, Math.floor(level)));
  const isMaxed = clamped >= def.maxLevel;
  const cost = isMaxed ? 0 : def.baseCost + (clamped - 1) * def.costStep;
  const currentDuration = def.baseDuration + (clamped - 1) * def.durationPerLevel;
  const nextDuration = isMaxed ? currentDuration : def.baseDuration + clamped * def.durationPerLevel;
  return { level: clamped, maxLevel: def.maxLevel, isMaxed, cost, currentDuration, nextDuration };
}

export function getPowerUpDuration(id: PowerUpType, level: number): number {
  return getUpgradeInfo(id, level).currentDuration;
}

export function purchaseUpgrade(save: SaveData, id: PowerUpType): { ok: boolean; save: SaveData } {
  const info = getUpgradeInfo(id, save.upgrades[id] ?? 1);
  if (info.isMaxed || save.coins < info.cost) {
    return { ok: false, save };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - info.cost,
      upgrades: {
        ...save.upgrades,
        [id]: info.level + 1,
      },
    },
  };
}

export function unlockCharacter(save: SaveData, charId: CharacterId): { ok: boolean; save: SaveData } {
  if (save.unlockedCharacters.includes(charId)) {
    return { ok: true, save: { ...save, selectedCharacter: charId } };
  }
  const cost = CHARACTER_DEFS[charId].unlockCost;
  if (save.coins < cost) return { ok: false, save };
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - cost,
      unlockedCharacters: [...save.unlockedCharacters, charId],
      selectedCharacter: charId,
    },
  };
}

export function getUnlockableCharacter(save: SaveData): CharacterDefinition | null {
  for (const id of CHARACTER_ORDER) {
    if (!save.unlockedCharacters.includes(id) && save.coins >= CHARACTER_DEFS[id].unlockCost) {
      return CHARACTER_DEFS[id];
    }
  }
  return null;
}

export function getNextLockedCharacter(save: SaveData): CharacterDefinition | null {
  for (const id of CHARACTER_ORDER) {
    if (!save.unlockedCharacters.includes(id)) {
      return CHARACTER_DEFS[id];
    }
  }
  return null;
}

export function unlockWorld(save: SaveData, worldId: AtmosphereId): { ok: boolean; save: SaveData } {
  if (save.unlockedWorlds.includes(worldId)) {
    return { ok: true, save: { ...save, atmospherePreference: worldId } };
  }
  const cost = JUNGLE_ATMOSPHERES[worldId].unlockCostDiamonds;
  if (save.diamonds < cost) return { ok: false, save };
  return {
    ok: true,
    save: {
      ...save,
      diamonds: save.diamonds - cost,
      unlockedWorlds: [...save.unlockedWorlds, worldId],
      atmospherePreference: worldId,
    },
  };
}

export function applyRunToMissions(save: SaveData, run: RunMissionStats): SaveData {
  const nextMissions: Record<string, MissionState> = { ...save.missions };
  for (const def of MISSION_CATALOG) {
    const prev = nextMissions[def.id] ?? { id: def.id, progress: 0, claimed: false };
    const delta = run[def.metric] ?? 0;
    nextMissions[def.id] = {
      ...prev,
      progress: Math.min(def.target, prev.progress + Math.max(0, Math.round(delta))),
    };
  }
  return {
    ...save,
    missions: nextMissions,
  };
}

export function claimMissionReward(save: SaveData, missionId: string): { ok: boolean; save: SaveData } {
  const def = MISSION_CATALOG.find((m) => m.id === missionId);
  const st = save.missions[missionId];
  if (!def || !st || st.claimed || st.progress < def.target) {
    return { ok: false, save };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins + def.reward,
      missions: {
        ...save.missions,
        [missionId]: { ...st, claimed: true },
      },
    },
  };
}

export function loadSaveData(storage?: Pick<Storage, 'getItem'>): SaveData {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return cloneDefaultSave();
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) return cloneDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData> & { biomePreference?: string };

    const quality: QualityPreset =
      parsed.quality === 'low' || parsed.quality === 'medium' || parsed.quality === 'ultra'
        ? parsed.quality
        : DEFAULT_SAVE_DATA.quality;

    let atmospherePreference: AtmospherePreference = 'cycle';
    const pref = parsed.atmospherePreference as string | undefined;
    if (pref === 'cycle' || ATMOSPHERE_ORDER.includes(pref as AtmosphereId)) {
      atmospherePreference = pref as AtmospherePreference;
    } else if (pref === 'day' || parsed.biomePreference === 'jungle') {
      atmospherePreference = 'jungle';
    } else if (pref === 'night' || parsed.biomePreference === 'moonlit') {
      atmospherePreference = 'moonlit';
    } else if (parsed.biomePreference && ATMOSPHERE_ORDER.includes(parsed.biomePreference as AtmosphereId)) {
      atmospherePreference = parsed.biomePreference as AtmospherePreference;
    }

    const unlockedWorlds = Array.isArray(parsed.unlockedWorlds)
      ? Array.from(new Set<AtmosphereId>(['jungle', ...parsed.unlockedWorlds.filter((w): w is AtmosphereId => ATMOSPHERE_ORDER.includes(w))]))
      : pref === 'night'
        ? (['jungle', 'moonlit'] as AtmosphereId[])
        : [...DEFAULT_SAVE_DATA.unlockedWorlds];

    if (atmospherePreference !== 'cycle' && !unlockedWorlds.includes(atmospherePreference)) {
      atmospherePreference = 'jungle';
    }

    const unlockedCharacters = Array.isArray(parsed.unlockedCharacters)
      ? Array.from(new Set<CharacterId>(['aria', ...parsed.unlockedCharacters.filter((c): c is CharacterId => CHARACTER_ORDER.includes(c))]))
      : [...DEFAULT_SAVE_DATA.unlockedCharacters];

    const selectedCharacter: CharacterId =
      parsed.selectedCharacter && unlockedCharacters.includes(parsed.selectedCharacter)
        ? parsed.selectedCharacter
        : 'aria';

    const selectedAccent: AccentId =
      parsed.selectedAccent && ACCENT_ORDER.includes(parsed.selectedAccent)
        ? parsed.selectedAccent
        : 'crimson';

    const missions = createInitialMissions();
    if (parsed.missions && typeof parsed.missions === 'object') {
      for (const m of MISSION_CATALOG) {
        const pm = parsed.missions[m.id];
        if (pm && typeof pm.progress === 'number') {
          missions[m.id] = {
            id: m.id,
            progress: Math.max(0, Math.min(m.target, Math.floor(pm.progress))),
            claimed: Boolean(pm.claimed),
          };
        }
      }
    }

    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : DEFAULT_SAVE_DATA.coins,
      diamonds: typeof parsed.diamonds === 'number' && Number.isFinite(parsed.diamonds) ? Math.max(0, Math.floor(parsed.diamonds)) : DEFAULT_SAVE_DATA.diamonds,
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      bestDistance: typeof parsed.bestDistance === 'number' && Number.isFinite(parsed.bestDistance) ? Math.max(0, Math.floor(parsed.bestDistance)) : 0,
      upgrades: {
        magnet: clampLevel(parsed.upgrades?.magnet, UPGRADE_DEFS.magnet.maxLevel),
        shield: clampLevel(parsed.upgrades?.shield, UPGRADE_DEFS.shield.maxLevel),
        boost: clampLevel(parsed.upgrades?.boost, UPGRADE_DEFS.boost.maxLevel),
        multiplier: clampLevel(parsed.upgrades?.multiplier, UPGRADE_DEFS.multiplier.maxLevel),
      },
      unlockedWorlds,
      atmospherePreference,
      unlockedCharacters,
      selectedCharacter,
      selectedAccent,
      missions,
      quality,
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled ?? true,
      sfxEnabled: parsed.sfxEnabled ?? true,
      weatherEnabled: parsed.weatherEnabled ?? true,
    };
  } catch {
    return cloneDefaultSave();
  }
}

function cloneDefaultSave(): SaveData {
  return {
    ...DEFAULT_SAVE_DATA,
    upgrades: { ...DEFAULT_SAVE_DATA.upgrades },
    unlockedWorlds: [...DEFAULT_SAVE_DATA.unlockedWorlds],
    unlockedCharacters: [...DEFAULT_SAVE_DATA.unlockedCharacters],
    missions: createInitialMissions(),
  };
}

export function persistSaveData(save: SaveData, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

function clampLevel(val: unknown, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 1;
  return Math.max(1, Math.min(max, Math.floor(val)));
}

export type FlowPhase = 'opening' | 'build' | 'peak' | 'relief';

export interface DifficultyWaveState {
  phase: FlowPhase;
  waveIndex: number;
  intensity: number;
  speedMod: number;
  allowSlide: boolean;
  allowGap: boolean;
  allowDoubleLane: boolean;
  allowPendulum: boolean;
  minObstacleCooldown: number;
  obstacleSpawnChance: number;
  powerUpBonus: number;
}

export function computeDifficultyWave(distanceMeters: number): DifficultyWaveState {
  const d = Math.max(0, distanceMeters);
  if (d < 130) {
    const t = d / 130;
    return {
      phase: 'opening',
      waveIndex: 0,
      intensity: 0.08 + t * 0.16,
      speedMod: 0,
      allowSlide: d >= 96,
      allowGap: false,
      allowDoubleLane: false,
      allowPendulum: false,
      minObstacleCooldown: 2,
      obstacleSpawnChance: 0.52,
      powerUpBonus: 0.1,
    };
  }

  const waveLen = 200;
  const rel = d - 130;
  const waveIndex = Math.floor(rel / waveLen);
  const waveT = (rel % waveLen) / waveLen;

  const baseline = Math.min(0.36, 0.2 + waveIndex * 0.04);
  const peak = Math.min(0.86, 0.5 + waveIndex * 0.075);

  if (waveT < 0.52) {
    const k = 0.5 - 0.5 * Math.cos((waveT / 0.52) * Math.PI);
    const intensity = baseline + (peak * 0.82 - baseline) * k;
    return {
      phase: 'build',
      waveIndex,
      intensity,
      speedMod: k * 0.85,
      allowSlide: true,
      allowGap: intensity >= 0.36,
      allowDoubleLane: intensity >= 0.56,
      allowPendulum: intensity >= 0.62,
      minObstacleCooldown: 1,
      obstacleSpawnChance: 0.58 + intensity * 0.16,
      powerUpBonus: 0.08,
    };
  }

  if (waveT < 0.72) {
    const k = Math.sin(((waveT - 0.52) / 0.2) * Math.PI);
    const intensity = peak * 0.82 + (peak - peak * 0.82) * k;
    return {
      phase: 'peak',
      waveIndex,
      intensity,
      speedMod: 0.9 + k * Math.min(1.2, 0.55 + waveIndex * 0.18),
      allowSlide: true,
      allowGap: true,
      allowDoubleLane: intensity >= 0.52,
      allowPendulum: intensity >= 0.58,
      minObstacleCooldown: 1,
      obstacleSpawnChance: 0.72 + intensity * 0.12,
      powerUpBonus: 0.05,
    };
  }

  const k = 0.5 - 0.5 * Math.cos(((waveT - 0.72) / 0.28) * Math.PI);
  const intensity = peak * 0.68 + (baseline - peak * 0.68) * k;
  return {
    phase: 'relief',
    waveIndex,
    intensity,
    speedMod: 0.5 - k * 1.4,
    allowSlide: true,
    allowGap: false,
    allowDoubleLane: false,
    allowPendulum: false,
    minObstacleCooldown: 2,
    obstacleSpawnChance: 0.44,
    powerUpBonus: 0.24,
  };
}

export function computeRunSpeed(
  elapsedSec: number,
  boostActive: boolean,
  distanceMeters = 0,
  speedMult = 1.0,
): number {
  const linearBase =
    GAME_CONSTANTS.START_SPEED + Math.max(0, elapsedSec) * GAME_CONSTANTS.SPEED_ACCEL_PER_SEC;
  const waveMod = distanceMeters > 0 ? computeDifficultyWave(distanceMeters).speedMod : 0;
  const base =
    Math.max(
      GAME_CONSTANTS.START_SPEED,
      Math.min(GAME_CONSTANTS.MAX_SPEED, linearBase + waveMod),
    ) * Math.max(0.8, speedMult);
  return boostActive ? base + GAME_CONSTANTS.BOOST_SPEED_BONUS : base;
}

export function computeScoreIncrement(distanceDelta: number, coinsCollected: number, multiplier: number): number {
  const mult = Math.max(1, multiplier);
  return (distanceDelta * 1.4 + coinsCollected * 12) * mult;
}

export interface StumbleOutcome {
  died: boolean;
  shieldConsumed: boolean;
  newStumbleTimer: number;
}

export function resolveStumbleHit(params: {
  stumbleTimer: number;
  shieldActive: boolean;
  boostActive: boolean;
  fatal: boolean;
  stumbleWindowMult?: number;
}): StumbleOutcome {
  if (params.boostActive) {
    return { died: false, shieldConsumed: false, newStumbleTimer: params.stumbleTimer };
  }
  if (params.shieldActive) {
    return { died: false, shieldConsumed: true, newStumbleTimer: 0 };
  }
  if (params.fatal || params.stumbleTimer > 0) {
    return { died: true, shieldConsumed: false, newStumbleTimer: 0 };
  }
  const win = GAME_CONSTANTS.STUMBLE_WINDOW * Math.max(0.4, params.stumbleWindowMult ?? 1);
  return { died: false, shieldConsumed: false, newStumbleTimer: win };
}

export interface SpawnedObstacleSpec {
  kind: ObstacleKind;
  lane: LaneIndex;
  localZ: number;
  spanLanes: LaneIndex[];
  phaseOffset: number;
}

export interface SpawnedCoinSpec {
  lane: LaneIndex;
  localZ: number;
  height: number;
}

export interface SpawnedDiamondSpec {
  lane: LaneIndex;
  localZ: number;
  height: number;
}

export interface SegmentPattern {
  tileKind: TileKind;
  obstacles: SpawnedObstacleSpec[];
  coins: SpawnedCoinSpec[];
  powerUp?: { type: PowerUpType; lane: LaneIndex; localZ: number; height: number };
  diamond?: SpawnedDiamondSpec;
  skyRide?: SkyRideKind;
}

export function generateSegmentPattern(params: {
  segmentIndex: number;
  distanceMeters?: number;
  rng?: () => number;
  sinceLastTurn: number;
  sinceLastPowerUp: number;
  sinceLastObstacle?: number;
  sinceLastDiamond?: number;
  sinceLastSkyRide?: number;
  skyRideCount?: number;
  diamondChanceMult?: number;
}): SegmentPattern {
  const rand = params.rng ?? Math.random;
  const idx = params.segmentIndex;
  const distMeters = params.distanceMeters ?? idx * GAME_CONSTANTS.SEGMENT_LENGTH;
  const wave = computeDifficultyWave(distMeters);
  const sinceObs = params.sinceLastObstacle ?? 99;
  const sinceDiamond = params.sinceLastDiamond ?? 0;
  const sinceSky = params.sinceLastSkyRide ?? -1;
  const skyCount = params.skyRideCount ?? 0;
  const diamondChance = Math.min(0.45, 0.12 * (params.diamondChanceMult ?? 1));

  if (idx < GAME_CONSTANTS.SAFE_START_SEGMENTS) {
    const coins: SpawnedCoinSpec[] = [];
    if (idx >= 1) {
      for (let i = 0; i < 4; i++) {
        coins.push({ lane: 0, localZ: 3.5 + i * 2.5, height: 0.78 });
      }
    }
    return { tileKind: 'straight', obstacles: [], coins };
  }

  // Hot-Air Balloon & Sky Glider Launch Docks: rare milestones so players run on the track
  // 1st Balloon at 2,000m, 1st Glider at 5,000m, then alternating once every ~3,000m
  const skyReady =
    sinceSky >= 0 &&
    params.sinceLastTurn >= 2 &&
    ((skyCount === 0 && distMeters >= SKY_RIDE_CONSTANTS.FIRST_BALLOON_DISTANCE_M) ||
      (skyCount === 1 &&
        distMeters >= SKY_RIDE_CONSTANTS.FIRST_GLIDER_DISTANCE_M &&
        sinceSky >= SKY_RIDE_CONSTANTS.MIN_GAP_SEGMENTS) ||
      (skyCount >= 2 && sinceSky >= SKY_RIDE_CONSTANTS.REPEAT_SEGMENTS));

  if (skyReady && sinceObs >= 1) {
    const kind: SkyRideKind = skyCount % 2 === 0 ? 'balloon' : 'glider';
    const tileKind: TileKind = kind === 'balloon' ? 'balloon_launch' : 'glider_launch';
    const coins: SpawnedCoinSpec[] = [
      { lane: 0, localZ: 3.2, height: 0.85 },
      { lane: 0, localZ: 5.5, height: 1.05 },
    ];
    return { tileKind, obstacles: [], coins, skyRide: kind };
  }

  // Always enforce clean breather gaps between obstacles so hazards never feel continuous
  if (sinceObs < wave.minObstacleCooldown) {
    const coins: SpawnedCoinSpec[] = [];
    const lane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];
    for (let i = 0; i < 5; i++) {
      coins.push({ lane, localZ: 3.0 + i * 2.5, height: 0.78 });
    }
    let powerUp: SegmentPattern['powerUp'];
    const minCooldown = wave.phase === 'relief' ? 4 : 6;
    if (params.sinceLastPowerUp >= minCooldown && rand() < 0.25 + wave.powerUpBonus) {
      const pool: PowerUpType[] = ['magnet', 'shield', 'boost', 'multiplier'];
      powerUp = {
        type: pool[Math.floor(rand() * pool.length)],
        lane,
        localZ: 9.0,
        height: 1.2,
      };
    }
    let diamond: SpawnedDiamondSpec | undefined;
    if (!powerUp && idx >= 7 && sinceDiamond >= 12 && rand() < diamondChance) {
      const dLane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];
      diamond = { lane: dLane, localZ: 10.5, height: 1.35 };
    }
    return { tileKind: 'straight', obstacles: [], coins, powerUp, diamond };
  }

  if (wave.phase === 'opening' && idx <= 8) {
    const coins: SpawnedCoinSpec[] = [];
    const safeLane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];
    const kind: ObstacleKind = idx === 5 ? 'low_wall' : rand() < 0.55 ? 'fallen_tree' : 'low_wall';
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      coins.push({ lane: safeLane, localZ: 4.5 + t * 7.0, height: 1.0 + Math.sin(t * Math.PI) * 2.1 });
    }
    return {
      tileKind: 'straight',
      obstacles: [{ kind, lane: 0, localZ: 8.0, spanLanes: [-1, 0, 1], phaseOffset: 0 }],
      coins,
    };
  }

  const turnChance = wave.phase === 'relief' ? 0.2 : 0.24 + wave.intensity * 0.1;
  if (params.sinceLastTurn >= 5 && rand() < turnChance) {
    const tRoll = rand();
    const forkThreshold = wave.intensity > 0.4 ? 0.62 : 0.76;
    const tileKind: TileKind = tRoll < 0.32 ? 'turn_left' : tRoll < forkThreshold ? 'turn_right' : 'turn_fork';
    const coins: SpawnedCoinSpec[] = [
      { lane: 0, localZ: 3.0, height: 0.78 },
      { lane: 0, localZ: 5.4, height: 0.78 },
    ];
    return { tileKind, obstacles: [], coins };
  }

  if (idx >= 8 && wave.intensity >= 0.32 && rand() < (wave.phase === 'relief' ? 0.1 : 0.14)) {
    const coins: SpawnedCoinSpec[] = [];
    for (let i = 0; i < 5; i++) {
      coins.push({ lane: 0, localZ: 2.5 + i * 2.6, height: 0.78 });
    }
    return { tileKind: 'narrow', obstacles: [], coins };
  }

  // Probabilistic clean breather stretch even after cooldown completes
  if (rand() > wave.obstacleSpawnChance) {
    const coins: SpawnedCoinSpec[] = [];
    const lane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];
    for (let i = 0; i < 5; i++) {
      coins.push({ lane, localZ: 2.8 + i * 2.6, height: 0.78 });
    }
    let diamond: SpawnedDiamondSpec | undefined;
    if (idx >= 7 && sinceDiamond >= 12 && rand() < diamondChance) {
      const dLane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];
      diamond = { lane: dLane, localZ: 9.0, height: 1.35 };
    }
    return { tileKind: 'straight', obstacles: [], coins, diamond };
  }

  if (wave.allowGap && rand() < 0.11 + wave.intensity * 0.08) {
    const coins: SpawnedCoinSpec[] = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const arc = Math.sin(t * Math.PI) * 2.25;
      coins.push({ lane: 0, localZ: 4.4 + t * 7.2, height: 0.95 + arc });
    }
    return {
      tileKind: 'gap',
      obstacles: [{ kind: 'gap', lane: 0, localZ: 8.0, spanLanes: [-1, 0, 1], phaseOffset: 0 }],
      coins,
    };
  }

  const obstacles: SpawnedObstacleSpec[] = [];
  const coins: SpawnedCoinSpec[] = [];
  const roll = rand();
  const safeLane: LaneIndex = ([-1, 0, 1] as LaneIndex[])[Math.floor(rand() * 3)];

  if (roll < 0.36) {
    const blockTwo = wave.allowDoubleLane && rand() < 0.18 + wave.intensity * 0.22;
    const blocked = ([-1, 0, 1] as LaneIndex[]).filter((l) => l !== safeLane);
    const toBlock = blockTwo ? blocked : [blocked[Math.floor(rand() * blocked.length)]];
    for (const lane of toBlock) {
      const kind: ObstacleKind = rand() < 0.48 ? 'boulder' : 'pillar';
      obstacles.push({ kind, lane, localZ: 8.0, spanLanes: [lane], phaseOffset: 0 });
    }
    for (let i = 0; i < 4; i++) {
      coins.push({ lane: safeLane, localZ: 3.5 + i * 2.8, height: 0.78 });
    }
  } else if (wave.allowSlide && roll < 0.64) {
    const kind: ObstacleKind = rand() < 0.48 ? 'hanging_branch' : 'fire_beam';
    obstacles.push({ kind, lane: 0, localZ: 8.0, spanLanes: [-1, 0, 1], phaseOffset: 0 });
    for (let i = 0; i < 3; i++) {
      coins.push({ lane: safeLane, localZ: 5.5 + i * 2.5, height: 0.52 });
    }
  } else if (wave.allowPendulum && roll < 0.78) {
    obstacles.push({
      kind: 'pendulum',
      lane: 0,
      localZ: 8.0,
      spanLanes: [-1, 0, 1],
      phaseOffset: rand() * Math.PI * 2,
    });
    for (let i = 0; i < 4; i++) {
      coins.push({ lane: safeLane, localZ: 3.2 + i * 2.8, height: 0.78 });
    }
  } else {
    const jumpPool: ObstacleKind[] =
      wave.phase === 'opening' || wave.phase === 'relief'
        ? ['low_wall', 'fallen_tree']
        : ['fallen_tree', 'broken_wall', 'low_wall'];
    const kind = jumpPool[Math.floor(rand() * jumpPool.length)];
    obstacles.push({ kind, lane: 0, localZ: 8.0, spanLanes: [-1, 0, 1], phaseOffset: 0 });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      coins.push({ lane: safeLane, localZ: 4.5 + t * 7.0, height: 1.0 + Math.sin(t * Math.PI) * 2.1 });
    }
  }

  let powerUp: SegmentPattern['powerUp'];
  const minCooldown = wave.phase === 'relief' ? 4 : 6;
  if (params.sinceLastPowerUp >= minCooldown && rand() < 0.34 + wave.powerUpBonus) {
    const pool: PowerUpType[] = ['magnet', 'shield', 'boost', 'multiplier'];
    powerUp = {
      type: pool[Math.floor(rand() * pool.length)],
      lane: safeLane,
      localZ: 13.0,
      height: 1.2,
    };
  }

  let diamond: SpawnedDiamondSpec | undefined;
  if (!powerUp && idx >= 7 && sinceDiamond >= 12 && rand() < diamondChance * 0.85) {
    diamond = {
      lane: safeLane,
      localZ: 12.5,
      height: 1.45,
    };
  }

  return { tileKind: 'straight', obstacles, coins, powerUp, diamond };
}

export function isSegmentPatternSolvable(pattern: SegmentPattern): boolean {
  if (
    pattern.tileKind === 'turn_left' ||
    pattern.tileKind === 'turn_right' ||
    pattern.tileKind === 'turn_fork' ||
    pattern.tileKind === 'narrow'
  ) {
    return true;
  }
  const laneBlocked = new Set<LaneIndex>();
  for (const obs of pattern.obstacles) {
    if (obs.kind === 'pillar' || obs.kind === 'boulder') {
      for (const l of obs.spanLanes) laneBlocked.add(l);
    }
  }
  if (laneBlocked.size >= 3) return false;
  return true;
}

export function formatInteger(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
