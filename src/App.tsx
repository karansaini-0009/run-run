import { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, HeartHandshake, Home, Play, RotateCcw, ShoppingBag, SunMoon, User } from 'lucide-react';
import { ArmoryModal } from './components/ArmoryModal';
import { CharactersModal } from './components/CharactersModal';
import { DiamondIcon } from './components/DiamondIcon';
import { GameHud } from './components/GameHud';
import { MissionsModal } from './components/MissionsModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldsModal } from './components/WorldsModal';
import { TempleRunnerEngine, type HudSnapshot } from './game/engine';
import {
  applyRunToMissions,
  CHARACTER_DEFS,
  claimMissionReward,
  formatInteger,
  GAME_CONSTANTS,
  getAtmosphereForDistance,
  getNextLockedCharacter,
  getUnlockableCharacter,
  JUNGLE_ATMOSPHERES,
  loadSaveData,
  persistSaveData,
  purchaseUpgrade,
  unlockCharacter,
  unlockWorld,
  type AccentId,
  type AtmosphereId,
  type AtmospherePreference,
  type CharacterId,
  type DeathReason,
  type PowerUpType,
  type QualityPreset,
  type SaveData,
} from './game/rules';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  distance: 0,
  runCoins: 0,
  runDiamonds: 0,
  speed: GAME_CONSTANTS.START_SPEED,
  multiplier: 1,
  stumbleRemaining: 0,
  invincibleTimer: 0,
  reviveUsedThisRun: false,
  activePowerUps: { magnet: 0, shield: 0, boost: 0, multiplier: 0 },
  powerUpMax: { magnet: 7, shield: 10, boost: 4, multiplier: 8 },
  turnPrompt: null,
  queuedTurnDir: null,
  deathReason: null,
  quality: 'ultra',
  muted: false,
  bannerText: null,
  atmosphere: 'jungle',
  atmosphereName: JUNGLE_ATMOSPHERES.jungle.name,
  weather: 'sunbeams',
  coinMeter: 0,
  characterSkillName: CHARACTER_DEFS.aria.skillName,
  skyRideActive: false,
  skyRideKind: null,
  skyRideProgress: 0,
  assetReady: false,
  loadProgress: 0,
};

const DEATH_LABEL: Record<DeathReason, string> = {
  guardian: 'Caught by the Shadow Panther',
  chasm: 'Fell into the rushing temple waters',
  pillar: 'Struck an obstacle barrier',
  fire: 'Struck an overhead gate beam',
  pendulum: 'Struck by the swinging blade',
};

