import { CheckCircle2, Coins, Flame, Trophy, X } from 'lucide-react';
import { formatInteger, MISSION_CATALOG, type SaveData } from '../game/rules';

interface MissionsModalProps {
  save: SaveData;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

export function MissionsModal({ save, onClaimMission, onClose }: MissionsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Missions and Daily Challenges"
    >
      <div className="temple-stone-panel flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-lg p-4 text-[#f3e6cb] sm:p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#c49446]/30 pb-3.5 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold tracking-wider text-[#fdf0d5] sm:text-2xl">
              Temple Missions
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb99a]">
              Complete expedition objectives across runs to claim extra gold coins.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <span className="temple-stone-sub inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 hud-num text-sm font-bold text-[#ffd166] sm:px-3">
              <Coins className="h-4 w-4 shrink-0" />
              {formatInteger(save.coins)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Missions"
              className="temple-stone-btn inline-flex h-11 w-11 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="studio-scroll mt-4 flex flex-col gap-2.5 overflow-y-auto pr-1">
          {MISSION_CATALOG.map((def) => {
            const st = save.missions[def.id] ?? { id: def.id, progress: 0, claimed: false };
            const pct = Math.min(100, Math.round((st.progress / def.target) * 100));
            const complete = st.progress >= def.target;

            return (
              <div
                key={def.id}
                className="temple-stone-sub flex flex-col justify-between gap-3 rounded-md p-4 sm:flex-row sm:items-center"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {def.isDaily ? (
                      <span className="inline-flex items-center gap-1 rounded bg-[#5e2918] px-2 py-0.5 text-[10px] font-bold uppercase text-[#ffb878] border border-[#f58442]/40">
                        <Flame className="h-3 w-3" />
                        Daily Challenge
                      </span>
                    ) : (
                      <Trophy className="h-3.5 w-3.5 text-[#f5be58]" />
                    )}
                    <h3 className="font-display text-sm font-bold text-[#fdf0d5] sm:text-base">
                      {def.title}
                    </h3>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/55">
                      <div
                        className="h-full rounded-full transition-[width] duration-200"
                        style={{
                          width: `${pct}%`,
                          background: complete
                            ? 'linear-gradient(90deg, #43b56f, #7ee8a3)'
                            : 'linear-gradient(90deg, #d68d22, #ffd56b)',
                        }}
                      />
                    </div>
                    <span className="hud-num text-xs font-bold text-[#e6d6b8]">
                      {formatInteger(st.progress)} / {formatInteger(def.target)}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {st.claimed ? (
                    <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#56b881]/40 bg-[#1f3b2b] px-3.5 py-2 text-xs font-bold uppercase text-[#8ce8b2]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Claimed
                    </span>
                  ) : complete ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(def.id)}
                      className="temple-gold-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-extrabold uppercase tracking-wide cursor-pointer sm:w-auto"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      Claim +{def.reward}
                    </button>
                  ) : (
                    <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#c49446]/35 bg-black/30 px-3.5 py-2 text-xs font-bold uppercase text-[#ffd166]">
                      <Coins className="h-3.5 w-3.5" />
                      +{def.reward}
                    </span>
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
