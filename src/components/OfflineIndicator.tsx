import {Capacitor} from '@capacitor/core';
import {WifiOff} from 'lucide-react';
import React from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (Capacitor.isNativePlatform() || isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-2xl bg-[var(--md-on-surface)] text-[var(--md-surface)] px-3.5 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Offline mode — saved locally</span>
    </div>
  );
};
