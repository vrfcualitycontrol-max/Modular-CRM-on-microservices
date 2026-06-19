import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="h-14 w-14 rounded-2xl bg-[hsl(var(--danger-bg))] flex items-center justify-center mb-4">
            <AlertTriangle className="h-7 w-7 text-[hsl(var(--danger))]" />
          </div>
          <h2 className="text-lg font-semibold text-[hsl(var(--fg))] mb-2">Что-то пошло не так</h2>
          <p className="text-sm text-[hsl(var(--fg-muted))] mb-1 max-w-sm">
            Произошла ошибка при отображении этого раздела.
          </p>
          {this.state.error && (
            <code className="text-xs text-[hsl(var(--fg-subtle))] bg-[hsl(var(--bg-tertiary))] px-3 py-1.5 rounded-lg mb-6 max-w-sm truncate block">
              {this.state.error.message}
            </code>
          )}
          <div className="flex gap-3">
            <Button variant="outline" size="sm" onClick={this.handleReset}>
              <RefreshCw className="h-3.5 w-3.5" />
              Попробовать снова
            </Button>
            <Button variant="ghost" size="sm" onClick={() => window.location.href = '/dashboard'}>
              На главную
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
