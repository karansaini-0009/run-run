import { Coins, X } from 'lucide-react';
import {
  formatInteger,
  getUpgradeInfo,
  UPGRADE_DEFS,
  type PowerUpType,
  type SaveData,
} from '../game/rules';

interface ArmoryModalProps {
  save: SaveData;
  onPurchase: (id: PowerUpType) => void;
  onClose: () => void;
}

const ORDER: PowerUpType[] = ['magnet', 'shield', 'boost', 'multiplier'];

export function ArmoryModal({ save, onPurchase, onClose }: ArmoryModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Armory Upgrade Shop"
    >
      <div className="temple-stone-panel flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-lg p-4 text-[#f3e6cb] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#c49446]/30 pb-3.5 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold tracking-wider text-[#fdf0d5] sm:text-2xl">
              Temple Armory
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb99a]">
              Forge longer relic durations with collected gold coins.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
            <span className="temple-stone-sub inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 hud-num text-sm font-bold text-[#ffd166] sm:px-3 sm:text-base">
              <Coins className="h-4 w-4 shrink-0" />
              {formatInteger(save.coins)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Armory"
              className="temple-stone-btn inline-flex h-11 w-11 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="studio-scroll mt-4 grid grid-cols-1 gap-3 overflow-y-auto pr-1 sm:mt-5 sm:grid-cols-2">
          {ORDER.map((id) => {
            const def = UPGRADE_DEFS[id];
            const info = getUpgradeInfo(id, save.upgrades[id] ?? 1);
            const canAfford = !info.isMaxed && save.coins >= info.cost;

            return (
              <div
                key={id}
                className="temple-stone-sub flex flex-col justify-between rounded-md p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-[#fdf0d5]">{def.name}</h3>
                    <span className="text-xs hud-num font-bold" style={{ color: def.color }}>
                      {info.currentDuration.toFixed(1)}s
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#c3b398]">
                    {def.description}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5">
                    {Array.from({ length: info.maxLevel }).map((_, i) => (
                      <span
                        key={i}
                        className="h-1.5 flex-1 rounded-full"
                        style={{
                          backgroundColor: i < info.level ? def.color : 'rgba(255,255,255,0.12)',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onPurchase(id)}
                  className={`mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                    canAfford ? 'temple-gold-btn' : 'temple-stone-btn'
                  }`}
                >
                  {info.isMaxed ? (
                    'Max Level'
                  ) : (
                    <>
                      <Coins className="h-3.5 w-3.5 shrink-0" />
                      Upgrade ({formatInteger(info.cost)}) · {info.nextDuration.toFixed(1)}s
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
