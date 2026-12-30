import { Check, Compass, Lock, Moon, Play, Sun, X } from 'lucide-react';
import {
  ATMOSPHERE_ORDER,
  formatInteger,
  JUNGLE_ATMOSPHERES,
  WORLD_CYCLE_DISTANCE_M,
  type AtmosphereId,
  type AtmospherePreference,
  type SaveData,
} from '../game/rules';
import { DiamondIcon } from './DiamondIcon';

import jungleImg from '../assets/images/world_emerald_jungle_1798394102230.jpg';
import crimsonImg from '../assets/images/world_crimson_canyon_1798394101939.jpg';
import sapphireImg from '../assets/images/world_sapphire_rapids_1798394102735.jpg';
import moonlitImg from '../assets/images/world_moonlit_sanctum_1798394104372.jpg';
import kingdomImg from '../assets/images/world_forgotten_kingdom_1798394105089.jpg';

const ATMOSPHERE_ART: Record<AtmosphereId, string> = {
  jungle: jungleImg,
  crimson: crimsonImg,
  sapphire: sapphireImg,
  moonlit: moonlitImg,
  kingdom: kingdomImg,
};

interface WorldsModalProps {
  save: SaveData;
  onSelectAtmosphere: (pref: AtmospherePreference) => void;
  onPlayAtmosphere: (pref: AtmospherePreference) => void;
  onUnlockWorld: (worldId: AtmosphereId) => void;
  onClose: () => void;
}

export function WorldsModal({
  save,
  onSelectAtmosphere,
  onPlayAtmosphere,
  onUnlockWorld,
  onClose,
}: WorldsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Select Temple World"
    >
      <div className="temple-stone-panel flex max-h-[90dvh] w-full max-w-5xl flex-col rounded-lg p-4 text-[#f3e6cb] sm:p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#c49446]/30 pb-3.5 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold tracking-wider text-[#fdf0d5] sm:text-2xl">
              Select Temple World
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb99a]">
              Unlock unique biomes with rare Diamonds — each with its own music, SFX &amp; sculpted barriers.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <span className="temple-stone-sub inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 hud-num text-sm font-bold text-[#7df0ff] sm:px-3">
              <DiamondIcon className="h-4 w-4 shrink-0" />
              {formatInteger(save.diamonds)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close World Selection"
              className="temple-stone-btn inline-flex h-11 w-11 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="studio-scroll mt-4 grid grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {/* Dynamic Cycle Card */}
          <div
            className={`temple-stone-sub flex flex-col justify-between rounded-md p-3.5 ${
              save.atmospherePreference === 'cycle' ? 'ring-2 ring-[#ffd166]' : ''
            }`}
          >
            <div>
              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded border border-[#c49446]/30 bg-[#18221e]">
                <div className="grid h-full w-full grid-cols-2 grid-rows-2">
                  <img src={jungleImg} alt="Emerald Jungle" className="h-full w-full object-cover" />
                  <img src={crimsonImg} alt="Crimson Canyon" className="h-full w-full object-cover" />
                  <img src={sapphireImg} alt="Sapphire Rapids" className="h-full w-full object-cover" />
                  <img src={moonlitImg} alt="Moonlit Sanctum" className="h-full w-full object-cover" />
                </div>
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ backgroundColor: 'rgba(14, 12, 10, 0.44)' }}
                >
                  <Compass className="h-9 w-9 text-[#ffd166]" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#fdf0d5]">Cycle All Worlds</h3>
                <span className="rounded bg-[#2d4a35] px-2 py-0.5 text-[10px] font-bold uppercase text-[#a3f0b5]">
                  {save.unlockedWorlds.length}/{ATMOSPHERE_ORDER.length} Unlocked
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#c3b398]">
                Transitions seamlessly across all your unlocked biomes every {WORLD_CYCLE_DISTANCE_M}m during a run.
              </p>
            </div>
            <div className="mt-3.5 flex gap-2">
              <button
                type="button"
                onClick={() => onSelectAtmosphere('cycle')}
                className={`min-h-[44px] flex-1 rounded-md px-3 py-2 text-xs font-bold uppercase tracking-wide cursor-pointer ${
                  save.atmospherePreference === 'cycle' ? 'temple-gold-btn' : 'temple-stone-btn'
                }`}
              >
                {save.atmospherePreference === 'cycle' ? 'Active' : 'Select'}
              </button>
              <button
                type="button"
                onClick={() => onPlayAtmosphere('cycle')}
                className="temple-gold-btn inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-4 py-2 text-xs font-bold uppercase cursor-pointer"
                aria-label="Play Cycle All Worlds"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run
              </button>
            </div>
          </div>

          {ATMOSPHERE_ORDER.map((atmId) => {
            const cfg = JUNGLE_ATMOSPHERES[atmId];
            const unlocked = save.unlockedWorlds.includes(atmId);
            const selected = save.atmospherePreference === atmId;
            const canAfford = save.diamonds >= cfg.unlockCostDiamonds;

            return (
              <div
                key={atmId}
                className={`temple-stone-sub flex flex-col justify-between rounded-md p-3.5 ${
                  selected ? 'ring-2 ring-[#ffd166]' : ''
                }`}
              >
                <div>
                  <div className="relative aspect-video overflow-hidden rounded border border-[#c49446]/30 bg-[#141716]">
                    <img
                      src={ATMOSPHERE_ART[atmId]}
                      alt={`${cfg.name} preview`}
                      className={`h-full w-full object-cover transition-opacity ${
                        unlocked ? 'opacity-100' : 'opacity-60 grayscale-[35%]'
                      }`}
                    />
                    {selected && unlocked && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-[#1b1510]/90 px-2 py-0.5 text-[10px] font-bold uppercase text-[#ffd166] border border-[#ffd166]/60">
                        <Check className="h-3 w-3" />
                        Selected
                      </span>
                    )}
                    {!unlocked && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-[#12161c]/90 px-2 py-0.5 text-[10px] font-bold uppercase text-[#7df0ff] border border-[#4ee8ff]/50">
                        <Lock className="h-3 w-3" />
                        {cfg.unlockCostDiamonds} Diamonds
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#fdf0d5]">{cfg.name}</h3>
                    {cfg.isNight ? (
                      <Moon className="h-4 w-4 shrink-0 text-[#66c2ff]" />
                    ) : (
                      <Sun className="h-4 w-4 shrink-0 text-[#ffd166]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold" style={{ color: cfg.accentHex }}>
                    {cfg.subtitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#c3b398]">{cfg.description}</p>
                </div>

                <div className="mt-3.5 flex gap-2">
                  {unlocked ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectAtmosphere(atmId)}
                        className={`min-h-[44px] flex-1 rounded-md px-3 py-2 text-xs font-bold uppercase tracking-wide cursor-pointer ${
                          selected ? 'temple-gold-btn' : 'temple-stone-btn'
                        }`}
                      >
                        {selected ? 'Active' : 'Select'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlayAtmosphere(atmId)}
                        className="temple-gold-btn inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md px-4 py-2 text-xs font-bold uppercase cursor-pointer"
                        aria-label={`Run in ${cfg.name}`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Run
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockWorld(atmId)}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wide cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                        canAfford ? 'temple-gold-btn' : 'temple-stone-btn'
                      }`}
                    >
                      <DiamondIcon className="h-3.5 w-3.5 shrink-0" />
                      Unlock ({cfg.unlockCostDiamonds} Diamonds)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
