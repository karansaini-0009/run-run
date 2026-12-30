import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  // In compact mode (Title bar), only surface when browser can directly install or on iOS Safari
  if (variant === 'compact' && !isInstallable && !isIOS) {
    return null;
  }

  const guideModal = showGuide && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.86)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Install Sanctum Run on Phone"
    >
      <div className="temple-stone-panel flex w-full max-w-sm flex-col rounded-lg p-5 text-[#f3e6cb]">
        <div className="flex items-start justify-between gap-2 border-b border-[#c49446]/30 pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#ffd166]" />
            <h3 className="font-display text-lg font-bold text-[#fdf0d5]">
              Install on Phone
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close Install Guide"
            className="temple-stone-btn inline-flex h-9 w-9 items-center justify-center rounded-md cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 space-y-3 text-xs leading-relaxed text-[#e6d7b9]">
          <p className="text-[#ffd166] font-semibold">
            No USB cable required — install directly from your mobile browser:
          </p>
          {isIOS ? (
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Open this page in <strong>Safari</strong> on your iPhone or iPad.
              </li>
              <li>
                Tap the <strong>Share</strong> icon in the bottom/top bar.
              </li>
              <li>
                Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Open the game URL in <strong>Chrome</strong> (Android) or <strong>Safari</strong> (iPhone).
              </li>
              <li>
                Tap <strong>Install App</strong> here, or open the browser menu (<strong>⋮</strong> / Share) and pick <strong>Add to Home Screen</strong> / <strong>Install App</strong>.
              </li>
              <li>
                Launch <strong>Sanctum Run</strong> from your home screen in full-screen standalone mode.
              </li>
            </ol>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="temple-gold-btn mt-4 min-h-[42px] w-full rounded-md py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );

  if (variant === 'panel') {
    return (
      <>
        <div className="temple-stone-sub flex items-center justify-between gap-3 rounded-md p-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e8c57b]">
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              Play on Phone (App Mode)
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#cbb99a]">
              {isInstallable
                ? 'Install directly to your Home Screen for full-screen play—no USB cable needed.'
                : 'Add to your phone Home Screen from Chrome or Safari for full-screen offline play.'}
            </p>
          </div>
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="temple-gold-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold uppercase cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="temple-stone-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold uppercase cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#ffd166]" />
              How to
            </button>
          )}
        </div>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={isInstallable ? install : () => setShowGuide(true)}
        className="temple-gold-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-[11px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer sm:text-xs"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install App</span>
      </button>
      {guideModal}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-md border border-[#f0b63e]/60 bg-[#1a1612]/95 px-3 py-1.5 text-[11px] font-bold text-[#ffe399] shadow-lg"
      role="status"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#f5be58]" />
      <span>Offline Mode — Cached Assets Active</span>
    </div>
  );
}
