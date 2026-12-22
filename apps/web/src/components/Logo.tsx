import { cn } from '@certaloom/ui';

/**
 * The mark: a black sheet with a certificate's double inner frame and a seal.
 * `tone="inverse"` is for black surfaces (the sidebar).
 */
export function LogoMark({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const sheet = tone === 'inverse' ? 'fill-paper' : 'fill-ink';
  const line = tone === 'inverse' ? 'stroke-ink' : 'stroke-paper';
  const dot = tone === 'inverse' ? 'fill-ink' : 'fill-paper';
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8', className)} aria-hidden="true">
      <rect width="32" height="32" rx="5" className={sheet} />
      <rect x="5" y="5" width="22" height="22" rx="1.5" fill="none" strokeWidth="1.25" className={line} />
      <rect x="8" y="8" width="16" height="16" rx="1" fill="none" strokeWidth="1" className={line} />
      <circle cx="20" cy="20" r="2.4" className={dot} />
    </svg>
  );
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark tone={tone} />
      <span className={cn('font-serif text-[17px] tracking-[0.08em]', tone === 'inverse' ? 'text-paper' : 'text-ink')}>
        CERTALOOM
      </span>
    </span>
  );
}
