import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <div>
      <textarea
        className={cn(
          'flex min-h-[80px] w-full rounded-lg border border-[hsl(var(--input-border))] bg-[hsl(var(--input-bg))] px-3 py-2 text-sm text-[hsl(var(--fg))] shadow-sm transition-colors',
          'placeholder:text-[hsl(var(--fg-subtle))]',
          'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:border-[hsl(var(--input-border-focus))]',
          'disabled:cursor-not-allowed disabled:opacity-50 resize-none',
          error && 'border-[hsl(var(--danger))]',
          className,
        )}
        ref={ref}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-[hsl(var(--danger))]">{error}</p>}
    </div>
  ),
);
Textarea.displayName = 'Textarea';
