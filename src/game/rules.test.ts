import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATMOSPHERE_ORDER,
  CHARACTER_DEFS,
  CHARACTER_ORDER,
  DEFAULT_SAVE_DATA,
  GAME_CONSTANTS,
  JUNGLE_ATMOSPHERES,
  MISSION_CATALOG,
  SKY_RIDE_CONSTANTS,
  WORLD_CYCLE_DISTANCE_M,
  applyRunToMissions,
  claimMissionReward,
  computeDifficultyWave,
  computeRunSpeed,
  computeScoreIncrement,
  computeSkyRideAltitude,
  generateSegmentPattern,
  getAtmosphereForDistance,
  getSkyRidePhase,
  getUnlockableCharacter,
  getUpgradeInfo,
  isSegmentPatternSolvable,
  loadSaveData,
  purchaseUpgrade,
  resolveStumbleHit,
  SAVE_STORAGE_KEY,
  unlockCharacter,
  unlockWorld,
} from './rules';

test('opening segments stay clear so player survives initial seconds without input', () => {
  for (let i = 0; i < GAME_CONSTANTS.SAFE_START_SEGMENTS; i++) {
    const seg = generateSegmentPattern({
      segmentIndex: i,
      rng: () => 0.1,
      sinceLastTurn: 10,
      sinceLastPowerUp: 10,
      sinceLastObstacle: 10,
    });
    assert.equal(seg.tileKind, 'straight');
    assert.equal(seg.obstacles.length, 0);
  }
});

test('flow-state difficulty algorithm starts with low barriers, builds to peak, drops to relief, and spaces obstacles cleanly', () => {
  const open = computeDifficultyWave(60);
  assert.equal(open.phase, 'opening');
  assert.equal(open.allowDoubleLane, false);
  assert.equal(open.allowPendulum, false);

  const firstBarrier = generateSegmentPattern({
    segmentIndex: 5,
    distanceMeters: 80,
    rng: () => 0.5,
    sinceLastTurn: 5,
    sinceLastPowerUp: 5,
    sinceLastObstacle: 5,
  });
  assert.equal(firstBarrier.obstacles.length, 1);
  assert.ok(['low_wall', 'fallen_tree'].includes(firstBarrier.obstacles[0].kind));

  // Immediately following segment enforces clean breather gap
  const breather = generateSegmentPattern({
    segmentIndex: 6,
    distanceMeters: 96,
    rng: () => 0.1,
    sinceLastTurn: 6,
    sinceLastPowerUp: 6,
    sinceLastObstacle: 0,
  });
  assert.equal(breather.obstacles.length, 0);

  const build = computeDifficultyWave(185);
  const peak = computeDifficultyWave(250);
  const relief = computeDifficultyWave(295);
  assert.equal(build.phase, 'build');
  assert.equal(peak.phase, 'peak');
  assert.equal(relief.phase, 'relief');
  assert.ok(peak.intensity > build.intensity);
  assert.ok(relief.intensity < peak.intensity);
  assert.equal(relief.allowDoubleLane, false);
  assert.equal(relief.allowPendulum, false);
});

test('procedurally generated segments remain solvable and avoid continuous obstacle walls across 250 seeds', () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let sinceTurn = 0;
  let sincePower = 0;
  let sinceObstacle = 99;
  let obstacleSegments = 0;
  for (let i = 0; i < 250; i++) {
    const seg = generateSegmentPattern({
      segmentIndex: i,
      rng,
      sinceLastTurn: sinceTurn,
      sinceLastPowerUp: sincePower,
      sinceLastObstacle: sinceObstacle,
    });
    assert.equal(isSegmentPatternSolvable(seg), true, `segment ${i} was unsolvable`);
    if (seg.obstacles.length > 0) {
      assert.ok(sinceObstacle >= 1, `back-to-back obstacle spawned at segment ${i}`);
      obstacleSegments += 1;
      sinceObstacle = 0;
    } else {
      sinceObstacle += 1;
    }
    sinceTurn =
      seg.tileKind === 'turn_left' || seg.tileKind === 'turn_right' || seg.tileKind === 'turn_fork'
        ? 0
        : sinceTurn + 1;
    sincePower = seg.powerUp ? 0 : sincePower + 1;
  }
  // Reduced spawning: strictly less than half of segments contain obstacles
  assert.ok(obstacleSegments < 115, `expected reduced obstacle ratio, got ${obstacleSegments}/250`);
});

