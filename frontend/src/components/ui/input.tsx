import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, leftIcon, rightIcon, error, ...props }, ref) => {
    if (leftIcon || rightIcon) {
      return (
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--fg-subtle))]">
              {leftIcon}
            </div>
          )}
          <input
            type={type}
            className={cn(
              'flex h-9 w-full rounded-lg border border-[hsl(var(--input-border))] bg-[hsl(var(--input-bg))] text-sm text-[hsl(var(--fg))] shadow-sm transition-colors',
              'placeholder:text-[hsl(var(--fg-subtle))]',
              'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:border-[hsl(var(--input-border-focus))]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              leftIcon ? 'pl-9' : 'pl-3',
              rightIcon ? 'pr-9' : 'pr-3',
              error && 'border-[hsl(var(--danger))] focus:ring-[hsl(var(--danger)/0.3)]',
              className,
            )}
            ref={ref}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(var(--fg-subtle))]">
              {rightIcon}
            </div>
          )}
          {error && (
            <p className="mt-1 text-xs text-[hsl(var(--danger))]">{error}</p>
          )}
        </div>
      );
    }

    return (
      <div>
        <input
          type={type}
          className={cn(
            'flex h-9 w-full rounded-lg border border-[hsl(var(--input-border))] bg-[hsl(var(--input-bg))] px-3 text-sm text-[hsl(var(--fg))] shadow-sm transition-colors',
            'placeholder:text-[hsl(var(--fg-subtle))]',
            'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:border-[hsl(var(--input-border-focus))]',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-[hsl(var(--danger))] focus:ring-[hsl(var(--danger)/0.3)]',
            className,
          )}
          ref={ref}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-[hsl(var(--danger))]">{error}</p>}
      </div>
    );
  },
);
Input.displayName = 'Input';