type ActiveModal = 'none' | 'atmosphere' | 'characters' | 'armory' | 'missions' | 'settings';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TempleRunnerEngine | null>(null);
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const initAtm = getAtmosphereForDistance(0, save.atmospherePreference, save.unlockedWorlds);
  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    quality: save.quality,
    muted: save.muted,
    atmosphere: initAtm,
    atmosphereName: JUNGLE_ATMOSPHERES[initAtm].name,
    weather: JUNGLE_ATMOSPHERES[initAtm].weather,
    characterSkillName: CHARACTER_DEFS[save.selectedCharacter].skillName,
  });
  const [lastRun, setLastRun] = useState<{
    score: number;
    distance: number;
    coins: number;
    diamonds: number;
    reason: DeathReason;
    atmosphereName: string;
  } | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSave(next);
    persistSaveData(next);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    document.body.dataset.state = 'title';

    const curSave = saveRef.current;
    const engine = new TempleRunnerEngine(
      mount,
      {
        onHudUpdate: (snap) => setHud(snap),
        onRunEnd: (result) => {
          setLastRun({
            score: result.score,
            distance: result.distance,
            coins: result.coins,
            diamonds: result.diamonds,
            reason: result.reason,
            atmosphereName: result.atmosphereName,
          });
          const cur = saveRef.current;
          const withMissions = applyRunToMissions(cur, {
            distance: result.distance,
            coins: result.coins,
            jumps: result.jumps,
            slides: result.slides,
            powerups: result.powerups,
          });
          commitSave({
            ...withMissions,
            coins: withMissions.coins + result.coins,
            diamonds: withMissions.diamonds + result.diamonds,
            bestScore: Math.max(withMissions.bestScore, result.score),
            bestDistance: Math.max(withMissions.bestDistance, result.distance),
          });
        },
        getUpgrades: () => saveRef.current.upgrades,
      },
      {
        quality: curSave.quality,
        muted: curSave.muted,
        musicEnabled: curSave.musicEnabled,
        sfxEnabled: curSave.sfxEnabled,
        weatherEnabled: curSave.weatherEnabled,
        atmospherePreference: curSave.atmospherePreference,
        unlockedWorlds: curSave.unlockedWorlds,
        character: curSave.selectedCharacter,
        accent: curSave.selectedAccent,
      },
    );
    engineRef.current = engine;

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        engine.startGame(false);
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave]);

  useEffect(() => {
    if (activeModal === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  const handleStart = () => {
    setActiveModal('none');
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.startGame();
  };

  const handleRevive = () => {
    const cur = saveRef.current;
    if (hud.reviveUsedThisRun || cur.coins < GAME_CONSTANTS.REVIVE_COST) return;
    commitSave({ ...cur, coins: cur.coins - GAME_CONSTANTS.REVIVE_COST });
    engineRef.current?.reviveRun();
  };

  const handleSelectAtmosphere = (pref: AtmospherePreference) => {
    engineRef.current?.playUiSound('click');
    commitSave({ ...saveRef.current, atmospherePreference: pref });
    engineRef.current?.setAtmospherePreference(pref);
  };

  const handlePlayAtmosphere = (pref: AtmospherePreference) => {
    commitSave({ ...saveRef.current, atmospherePreference: pref });
    engineRef.current?.setAtmospherePreference(pref);
    setActiveModal('none');
    engineRef.current?.startGame();
  };

  const handleUnlockWorld = (worldId: AtmosphereId) => {
    const res = unlockWorld(saveRef.current, worldId);
    if (res.ok) {
      engineRef.current?.playUiSound('unlock');
      commitSave(res.save);
      engineRef.current?.setUnlockedWorlds(res.save.unlockedWorlds);
      engineRef.current?.setAtmospherePreference(res.save.atmospherePreference);
    }
  };

  const handleSelectCharacter = (charId: CharacterId) => {
    engineRef.current?.playUiSound('click');
    const next = { ...saveRef.current, selectedCharacter: charId };
    commitSave(next);
    engineRef.current?.setCharacterAppearance(charId, next.selectedAccent);
  };

  const handleUnlockCharacter = (charId: CharacterId) => {
    const res = unlockCharacter(saveRef.current, charId);
    if (res.ok) {
      engineRef.current?.playUiSound('unlock');
      commitSave(res.save);
      engineRef.current?.setCharacterAppearance(charId, res.save.selectedAccent);
    }
  };

  const handleSelectAccent = (accentId: AccentId) => {
    engineRef.current?.playUiSound('click');
    const next = { ...saveRef.current, selectedAccent: accentId };
    commitSave(next);
    engineRef.current?.setCharacterAppearance(next.selectedCharacter, accentId);
  };

  const handlePurchaseUpgrade = (id: PowerUpType) => {
    const res = purchaseUpgrade(saveRef.current, id);
    if (res.ok) {
      engineRef.current?.playUiSound('unlock');
      commitSave(res.save);
    }
  };

  const handleClaimMission = (missionId: string) => {
    const res = claimMissionReward(saveRef.current, missionId);
    if (res.ok) {
      engineRef.current?.playUiSound('claim');
      commitSave(res.save);
    }
  };

  const handleSetQuality = (q: QualityPreset) => {
    engineRef.current?.playUiSound('click');
    engineRef.current?.setQuality(q);
    commitSave({ ...saveRef.current, quality: q });
  };

  const handleCycleQuality = () => {
    const order: QualityPreset[] = ['low', 'medium', 'ultra'];
    const next = order[(order.indexOf(hud.quality) + 1) % order.length];
    handleSetQuality(next);
  };

  const handleToggleMute = () => {
    const next = !saveRef.current.muted;
    engineRef.current?.setMuted(next);
    commitSave({ ...saveRef.current, muted: next });
  };

  const handleToggleMusic = () => {
    const next = !saveRef.current.musicEnabled;
    engineRef.current?.setMusicEnabled(next);
    commitSave({ ...saveRef.current, musicEnabled: next });
  };

  const handleToggleSfx = () => {
    const next = !saveRef.current.sfxEnabled;
    engineRef.current?.setSfxEnabled(next);
    commitSave({ ...saveRef.current, sfxEnabled: next });
  };

  const handleToggleWeather = () => {
    const next = !saveRef.current.weatherEnabled;
    engineRef.current?.setWeatherEnabled(next);
    commitSave({ ...saveRef.current, weatherEnabled: next });
  };

  const canRevive = !hud.reviveUsedThisRun && save.coins >= GAME_CONSTANTS.REVIVE_COST;
  const unlockableHero = getUnlockableCharacter(save);
  const nextLockedHero = getNextLockedCharacter(save);

  return (
    <div className="fixed inset-0 h-full w-full overflow-hidden overscroll-none touch-none bg-[#141716]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 h-full w-full touch-none"
      />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleOverlay
          totalCoins={save.coins}
          totalDiamonds={save.diamonds}
          bestScore={save.bestScore}
          bestDistance={save.bestDistance}
          atmospherePreference={save.atmospherePreference}
          selectedCharacter={save.selectedCharacter}
          unlockedCharacters={save.unlockedCharacters}
          missions={save.missions}
          assetReady={hud.assetReady}
          loadProgress={hud.loadProgress}
          onStart={handleStart}
          onOpenAtmosphere={() => setActiveModal('atmosphere')}
          onOpenCharacters={() => setActiveModal('characters')}
          onOpenArmory={() => setActiveModal('armory')}
          onOpenMissions={() => setActiveModal('missions')}
          onOpenSettings={() => setActiveModal('settings')}
        />
      )}

      {/* Playing HUD */}
      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          onPause={() => engineRef.current?.pauseGame()}
          onRestart={handleStart}
          onToggleMute={handleToggleMute}
          onCycleQuality={handleCycleQuality}
          onTurnAction={(dir) => (dir === 'left' ? engineRef.current?.triggerLeft() : engineRef.current?.triggerRight())}
          onJump={() => engineRef.current?.triggerJump()}
          onSlide={() => engineRef.current?.triggerSlide()}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4"
          style={{ backgroundColor: 'rgba(10, 8, 6, 0.78)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="temple-stone-panel studio-scroll max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-lg p-5 text-center sm:p-6">
            <div className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#ffcf6d]">
              {hud.atmosphereName}
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-wider text-[#fdf0d5]">
              Paused
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-left">
              <div className="temple-stone-sub rounded-md p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Score</div>
                <div className="hud-num mt-0.5 text-xl font-bold text-[#fdf0d5]">{formatInteger(hud.score)}</div>
              </div>
              <div className="temple-stone-sub rounded-md p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Distance</div>
                <div className="hud-num mt-0.5 text-xl font-bold text-[#fdf0d5]">{formatInteger(hud.distance)}m</div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="temple-gold-btn font-display inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold uppercase tracking-wider cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="temple-stone-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold uppercase tracking-wide cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Restart
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal('settings')}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold uppercase cursor-pointer"
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold uppercase cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5" />
                  Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.phase === 'gameover' && lastRun && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4"
          style={{ backgroundColor: 'rgba(10, 8, 6, 0.82)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Run Ended"
        >
          <div className="temple-stone-panel studio-scroll max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-lg p-4 text-center sm:p-6">
            <div className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#ffcf6d]">
              {lastRun.atmosphereName}
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-wider text-[#fdf0d5]">
              Run Over
            </h2>
            <p className="mt-1 text-xs text-[#e09c95]">{DEATH_LABEL[lastRun.reason]}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:grid-cols-4 sm:gap-2.5">
              <div className="temple-stone-sub rounded-md p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Score</div>
                <div className="hud-num mt-0.5 text-base font-bold text-[#fdf0d5]">{formatInteger(lastRun.score)}</div>
                <div className="text-[10px] text-[#9f8f75] hud-num">Best {formatInteger(save.bestScore)}</div>
              </div>
              <div className="temple-stone-sub rounded-md p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Distance</div>
                <div className="hud-num mt-0.5 text-base font-bold text-[#fdf0d5]">{formatInteger(lastRun.distance)}m</div>
                <div className="text-[10px] text-[#9f8f75] hud-num">Best {formatInteger(save.bestDistance)}m</div>
              </div>
              <div className="temple-stone-sub rounded-md p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Coins</div>
                <div className="mt-0.5 inline-flex items-center justify-center gap-1 hud-num text-base font-bold text-[#ffd166]">
                  <Coins className="h-3.5 w-3.5" />
                  {formatInteger(lastRun.coins)}
                </div>
                <div className="text-[10px] text-[#9f8f75] hud-num">Total {formatInteger(save.coins)}</div>
              </div>
              <div className="temple-stone-sub rounded-md p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#c7b79a]">Diamonds</div>
                <div className="mt-0.5 inline-flex items-center justify-center gap-1 hud-num text-base font-bold text-[#7df0ff]">
                  <DiamondIcon className="h-3.5 w-3.5" />
                  {formatInteger(lastRun.diamonds)}
                </div>
                <div className="text-[10px] text-[#9f8f75] hud-num">Total {formatInteger(save.diamonds)}</div>
              </div>
            </div>

            {unlockableHero ? (
              <button
                type="button"
                onClick={() => setActiveModal('characters')}
                className="temple-stone-sub mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#ffd166]/65 px-3 py-2 text-xs font-bold text-[#ffe399] cursor-pointer hover:brightness-110"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
                <span>
                  {unlockableHero.name} ready to unlock ({formatInteger(unlockableHero.unlockCost)} Coins · {unlockableHero.skillName})
                </span>
              </button>
            ) : nextLockedHero ? (
              <button
                type="button"
                onClick={() => setActiveModal('characters')}
                className="temple-stone-sub mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md px-3 py-1.5 text-[11px] font-semibold text-[#d4c2a2] cursor-pointer hover:brightness-110"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-[#c79c4d]" />
                <span>
                  {formatInteger(Math.max(0, nextLockedHero.unlockCost - save.coins))} more coins to unlock {nextLockedHero.name} ({nextLockedHero.skillName})
                </span>
              </button>
            ) : null}

            <div className="mt-4 flex flex-col gap-2.5">
              {!hud.reviveUsedThisRun && (
                <button
                  type="button"
                  disabled={!canRevive}
                  onClick={handleRevive}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                    canRevive ? 'temple-gold-btn' : 'temple-stone-btn'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4" />
                  Revive &amp; Continue ({GAME_CONSTANTS.REVIVE_COST} Coins)
                </button>
              )}

              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className={`${
                  hud.reviveUsedThisRun ? 'temple-gold-btn' : 'temple-stone-btn'
                } font-display inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-bold uppercase tracking-wider cursor-pointer`}
              >
                <RotateCcw className="h-4 w-4" />
                Restart
              </button>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setActiveModal('atmosphere')}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-bold uppercase cursor-pointer"
                >
                  <SunMoon className="h-3.5 w-3.5 text-[#f5be58]" />
                  Worlds
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('characters')}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-bold uppercase cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 text-[#f5be58]" />
                  Heroes
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('armory')}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-bold uppercase cursor-pointer"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-[#f5be58]" />
                  Armory
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-bold uppercase cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5 text-[#f5be58]" />
                  Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Modals */}
      {activeModal === 'atmosphere' && (
        <WorldsModal
          save={save}
          onSelectAtmosphere={handleSelectAtmosphere}
          onPlayAtmosphere={handlePlayAtmosphere}
          onUnlockWorld={handleUnlockWorld}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'characters' && (
        <CharactersModal
          save={save}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onSelectAccent={handleSelectAccent}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'armory' && (
        <ArmoryModal
          save={save}
          onPurchase={handlePurchaseUpgrade}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'missions' && (
        <MissionsModal
          save={save}
          onClaimMission={handleClaimMission}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          save={save}
          onSetQuality={handleSetQuality}
          onToggleMuted={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onToggleWeather={handleToggleWeather}
          onClose={() => setActiveModal('none')}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