test('stumble mechanic gives 5s warning window and kills on second hit', () => {
  const first = resolveStumbleHit({ stumbleTimer: 0, shieldActive: false, boostActive: false, fatal: false });
  assert.equal(first.died, false);
  assert.equal(first.newStumbleTimer, GAME_CONSTANTS.STUMBLE_WINDOW);

  const second = resolveStumbleHit({ stumbleTimer: 3.2, shieldActive: false, boostActive: false, fatal: false });
  assert.equal(second.died, true);
});

test('shield absorbs fatal hit and boost grants full invincibility', () => {
  const shielded = resolveStumbleHit({ stumbleTimer: 2, shieldActive: true, boostActive: false, fatal: true });
  assert.equal(shielded.died, false);
  assert.equal(shielded.shieldConsumed, true);
  assert.equal(shielded.newStumbleTimer, 0);

  const boosted = resolveStumbleHit({ stumbleTimer: 0, shieldActive: false, boostActive: true, fatal: true });
  assert.equal(boosted.died, false);
  assert.equal(boosted.shieldConsumed, false);
});

test('run speed ramps cleanly and caps at MAX_SPEED', () => {
  assert.equal(computeRunSpeed(0, false), GAME_CONSTANTS.START_SPEED);
  assert.equal(computeRunSpeed(500, false), GAME_CONSTANTS.MAX_SPEED);
  assert.equal(computeRunSpeed(500, true), GAME_CONSTANTS.MAX_SPEED + GAME_CONSTANTS.BOOST_SPEED_BONUS);
});

test('score increment applies multiplier accurately', () => {
  const base = computeScoreIncrement(10, 5, 1);
  const doubled = computeScoreIncrement(10, 5, 2);
  assert.equal(doubled, base * 2);
});

test('upgrade purchase deducts coins, bumps duration, and blocks insufficient funds', () => {
  const info = getUpgradeInfo('magnet', 1);
  const rich = { ...DEFAULT_SAVE_DATA, coins: 300, upgrades: { ...DEFAULT_SAVE_DATA.upgrades } };
  const okRes = purchaseUpgrade(rich, 'magnet');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.save.coins, 300 - info.cost);
  assert.equal(okRes.save.upgrades.magnet, 2);
  assert.ok(getUpgradeInfo('magnet', 2).currentDuration > info.currentDuration);

  const poor = { ...DEFAULT_SAVE_DATA, coins: 10, upgrades: { ...DEFAULT_SAVE_DATA.upgrades } };
  const failRes = purchaseUpgrade(poor, 'magnet');
  assert.equal(failRes.ok, false);
  assert.equal(failRes.save.coins, 10);
});

test('loadSaveData safely handles invalid JSON, clamps corrupted values, and migrates legacy day/night prefs', () => {
  const fakeBad = { getItem: () => '{not valid json' };
  const recovered = loadSaveData(fakeBad);
  assert.equal(recovered.coins, DEFAULT_SAVE_DATA.coins);

  const fakeClamped = {
    getItem: (k: string) =>
      k === SAVE_STORAGE_KEY
        ? JSON.stringify({
            coins: -50,
            bestScore: 4200,
            upgrades: { magnet: 99, shield: 0 },
            quality: 'medium',
            atmospherePreference: 'night',
          })
        : null,
  };
  const loaded = loadSaveData(fakeClamped);
  assert.equal(loaded.coins, 0);
  assert.equal(loaded.bestScore, 4200);
  assert.equal(loaded.upgrades.magnet, 5);
  assert.equal(loaded.upgrades.shield, 1);
  assert.equal(loaded.quality, 'medium');
  assert.equal(loaded.atmospherePreference, 'moonlit');
});

test('getAtmosphereForDistance cycles across all 5 classic worlds and respects fixed map selection', () => {
  assert.equal(ATMOSPHERE_ORDER.length, 5);
  for (let i = 0; i < ATMOSPHERE_ORDER.length; i++) {
    assert.equal(
      getAtmosphereForDistance(i * WORLD_CYCLE_DISTANCE_M + 10, 'cycle'),
      ATMOSPHERE_ORDER[i],
    );
  }
  assert.equal(getAtmosphereForDistance(5 * WORLD_CYCLE_DISTANCE_M + 10, 'cycle'), ATMOSPHERE_ORDER[0]);
  assert.equal(getAtmosphereForDistance(400, 'crimson'), 'crimson');
  assert.equal(getAtmosphereForDistance(400, 'sapphire'), 'sapphire');
  assert.equal(getAtmosphereForDistance(400, 'kingdom'), 'kingdom');
});

