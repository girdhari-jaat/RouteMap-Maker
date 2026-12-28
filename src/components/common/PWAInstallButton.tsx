import React, { useState } from 'react';
import { DownloadCloud, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'menu';
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'toolbar',
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'menu') {
      return (
        <button
          onClick={() => {
            onAction?.();
            void install();
          }}
          className="w-full px-3 py-2 flex items-center gap-2 hover:bg-blue-50 text-blue-700 font-semibold cursor-pointer"
        >
          <DownloadCloud className="w-3.5 h-3.5" />
          Install App
        </button>
      );
    }

    return (
      <button
        onClick={() => {
          void install();
        }}
        className="flex items-center gap-1 h-[32px] px-2.5 rounded-md text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
        title="Install RouteMap Maker as a standalone app"
      >
        <DownloadCloud className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'menu' ? (
          <button
            onClick={() => setShowIOSGuide(true)}
            className="w-full px-3 py-2 flex items-center gap-2 hover:bg-blue-50 text-blue-700 font-semibold cursor-pointer"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            Install on iOS
          </button>
        ) : (
          <button
            onClick={() => setShowIOSGuide(true)}
            className="flex items-center gap-1 h-[32px] px-2.5 rounded-md text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
            title="Install on iPhone / iPad"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install</span>
          </button>
        )}

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print">
            <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Install on iPhone / iPad
                </h3>
                <button
                  onClick={() => {
                    setShowIOSGuide(false);
                    onAction?.();
                  }}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                onClick={() => {
                  setShowIOSGuide(false);
                  onAction?.();
                }}
                className="mt-4 w-full rounded-lg bg-blue-700 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
