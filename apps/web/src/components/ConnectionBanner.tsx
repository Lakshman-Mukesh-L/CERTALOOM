import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** Shown while the device is offline. Data reloads by itself on reconnect (TanStack Query). */
export function ConnectionBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  if (online) return null;
  return (
    <div role="status" className="flex items-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      You are offline. Your records will refresh and changes can be saved once you reconnect.
    </div>
  );
}
