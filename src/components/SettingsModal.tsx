import { CloudRain, Music, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { QUALITY_SCALE, type QualityPreset, type SaveData } from '../game/rules';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  save: SaveData;
  onSetQuality: (q: QualityPreset) => void;
  onToggleMuted: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleWeather: () => void;
  onClose: () => void;
}

const QUALITY_ORDER: QualityPreset[] = ['low', 'medium', 'ultra'];

export function SettingsModal({
  save,
  onSetQuality,
  onToggleMuted,
  onToggleMusic,
  onToggleSfx,
  onToggleWeather,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings"
    >
      <div className="temple-stone-panel flex max-h-[90dvh] w-full max-w-md flex-col rounded-lg p-4 text-[#f3e6cb] sm:p-6">
        <div className="flex items-start justify-between gap-2.5 border-b border-[#c49446]/30 pb-3.5 sm:items-center sm:pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold tracking-wider text-[#fdf0d5] sm:text-2xl">
              Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb99a]">
              Graphics render scaling, weather atmosphere, and audio controls.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="temple-stone-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md cursor-pointer sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="studio-scroll mt-4 flex flex-col gap-3.5 overflow-y-auto pr-0.5 sm:mt-5 sm:gap-4">
          {/* Graphics Quality */}
          <div className="temple-stone-sub rounded-md p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e8c57b]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Graphics Quality
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {QUALITY_ORDER.map((q) => {
                const active = save.quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSetQuality(q)}
                    className={`min-h-[42px] rounded-md px-2 py-2 text-[11px] font-bold uppercase cursor-pointer ${
                      active ? 'temple-gold-btn' : 'temple-stone-btn'
                    }`}
                  >
                    {QUALITY_SCALE[q].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles */}
          <div className="temple-stone-sub flex flex-col divide-y divide-[#c49446]/20 rounded-md px-3.5">
            <div className="flex items-center justify-between gap-2 py-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fdf0d5]">
                {save.muted ? <VolumeX className="h-4 w-4 shrink-0 text-[#e09c95]" /> : <Volume2 className="h-4 w-4 shrink-0 text-[#ffd166]" />}
                Master Audio
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!save.muted}
                onClick={onToggleMuted}
                className={`min-h-[40px] min-w-[76px] rounded-md px-3.5 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                  !save.muted ? 'temple-gold-btn' : 'temple-stone-btn'
                }`}
              >
                {!save.muted ? 'On' : 'Muted'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 py-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fdf0d5]">
                <Music className="h-4 w-4 shrink-0 text-[#ffd166]" />
                Adventure Music
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={save.musicEnabled}
                onClick={onToggleMusic}
                className={`min-h-[40px] min-w-[76px] rounded-md px-3.5 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                  save.musicEnabled ? 'temple-gold-btn' : 'temple-stone-btn'
                }`}
              >
                {save.musicEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 py-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fdf0d5]">
                <Volume2 className="h-4 w-4 shrink-0 text-[#ffd166]" />
                Sound Effects
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={save.sfxEnabled}
                onClick={onToggleSfx}
                className={`min-h-[40px] min-w-[76px] rounded-md px-3.5 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                  save.sfxEnabled ? 'temple-gold-btn' : 'temple-stone-btn'
                }`}
              >
                {save.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 py-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fdf0d5]">
                <CloudRain className="h-4 w-4 shrink-0 text-[#75b8ff]" />
                Weather &amp; Particles
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={save.weatherEnabled}
                onClick={onToggleWeather}
                className={`min-h-[40px] min-w-[76px] rounded-md px-3.5 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                  save.weatherEnabled ? 'temple-gold-btn' : 'temple-stone-btn'
                }`}
              >
                {save.weatherEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          <PWAInstallButton variant="panel" />
        </div>
      </div>
    </div>
  );
}
