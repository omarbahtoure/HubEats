import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message?: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center p-8 text-center">
          <h2 className="text-xl font-semibold text-rosso">Une erreur est survenue</h2>
          <p className="mt-2 max-w-md text-sm text-grigio-500">{this.state.message}</p>
          <Button
            className="mt-6"
            variant="primary"
            onClick={() => window.location.reload()}
          >
            Recharger la page
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