test('character unlocking + mission tracking & reward claiming work end to end', () => {
  assert.deepEqual(CHARACTER_ORDER, ['aria', 'kaelen', 'sora', 'kieran', 'talia']);
  assert.equal(CHARACTER_DEFS.aria.unlockCost, 0);
  assert.equal(CHARACTER_DEFS.kaelen.unlockCost, 10000);
  assert.equal(CHARACTER_DEFS.sora.unlockCost, 13000);
  assert.equal(CHARACTER_DEFS.kieran.unlockCost, 17000);
  assert.equal(CHARACTER_DEFS.talia.unlockCost, 22000);

  const base = { ...DEFAULT_SAVE_DATA, coins: 11000 };
  const charRes = unlockCharacter(base, 'kaelen');
  assert.equal(charRes.ok, true);
  assert.equal(charRes.save.selectedCharacter, 'kaelen');
  assert.equal(charRes.save.coins, 1000);

  const updated = applyRunToMissions(charRes.save, {
    distance: 420,
    coins: 60,
    jumps: 12,
    slides: 9,
    powerups: 4,
  });
  const firstMission = MISSION_CATALOG[0];
  assert.equal(updated.missions[firstMission.id].progress, firstMission.target);

  const claimed = claimMissionReward(updated, firstMission.id);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.save.coins, 1000 + firstMission.reward);
  assert.equal(claimed.save.missions[firstMission.id].claimed, true);

  const doubleClaim = claimMissionReward(claimed.save, firstMission.id);
  assert.equal(doubleClaim.ok, false);
});

test('rare diamonds spawn infrequently with cooldown and increase with Sora Diamond Sense skill', () => {
  const makeRng = () => {
    let s = 4242;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };

  const countDiamonds = (mult: number) => {
    const rng = makeRng();
    let sinceTurn = 0;
    let sincePower = 0;
    let sinceObs = 99;
    let sinceDiamond = 0;
    let diamonds = 0;
    for (let i = 0; i < 200; i++) {
      const seg = generateSegmentPattern({
        segmentIndex: i,
        rng,
        sinceLastTurn: sinceTurn,
        sinceLastPowerUp: sincePower,
        sinceLastObstacle: sinceObs,
        sinceLastDiamond: sinceDiamond,
        diamondChanceMult: mult,
      });
      if (seg.diamond) {
        assert.ok(i >= 7, 'diamonds must not spawn in safe opening');
        assert.ok(sinceDiamond >= 12, 'diamond cooldown must be respected');
        diamonds++;
        sinceDiamond = 0;
      } else {
        sinceDiamond++;
      }
      sinceObs = seg.obstacles.length > 0 ? 0 : sinceObs + 1;
      sinceTurn = seg.tileKind.startsWith('turn_') ? 0 : sinceTurn + 1;
      sincePower = seg.powerUp ? 0 : sincePower + 1;
    }
    return diamonds;
  };

  const normalDiamonds = countDiamonds(1.0);
  const soraDiamonds = countDiamonds(CHARACTER_DEFS.sora.diamondChanceMult);
  assert.ok(normalDiamonds >= 1 && normalDiamonds <= 15, `expected rare diamond count, got ${normalDiamonds}`);
  assert.ok(soraDiamonds >= normalDiamonds, 'Sora Diamond Sense should yield at least as many diamonds');
});

test('unlockWorld enforces 50/70/100/300 diamond tiers and constrains cycle mode to unlocked maps', () => {
  assert.equal(JUNGLE_ATMOSPHERES.jungle.unlockCostDiamonds, 0);
  assert.equal(JUNGLE_ATMOSPHERES.crimson.unlockCostDiamonds, 50);
  assert.equal(JUNGLE_ATMOSPHERES.sapphire.unlockCostDiamonds, 70);
  assert.equal(JUNGLE_ATMOSPHERES.moonlit.unlockCostDiamonds, 100);
  assert.equal(JUNGLE_ATMOSPHERES.kingdom.unlockCostDiamonds, 300);

  const start = { ...DEFAULT_SAVE_DATA, diamonds: 55, unlockedWorlds: ['jungle' as const] };
  assert.equal(getAtmosphereForDistance(500, 'cycle', start.unlockedWorlds), 'jungle');

  const failSapphire = unlockWorld(start, 'sapphire');
  assert.equal(failSapphire.ok, false);
  assert.equal(failSapphire.save.diamonds, 55);

  const okCrimson = unlockWorld(start, 'crimson');
  assert.equal(okCrimson.ok, true);
  assert.equal(okCrimson.save.diamonds, 5);
  assert.deepEqual(okCrimson.save.unlockedWorlds, ['jungle', 'crimson']);
  assert.equal(okCrimson.save.atmospherePreference, 'crimson');
  assert.equal(getAtmosphereForDistance(WORLD_CYCLE_DISTANCE_M + 10, 'cycle', okCrimson.save.unlockedWorlds), 'crimson');
});

