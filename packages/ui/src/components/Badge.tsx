import React from 'react';
import { cn } from '../utils.js';

export type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

// Status chips. Colour appears only where it carries a state: verified (seal green),
// expiring (amber), problem (red). Info and neutral stay in ink.
const badgeStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-wash text-ink/75',
  info: 'border border-ink/15 text-ink',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400',
  warning: 'bg-amber-50 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300',
  danger: 'bg-[#FDECEA] text-[#A82417] dark:bg-[#FF7A6B]/10 dark:text-[#FF7A6B]',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium leading-5',
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}
