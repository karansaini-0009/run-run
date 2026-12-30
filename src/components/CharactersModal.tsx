import { Check, Coins, Shield, Sparkles, User, X, Zap } from 'lucide-react';
import {
  ACCENT_DEFS,
  ACCENT_ORDER,
  CHARACTER_DEFS,
  CHARACTER_ORDER,
  formatInteger,
  type AccentId,
  type CharacterId,
  type SaveData,
} from '../game/rules';

interface CharactersModalProps {
  save: SaveData;
  onSelectCharacter: (charId: CharacterId) => void;
  onUnlockCharacter: (charId: CharacterId) => void;
  onSelectAccent: (accentId: AccentId) => void;
  onClose: () => void;
}

export function CharactersModal({
  save,
  onSelectCharacter,
  onUnlockCharacter,
  onSelectAccent,
  onClose,
}: CharactersModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Explorer Characters"
    >
      <div className="temple-stone-panel flex max-h-[90dvh] w-full max-w-5xl flex-col rounded-lg p-4 text-[#f3e6cb] sm:p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#c49446]/30 pb-3.5 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold tracking-wider text-[#fdf0d5] sm:text-2xl">
              Temple Explorers
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb99a]">
              Unlock adventurers with Gold Coins. Every hero brings unique specs and a Special Skill.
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
              aria-label="Close Characters"
              className="temple-stone-btn inline-flex h-11 w-11 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Character Cards */}
        <div className="studio-scroll mt-4 grid grid-cols-1 gap-3.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {CHARACTER_ORDER.map((cId) => {
            const c = CHARACTER_DEFS[cId];
            const unlocked = save.unlockedCharacters.includes(cId);
            const selected = save.selectedCharacter === cId;
            const canAfford = save.coins >= c.unlockCost;

            return (
              <div
                key={cId}
                className={`temple-stone-sub flex flex-col justify-between rounded-md p-4 ${
                  selected ? 'ring-2 ring-[#ffd166]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20"
                      style={{ backgroundColor: `${c.badgeColor}28` }}
                    >
                      <User className="h-5 w-5" style={{ color: c.badgeColor }} />
                    </div>
                    {selected && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#2d4a35] px-2 py-0.5 text-[10px] font-bold uppercase text-[#a3f0b5]">
                        <Check className="h-3 w-3" />
                        Equipped
                      </span>
                    )}
                  </div>

                  <h3 className="font-display mt-2.5 text-lg font-bold text-[#fdf0d5]">{c.name}</h3>
                  <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: c.badgeColor }}>
                    {c.title}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c3b398]">{c.description}</p>

                  {/* Special Skill Callout */}
                  <div className="mt-3 rounded border border-[#c49446]/35 bg-[#120f0c]/85 p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ffd166]">
                      <Zap className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
                      Skill: {c.skillName}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#e8dcc2]">{c.skillDescription}</p>
                  </div>

                  {/* Character Specifications Grid */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded bg-black/40 px-1.5 py-1.5 border border-[#c49446]/20">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-[#a9987b]">Speed</div>
                      <div className="mt-0.5 text-[10px] font-bold text-[#f7ebd4]">{c.specs.speedLabel}</div>
                    </div>
                    <div className="rounded bg-black/40 px-1.5 py-1.5 border border-[#c49446]/20">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-[#a9987b]">Specialty</div>
                      <div className="mt-0.5 text-[10px] font-bold text-[#f7ebd4]">{c.specs.agilityLabel}</div>
                    </div>
                    <div className="rounded bg-black/40 px-1.5 py-1.5 border border-[#c49446]/20">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-[#a9987b]">Perk</div>
                      <div className="mt-0.5 text-[10px] font-bold text-[#f7ebd4]">{c.specs.fortuneLabel}</div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#e6d6b8]">
                    {c.hasHat && (
                      <span className="rounded bg-black/35 px-2 py-0.5 border border-[#c49446]/30">
                        Explorer Hat
                      </span>
                    )}
                    {c.hasGoggles && (
                      <span className="rounded bg-black/35 px-2 py-0.5 border border-[#c49446]/30">
                        Brass Goggles
                      </span>
                    )}
                    {c.hasLantern && (
                      <span className="inline-flex items-center gap-1 rounded bg-black/35 px-2 py-0.5 border border-[#75b8ff]/40 text-[#91cbff]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Relic Lantern
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded bg-black/35 px-2 py-0.5 border border-[#c49446]/30">
                      <Shield className="h-2.5 w-2.5" />
                      Field Pack
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(cId)}
                      className={`min-h-[44px] w-full rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wide cursor-pointer ${
                        selected ? 'temple-gold-btn' : 'temple-stone-btn'
                      }`}
                    >
                      {selected ? 'Equipped' : 'Select Explorer'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockCharacter(cId)}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wide cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                        canAfford ? 'temple-gold-btn' : 'temple-stone-btn'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5 shrink-0" />
                      Unlock ({formatInteger(c.unlockCost)})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sash & Scarf Accent Swatches */}
        <div className="mt-3.5 shrink-0 border-t border-[#c49446]/30 pt-3.5 sm:mt-4 sm:pt-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#e8c57b]">
            Expedition Sash Color
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-2.5 sm:grid-cols-4 sm:gap-2.5">
            {ACCENT_ORDER.map((aId) => {
              const acc = ACCENT_DEFS[aId];
              const active = save.selectedAccent === aId;
              return (
                <button
                  key={aId}
                  type="button"
                  onClick={() => onSelectAccent(aId)}
                  className={`flex min-h-[42px] items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-bold cursor-pointer ${
                    active ? 'temple-gold-btn' : 'temple-stone-btn'
                  }`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                    style={{ backgroundColor: acc.hex }}
                    aria-hidden="true"
                  />
                  {acc.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