test('every character has unique skill specs and unlock reminder identifies affordable locked heroes', () => {
  for (const id of CHARACTER_ORDER) {
    const def = CHARACTER_DEFS[id];
    assert.ok(def.skillName.length > 0);
    assert.ok(def.skillDescription.length > 10);
    assert.ok(def.specs.speedLabel.length > 0);
  }
  const cantAfford = { ...DEFAULT_SAVE_DATA, coins: 4500, unlockedCharacters: ['aria' as const] };
  assert.equal(getUnlockableCharacter(cantAfford), null);

  const canAffordKaelen = { ...DEFAULT_SAVE_DATA, coins: 10500, unlockedCharacters: ['aria' as const] };
  assert.equal(getUnlockableCharacter(canAffordKaelen)?.id, 'kaelen');
});

test('balloon and sky glider launch tiles schedule only at rare 2,000m / 5,000m milestones and lift smoothly', () => {
  assert.equal(computeSkyRideAltitude(0), 0);
  assert.equal(computeSkyRideAltitude(1), 0);
  assert.equal(getSkyRidePhase(0.05), 'ascending');
  assert.equal(getSkyRidePhase(0.5), 'cruising');
  assert.equal(getSkyRidePhase(0.95), 'descending');
  assert.ok(computeSkyRideAltitude(0.5) >= SKY_RIDE_CONSTANTS.CRUISE_ALTITUDE - 0.6);

  // Early run segments below 2,000m stay on the surface
  const earlySeg = generateSegmentPattern({
    segmentIndex: 6,
    distanceMeters: 96,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: 6,
    skyRideCount: 0,
  });
  assert.notEqual(earlySeg.tileKind, 'balloon_launch');
  assert.notEqual(earlySeg.tileKind, 'glider_launch');

  const midEarlySeg = generateSegmentPattern({
    segmentIndex: 80,
    distanceMeters: 1500,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: 80,
    skyRideCount: 0,
  });
  assert.notEqual(midEarlySeg.tileKind, 'balloon_launch');

  // 1st Balloon spawns at 2,000m
  const firstBalloon = generateSegmentPattern({
    segmentIndex: 125,
    distanceMeters: SKY_RIDE_CONSTANTS.FIRST_BALLOON_DISTANCE_M,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: 125,
    skyRideCount: 0,
  });
  assert.equal(firstBalloon.tileKind, 'balloon_launch');
  assert.equal(firstBalloon.skyRide, 'balloon');
  assert.equal(firstBalloon.obstacles.length, 0);
  assert.equal(isSegmentPatternSolvable(firstBalloon), true);

  // Between 2,000m and 5,000m stays on ground surface
  const beforeGlider = generateSegmentPattern({
    segmentIndex: 220,
    distanceMeters: 3800,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: 95,
    skyRideCount: 1,
  });
  assert.notEqual(beforeGlider.tileKind, 'glider_launch');

  // 1st Sky Glider spawns at 5,000m
  const firstGlider = generateSegmentPattern({
    segmentIndex: 313,
    distanceMeters: SKY_RIDE_CONSTANTS.FIRST_GLIDER_DISTANCE_M,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: 180,
    skyRideCount: 1,
  });
  assert.equal(firstGlider.tileKind, 'glider_launch');
  assert.equal(firstGlider.skyRide, 'glider');
  assert.equal(firstGlider.obstacles.length, 0);

  // Subsequent rides respect ~3,000m repeat cooldown
  const tooSoonRepeat = generateSegmentPattern({
    segmentIndex: 380,
    distanceMeters: 6200,
    sinceLastTurn: 4,
    sinceLastPowerUp: 4,
    sinceLastObstacle: 2,
    sinceLastSkyRide: SKY_RIDE_CONSTANTS.REPEAT_SEGMENTS - 10,
    skyRideCount: 2,
  });
  assert.notEqual(tooSoonRepeat.tileKind, 'balloon_launch');
  assert.notEqual(tooSoonRepeat.tileKind, 'glider_launch');
});
