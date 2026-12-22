import React from 'react';
import { cn } from '../utils.js';

// Shared field look: hairline box, ink focus ring, same height as md buttons.
const FIELD =
  'flex h-10 w-full rounded border border-ink/20 bg-paper px-3 py-2 text-sm text-ink placeholder:text-muted/70 transition-colors hover:border-ink/40 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15 disabled:cursor-not-allowed disabled:opacity-50';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-medium text-ink"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${inputId}-msg` : undefined}
          className={cn(
            FIELD,
            error && 'border-[#C42B1C] focus:border-[#C42B1C] focus:ring-[#C42B1C]/20',
            className
          )}
          {...props}
        />
        {error ? (
          <p id={`${inputId}-msg`} role="alert" className="text-xs font-medium text-[#C42B1C] dark:text-[#FF7A6B]">{error}</p>
        ) : hint ? (
          <p id={`${inputId}-msg`} className="text-xs text-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-medium text-ink"
          >
            {label}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          className={cn(
            FIELD, 'min-h-[96px] h-auto leading-relaxed',
            error && 'border-[#C42B1C] focus:border-[#C42B1C] focus:ring-[#C42B1C]/20',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs font-medium text-[#C42B1C] dark:text-[#FF7A6B]">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, children, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? props.name ?? autoId;
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-medium text-ink"
          >
            {label}
          </label>
        )}
        <select
          id={inputId}
          ref={ref}
          className={cn(
            FIELD, 'pr-8',
            error && 'border-[#C42B1C] focus:border-[#C42B1C] focus:ring-[#C42B1C]/20',
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs font-medium text-[#C42B1C] dark:text-[#FF7A6B]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';
