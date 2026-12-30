import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  formatInteger,
  JUNGLE_ATMOSPHERES,
  QUALITY_SCALE,
  UPGRADE_DEFS,
  type PowerUpType,
  type QualityPreset,
} from '../game/rules';
import type { HudSnapshot } from '../game/engine';
import { DiamondIcon } from './DiamondIcon';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onCycleQuality: () => void;
  onTurnAction: (dir: 'left' | 'right') => void;
  onJump: () => void;
  onSlide: () => void;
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

function PowerUpIcon({ type }: { type: PowerUpType }) {
  const col = UPGRADE_DEFS[type].color;
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      {type === 'magnet' && (
        <path
          d="M6 4v7a6 6 0 0 0 12 0V4h-3.5v7a2.5 2.5 0 0 1-5 0V4H6Z"
          fill={col}
          stroke="#14110e"
          strokeWidth="1.5"
        />
      )}
      {type === 'shield' && (
        <path
          d="M12 3 5 6v5.5c0 4.2 3 7.8 7 9.5 4-1.7 7-5.3 7-9.5V6l-7-3Z"
          fill={col}
          stroke="#14110e"
          strokeWidth="1.5"
        />
      )}
      {type === 'boost' && (
        <path
          d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z"
          fill={col}
          stroke="#14110e"
          strokeWidth="1.5"
        />
      )}
      {type === 'multiplier' && (
        <path
          d="M12 3 15 9l6.5.9-4.7 4.6 1.1 6.5L12 18l-5.9 3 1.1-6.5L2.5 9.9 9 9l3-6Z"
          fill={col}
          stroke="#14110e"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

const ACTIVE_KEYS: PowerUpType[] = ['magnet', 'shield', 'boost', 'multiplier'];
const POWERUP_SHORT_LABEL: Record<PowerUpType, string> = {
  magnet: 'Magnet',
  shield: 'Shield',
  boost: 'Boost',
  multiplier: '2x Score',
};

export function GameHud({
  hud,
  onPause,
  onRestart,
  onToggleMute,
  onCycleQuality,
  onTurnAction,
  onJump,
  onSlide,
}: GameHudProps) {
  const stumbleRatio = Math.min(1, hud.stumbleRemaining / 5.0);
  const qualityInfo = QUALITY_SCALE[hud.quality as QualityPreset];
  const atmCfg = JUNGLE_ATMOSPHERES[hud.atmosphere];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between overflow-hidden overscroll-none touch-none safe-hud-pad sm:p-5 md:p-6">
      {/* Danger crimson stumble vignette */}
      {hud.stumbleRemaining > 0 && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity duration-150"
          style={{
            opacity: 0.42 + Math.sin(hud.stumbleRemaining * 12) * 0.22,
            boxShadow: `inset 0 0 ${70 + stumbleRatio * 65}px rgba(217, 65, 54, 0.85)`,
          }}
        />
      )}

      {/* Top Perimeter */}
      <div className="relative flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Coin Surge Power Meter + Utility Buttons */}
        <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
          <div className="temple-stone-sub flex w-[162px] flex-col gap-1 rounded-md px-2 py-1.5 sm:w-[200px] sm:px-2.5">
            <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold tracking-wider uppercase text-[#f5d388]">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: atmCfg.accentHex }}
                />
                <span className="truncate">{hud.atmosphereName}</span>
              </span>
              <span className="hud-num shrink-0 text-[#ffcf6d]">{Math.round(hud.coinMeter * 25)}/25</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm border border-[#9e7331]/60 bg-[#0d0a07]">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(4, hud.coinMeter * 100)}%`,
                  background: 'linear-gradient(90deg, #d68d22 0%, #ffd56b 100%)',
                }}
              />
            </div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[#e6d6b8]">
              <Zap className="h-2.5 w-2.5 shrink-0 text-[#ffd166]" />
              <span className="truncate">{hud.characterSkillName}</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              className="temple-stone-btn inline-flex h-10 w-10 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <Pause className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart run"
              className="temple-stone-btn inline-flex h-10 w-10 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="temple-stone-btn inline-flex h-10 w-10 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              {hud.muted ? (
                <VolumeX className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              ) : (
                <Volume2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleQuality();
              }}
              aria-label={`Graphics quality: ${qualityInfo.label}`}
              className="temple-stone-btn inline-flex h-10 items-center gap-1 rounded-md px-2.5 text-[10px] font-bold tracking-wide uppercase whitespace-nowrap cursor-pointer sm:h-9 sm:px-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#f5be58]" />
              <span className="hidden sm:inline">{qualityInfo.label}</span>
            </button>
          </div>

          {hud.skyRideActive && (
            <div
              data-testid="sky-ride-banner"
              className="temple-stone-sub flex w-[144px] flex-col gap-1 rounded-md border border-[#ffd166]/60 px-2 py-1 sm:w-[164px]"
            >
              <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold tracking-wider uppercase text-[#ffe49c]">
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3 w-3 shrink-0 text-[#7df0ff]" />
                  {hud.skyRideKind === 'glider' ? 'Glider' : 'Balloon'}
                </span>
                <span className="hud-num text-[#7df0ff]">{Math.round(hud.skyRideProgress * 100)}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#0d0a07]">
                <div
                  className="h-full rounded-full transition-[width] duration-100"
                  style={{
                    width: `${Math.max(4, Math.min(100, hud.skyRideProgress * 100))}%`,
                    background: 'linear-gradient(90deg, #43d9ff 0%, #ffd56b 100%)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Compact Corner Plaque for Score, Distance & Coins */}
        <div className="temple-stone-sub flex shrink-0 flex-col items-end rounded-md px-2.5 py-1.5 text-right sm:px-3 sm:py-2">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            {hud.multiplier > 1 && (
              <span className="rounded bg-[#2b5429] px-1.5 py-0.5 text-[10px] font-extrabold text-[#93f28e] border border-[#7cd179]/60 sm:text-xs">
                {hud.multiplier.toFixed(hud.multiplier % 1 === 0 ? 0 : 1)}x
              </span>
            )}
            <span className="font-display hud-num text-xl font-bold leading-none text-[#fff2d4] sm:text-3xl">
              {formatInteger(hud.score)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 sm:gap-3">
            <span className="hud-num text-xs font-bold text-[#f3e5cb] sm:text-sm">
              {formatInteger(hud.distance)}m
            </span>
            <span className="inline-flex items-center gap-1 hud-num text-xs font-bold text-[#ffd166] sm:text-sm">
              <GoldCoinIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {formatInteger(hud.runCoins)}
            </span>
            <span className="inline-flex items-center gap-1 hud-num text-xs font-bold text-[#7df0ff] sm:text-sm">
              <DiamondIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {formatInteger(hud.runDiamonds)}
            </span>
          </div>
        </div>
      </div>

      {/* Upper-sky transient banners & side-edge 90° Turn Indicators (keeps center track unobstructed) */}
      <div className="relative mb-auto mt-2 flex w-full flex-col items-center gap-1.5">
        {hud.turnPrompt === 'fork' && (
          <div className="pointer-events-auto flex w-full items-center justify-between gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTurnAction('left');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-extrabold tracking-wider uppercase cursor-pointer transition-transform sm:px-4 sm:text-xs ${
                hud.queuedTurnDir === 'left'
                  ? 'temple-gold-btn ring-2 ring-[#fff6cc] scale-105'
                  : 'temple-stone-btn border-[#ffd166]/80 text-[#ffe6a3]'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#ffd166]" />
              {hud.queuedTurnDir === 'left' ? 'Left…' : 'Turn Left'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTurnAction('right');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-extrabold tracking-wider uppercase cursor-pointer transition-transform sm:px-4 sm:text-xs ${
                hud.queuedTurnDir === 'right'
                  ? 'temple-gold-btn ring-2 ring-[#fff6cc] scale-105'
                  : 'temple-stone-btn border-[#ffd166]/80 text-[#ffe6a3]'
              }`}
            >
              {hud.queuedTurnDir === 'right' ? 'Right…' : 'Turn Right'}
              <ArrowRight className="h-3.5 w-3.5 text-[#ffd166]" />
            </button>
          </div>
        )}
        {(hud.turnPrompt === 'left' || hud.turnPrompt === 'right') && (
          <div
            className={`pointer-events-auto flex w-full ${
              hud.turnPrompt === 'left' ? 'justify-start' : 'justify-end'
            }`}
          >
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTurnAction(hud.turnPrompt as 'left' | 'right');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-extrabold tracking-wider uppercase cursor-pointer transition-transform sm:px-4 sm:text-xs ${
                hud.queuedTurnDir === hud.turnPrompt
                  ? 'temple-gold-btn ring-2 ring-[#fff6cc] scale-105'
                  : 'temple-stone-btn border-[#ffd166]/80 text-[#ffe6a3]'
              }`}
            >
              {hud.turnPrompt === 'left' ? <ArrowLeft className="h-3.5 w-3.5 text-[#ffd166]" /> : null}
              {hud.queuedTurnDir === hud.turnPrompt ? `Turning ${hud.turnPrompt}…` : `Turn ${hud.turnPrompt}`}
              {hud.turnPrompt === 'right' ? <ArrowRight className="h-3.5 w-3.5 text-[#ffd166]" /> : null}
            </button>
          </div>
        )}
        {hud.bannerText && !hud.turnPrompt && (
          <div className="font-display hud-num text-center text-sm font-bold tracking-[0.12em] text-[#ffe18c] sm:text-base">
            {hud.bannerText}
          </div>
        )}
      </div>

      {/* Bottom Perimeter */}
      <div className="relative flex items-end justify-between gap-2 sm:gap-3">
        <div className="flex max-w-[54vw] flex-wrap items-center gap-1.5 sm:max-w-none sm:gap-2">
          {hud.invincibleTimer > 0 && (
            <div className="temple-stone-sub flex min-w-[116px] items-center gap-1.5 rounded-md px-2 py-1.5 border border-[#ffd166]/60 sm:min-w-[126px] sm:gap-2 sm:px-2.5">
              <Shield className="h-4 w-4 shrink-0 text-[#ffd166]" />
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex justify-between text-[10px] font-bold text-[#ffe8a3]">
                  <span>Revive</span>
                  <span className="hud-num">{hud.invincibleTimer.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="h-full rounded-full bg-[#ffd166]"
                    style={{ width: `${Math.min(100, (hud.invincibleTimer / 3) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {ACTIVE_KEYS.map((key) => {
            const rem = hud.activePowerUps[key];
            if (rem <= 0) return null;
            const max = Math.max(1, hud.powerUpMax[key]);
            const pct = Math.min(100, (rem / max) * 100);
            const def = UPGRADE_DEFS[key];
            return (
              <div
                key={key}
                className="temple-stone-sub flex min-w-[112px] items-center gap-1.5 rounded-md px-2 py-1.5 sm:min-w-[122px] sm:gap-2 sm:px-2.5"
              >
                <PowerUpIcon type={key} />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex justify-between text-[10px] font-bold text-[#f3e5cb]">
                    <span>{POWERUP_SHORT_LABEL[key]}</span>
                    <span className="hud-num">{rem.toFixed(1)}s</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                    <div
                      className="h-full rounded-full transition-[width] duration-100"
                      style={{ width: `${pct}%`, backgroundColor: def.color }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex shrink-0 items-end gap-2">
          {hud.stumbleRemaining > 0 && (
            <div
              className="flex min-w-[124px] flex-col gap-1 rounded-md border-2 border-[#e0483c] px-2.5 py-1.5 sm:min-w-[148px] sm:px-3"
              style={{ backgroundColor: 'rgba(42, 12, 10, 0.92)' }}
            >
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-[#ff9f96]">
                <span>Panther</span>
                <span className="hud-num">{hud.stumbleRemaining.toFixed(1)}s</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                <div className="h-full bg-[#e0483c]" style={{ width: `${stumbleRatio * 100}%` }} />
              </div>
            </div>
          )}

          {/* Mobile Touch Controls (>= 44x44px hit targets) */}
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 sm:hidden">
            <div />
            <button
              type="button"
              tabIndex={-1}
              onClick={onJump}
              aria-label="Jump"
              className={`temple-stone-btn flex h-11 w-11 items-center justify-center rounded-md cursor-pointer transition-opacity ${
                hud.skyRideActive ? 'opacity-45' : ''
              }`}
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onTurnAction('left')}
              aria-label="Move Left"
              className={`flex h-11 w-11 items-center justify-center rounded-md cursor-pointer ${
                hud.skyRideActive ? 'temple-gold-btn' : 'temple-stone-btn'
              }`}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={onSlide}
              aria-label="Slide"
              className={`temple-stone-btn flex h-11 w-11 items-center justify-center rounded-md cursor-pointer transition-opacity ${
                hud.skyRideActive ? 'opacity-45' : ''
              }`}
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onTurnAction('right')}
              aria-label="Move Right"
              className={`flex h-11 w-11 items-center justify-center rounded-md cursor-pointer ${
                hud.skyRideActive ? 'temple-gold-btn' : 'temple-stone-btn'
              }`}
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
