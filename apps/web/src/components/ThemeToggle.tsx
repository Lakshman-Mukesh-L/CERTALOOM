import { Moon, Sun } from 'lucide-react';
import { cn } from '@certaloom/ui';
import { useTheme } from '../hooks/useTheme';

/** Resolves "system" to what the screen is actually showing. */
export function useIsDark() {
  const { theme } = useTheme();
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Switches between light and dark. The choice is saved in this browser and also
 * appears under Settings, where "Match system" is available.
 */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { setTheme } = useTheme();
  const isDark = useIsDark();
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={withLabel ? undefined : label}
      title={label}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded text-ink/75 transition-colors hover:bg-wash hover:text-ink',
        withLabel ? 'px-3 text-[13px]' : 'w-10',
        className
      )}
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
      {withLabel && (isDark ? 'Light theme' : 'Dark theme')}
    </button>
  );
}
