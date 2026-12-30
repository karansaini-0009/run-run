import { Compass, Play, Settings, ShoppingBag, SunMoon, Trophy, User, Zap } from 'lucide-react';
import {
  CHARACTER_DEFS,
  formatInteger,
  getNextLockedCharacter,
  getUnlockableCharacter,
  JUNGLE_ATMOSPHERES,
  MISSION_CATALOG,
  type AtmospherePreference,
  type CharacterId,
  type MissionState,
  type SaveData,
} from '../game/rules';
import { DiamondIcon } from './DiamondIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  totalCoins: number;
  totalDiamonds: number;
  bestScore: number;
  bestDistance: number;
  atmospherePreference: AtmospherePreference;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  missions: Record<string, MissionState>;
  assetReady: boolean;
  loadProgress: number;
  onStart: () => void;
  onOpenAtmosphere: () => void;
  onOpenCharacters: () => void;
  onOpenArmory: () => void;
  onOpenMissions: () => void;
  onOpenSettings: () => void;
}

function GoldCoinIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#f0b63e" stroke="#fff0ad" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="7" fill="none" stroke="#85530d" strokeWidth="1.4" />
      <polygon
        points="12,6.8 13.7,10.3 17.5,10.8 14.7,13.5 15.4,17.2 12,15.4 8.6,17.2 9.3,13.5 6.5,10.8 10.3,10.3"
        fill="#fff4be"
      />
    </svg>
  );
}

