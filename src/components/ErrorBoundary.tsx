import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './ui';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * React Error Boundary that catches rendering errors in its child tree
 * and displays a branded fallback screen instead of a blank white page.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      const fallback = this.props.fallback ?? (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background text-foreground p-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4">
            <AlertCircle className="h-8 w-8" aria-hidden />
          </div>
          <h2 className="font-display text-xl font-bold tracking-tight">Une erreur est survenue</h2>
          <p className="mt-2 max-w-md text-center text-muted-foreground">
            {this.state.error?.message ?? 'Une erreur inconnue s\'est produite lors du chargement de l\'application.'}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button onClick={() => this.reset()}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Réessayer
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Rafraîchir la page
            </Button>
          </div>
        </div>
      );
      return <div>{fallback}</div>;
    }

    return this.props.children;
  }
}

interface ErrorFallbackProps {
  error: Error | null;
  reset: () => void;
}

export function ErrorFallback({ error, reset }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background text-foreground p-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4">
        <AlertCircle className="h-8 w-8" aria-hidden />
      </div>
      <h2 className="font-display text-xl font-bold tracking-tight">Une erreur est survenue</h2>
      <p className="mt-2 max-w-md text-center text-muted-foreground">
        {error?.message ?? 'Une erreur inconnue s\'est produite.'}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={reset}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Réessayer
        </Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Rafraîchir la page
        </Button>
      </div>
    </div>
  );
}
