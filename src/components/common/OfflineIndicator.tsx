import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-[calc(3rem+var(--safe-bottom))] left-[calc(0.75rem+var(--safe-left))] z-40 flex items-center gap-1.5 rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white shadow-md no-print">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode</span>
    </div>
  );
};