export function TitleOverlay({
  totalCoins,
  totalDiamonds,
  bestScore,
  bestDistance,
  atmospherePreference,
  selectedCharacter,
  unlockedCharacters,
  missions,
  assetReady,
  loadProgress,
  onStart,
  onOpenAtmosphere,
  onOpenCharacters,
  onOpenArmory,
  onOpenMissions,
  onOpenSettings,
}: TitleOverlayProps) {
  const claimableCount = MISSION_CATALOG.filter((def) => {
    const st = missions[def.id];
    return st && !st.claimed && st.progress >= def.target;
  }).length;

  const activeAtmosphereName =
    atmospherePreference === 'cycle' ? 'Cycle All Worlds' : JUNGLE_ATMOSPHERES[atmospherePreference].name;
  const charDef = CHARACTER_DEFS[selectedCharacter];

  const miniSave = { coins: totalCoins, unlockedCharacters } as Pick<SaveData, 'coins' | 'unlockedCharacters'> as SaveData;
  const unlockableHero = getUnlockableCharacter(miniSave);
  const nextLockedHero = getNextLockedCharacter(miniSave);
  const coinsNeeded = nextLockedHero ? Math.max(0, nextLockedHero.unlockCost - totalCoins) : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden overscroll-none touch-none safe-hud-pad sm:p-5 md:p-7">
      {/* Upper gradient for crisp contrast without hiding sky/sun/moon */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[36vh]"
        style={{
          background:
            'linear-gradient(180deg, rgba(12, 10, 8, 0.72) 0%, rgba(12, 10, 8, 0.24) 65%, rgba(12, 10, 8, 0) 100%)',
        }}
      />

      {/* Top Navigation & Status Bar */}
      <div className="relative flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="temple-stone-btn flex min-h-[44px] items-center gap-2.5 rounded-md px-3 py-1.5 text-xs sm:gap-3 sm:px-3.5 sm:text-sm">
            <span className="inline-flex items-center gap-1.5 hud-num font-bold text-[#ffd166]">
              <GoldCoinIcon className="h-4 w-4 shrink-0" />
              {formatInteger(totalCoins)}
            </span>
            <span aria-hidden="true" className="text-[#9e8661]">|</span>
            <span className="inline-flex items-center gap-1.5 hud-num font-bold text-[#7df0ff]">
              <DiamondIcon className="h-4 w-4 shrink-0" />
              {formatInteger(totalDiamonds)}
            </span>
            {bestScore > 0 && (
              <>
                <span aria-hidden="true" className="hidden text-[#9e8661] sm:inline">|</span>
                <span className="hidden hud-num font-semibold text-[#f3e5cb] sm:inline">
                  Best {formatInteger(bestScore)}
                </span>
                <span aria-hidden="true" className="hidden text-[#9e8661] md:inline">|</span>
                <span className="hidden hud-num text-[#d8c4a0] md:inline">{formatInteger(bestDistance)}m</span>
              </>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 lg:hidden">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="temple-stone-btn inline-flex h-11 w-11 items-center justify-center rounded-md shrink-0 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-[#f5be58]" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Main Menu Actions"
          className="pointer-events-auto grid grid-cols-4 gap-1.5 lg:flex lg:items-center lg:justify-end lg:gap-2"
        >
          <button
            type="button"
            onClick={onOpenAtmosphere}
            className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-1.5 py-2 text-[11px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <SunMoon className="h-3.5 w-3.5 shrink-0 text-[#f5be58]" />
            <span>Worlds</span>
          </button>
          <button
            type="button"
            onClick={onOpenCharacters}
            className="temple-stone-btn relative inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-1.5 py-2 text-[11px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <User className="h-3.5 w-3.5 shrink-0 text-[#f5be58]" />
            <span>Heroes</span>
            {unlockableHero && (
              <span className="absolute -top-1.5 right-1 rounded bg-[#f0b63e] px-1 py-0.2 text-[8px] font-extrabold text-[#1c1306] sm:static sm:ml-0.5 sm:px-1.5 sm:text-[9px]">
                New
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenArmory}
            className="temple-stone-btn inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-1.5 py-2 text-[11px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[#f5be58]" />
            <span>Armory</span>
          </button>
          <button
            type="button"
            onClick={onOpenMissions}
            className="temple-stone-btn relative inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-1.5 py-2 text-[11px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <Trophy className="h-3.5 w-3.5 shrink-0 text-[#f5be58]" />
            <span>Quests</span>
            {claimableCount > 0 && (
              <span className="ml-0.5 rounded bg-[#43b56f] px-1.5 py-0.2 text-[10px] font-extrabold text-[#0c1a11]">
                {claimableCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="temple-stone-btn hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-[#f5be58]" />
            Settings
          </button>
          <div className="hidden lg:block">
            <PWAInstallButton variant="compact" />
          </div>
        </nav>
      </div>

      {/* Bottom scrim */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[18vh]"
        style={{
          background:
            'linear-gradient(0deg, rgba(12, 10, 8, 0.82) 0%, rgba(12, 10, 8, 0.28) 62%, rgba(12, 10, 8, 0) 100%)',
        }}
      />

      {/* Upper-Center Title & Primary Play CTA */}
      <div className="relative flex flex-1 flex-col items-center justify-start pt-3 sm:pt-4 md:pt-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] uppercase text-[#ffcf6d] sm:gap-2.5 sm:text-[11px] sm:tracking-[0.26em]">
            <span className="h-px w-5 bg-[#d4a04a]/70 sm:w-7" />
            5-Biome Temple Chase
            <span className="h-px w-5 bg-[#d4a04a]/70 sm:w-7" />
          </div>

          <h1
            className="font-display mt-1 text-3xl font-bold tracking-[0.1em] text-[#fdf0d5] whitespace-nowrap sm:text-5xl sm:tracking-[0.12em] md:text-6xl"
            style={{
              textShadow:
                '0 4px 0 #3a2409, 0 8px 22px rgba(0, 0, 0, 0.92), 0 0 18px rgba(245, 190, 88, 0.28)',
            }}
          >
            SANCTUM RUN
          </h1>

          {/* Active Atmosphere & Explorer Skill Summary */}
          <div className="pointer-events-auto mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs font-semibold text-[#f2e2c4] sm:mt-2.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenAtmosphere}
              className="temple-stone-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase cursor-pointer sm:px-3"
            >
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
              {activeAtmosphereName}
            </button>
            <button
              type="button"
              onClick={onOpenCharacters}
              className="temple-stone-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase cursor-pointer sm:px-3"
            >
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
              {charDef.name} · {charDef.skillName}
            </button>
          </div>

          {/* Hero Unlock Reminder */}
          {unlockableHero ? (
            <button
              type="button"
              onClick={onOpenCharacters}
              className="pointer-events-auto temple-stone-sub mt-2 inline-flex max-w-[92vw] items-center gap-1.5 rounded-md border border-[#ffd166]/65 px-2.5 py-1 text-[11px] font-bold text-[#ffe399] cursor-pointer hover:brightness-110 sm:px-3"
            >
              <User className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
              <span className="truncate">
                Ready: {unlockableHero.name} ({formatInteger(unlockableHero.unlockCost)} Coins)
              </span>
            </button>
          ) : nextLockedHero ? (
            <button
              type="button"
              onClick={onOpenCharacters}
              className="pointer-events-auto temple-stone-sub mt-2 inline-flex max-w-[92vw] items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#d9c8a6] cursor-pointer hover:brightness-110 sm:px-3"
            >
              <User className="h-3.5 w-3.5 shrink-0 text-[#c79c4d]" />
              <span className="truncate">
                {formatInteger(coinsNeeded)} more coins to unlock {nextLockedHero.name} ({nextLockedHero.skillName})
              </span>
            </button>
          ) : null}

          <div className="pointer-events-auto mt-3.5 flex flex-col items-center gap-2 sm:mt-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="temple-gold-btn font-display inline-flex min-h-[48px] items-center gap-2.5 rounded-md px-10 py-3 text-base font-bold tracking-[0.18em] uppercase transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap cursor-pointer sm:px-12 md:py-3.5"
            >
              <Play className="h-4 w-4 fill-current" />
              {assetReady ? 'Play' : `Loading ${Math.round(loadProgress * 100)}%`}
            </button>
          </div>
        </div>
      </div>

      {/* Borderless Control Hint */}
      <div className="relative flex justify-center pb-0.5">
        <p
          className="text-center text-[11px] font-medium tracking-wide text-[#f2e8d5] sm:hidden"
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Swipe Left/Right/Up/Down · Dodge Barriers &amp; Hunt Rare Diamonds!
        </p>
        <p
          className="hidden text-center text-xs font-medium tracking-wide text-[#f2e8d5] sm:block"
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Swipe or A/D Switch Lane &amp; Turn · W / Space Jump · S Slide &amp; Slam · P Pause
        </p>
      </div>
    </div>
  );
}
