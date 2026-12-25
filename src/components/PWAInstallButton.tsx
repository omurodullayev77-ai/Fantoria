import { Download } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        data-testid="btn-pwa-install"
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#65CFFF]/55 bg-[#294B70] px-3.5 py-2 text-xs font-extrabold text-[#F4FBFF] transition-colors hover:bg-[#355f8d]"
      >
        <Download className="h-4 w-4 text-[#FFD36B]" />
        <span>Ilova sifatida o‘rnatish</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101B3C]/60 px-3.5 py-2 text-xs font-extrabold text-[#CBD7E5] hover:bg-[#294B70]/70"
        >
          <Download className="h-3.5 w-3.5 text-[#FFD36B]" />
          <span>Ekranga qo‘shish</span>
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3C]/75 p-4">
            <div className="panel-surface flex w-full max-w-xs flex-col gap-3 rounded-2xl p-4 text-center">
              <h3 className="font-display text-base font-bold text-[#FFD36B]">Ekranga qo‘shish</h3>
              <p className="text-xs leading-relaxed text-[#CBD7E5]">
                Safari da <strong>Ulashish</strong> tugmasini bosing va{' '}
                <strong>Bosh ekranga qo‘shish</strong> ni tanlang.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-xl bg-[#FFD36B] py-2 text-xs font-black text-[#172A45]"
              >
                Tushunarli
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
