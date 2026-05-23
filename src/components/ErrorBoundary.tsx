import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from '@/lib/lucide-custom';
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

    // Idéal pour envoyer l'erreur vers Sentry ou Datadog
    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error('Erreur interceptée par ErrorBoundary:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 bg-bianco selection:bg-rosso/20">
                    <div className="flex w-full max-w-md flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">

                        {/* Logo en mode "Inactif/Erreur" */}
                        <img
                            src="/hubEats.svg"
                            alt="HubEats"
                            className="mb-8 h-8 w-auto opacity-40 grayscale transition-all hover:grayscale-0 hover:opacity-100"
                            draggable={false}
                        />

                        {/* Badge d'erreur visuel */}
                        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-rosso/5 ring-1 ring-rosso/20 shadow-sm">
                            <AlertTriangle className="h-8 w-8 text-rosso/90" aria-hidden="true" />
                        </div>

                        {/* Message principal */}
                        <h2 className="text-2xl font-bold tracking-tight text-nero">
                            Oups, un problème est survenu
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-grigio-500">
                            L'interface a rencontré une erreur inattendue. Ne vous inquiétez pas, vos données sont en sécurité.
                        </p>

                        {/* Détails techniques (optionnel, idéal pour le débogage) */}
                        {this.state.message && (
                            <div className="mt-6 w-full rounded-xl bg-grigio-50 p-4 text-left ring-1 ring-inset ring-grigio-200">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-grigio-400 mb-1">
                                    Détails de l'erreur
                                </p>
                                <p className="font-mono text-xs text-grigio-600 break-words line-clamp-3" title={this.state.message}>
                                    {this.state.message}
                                </p>
                            </div>
                        )}

                        {/* Action de récupération */}
                        <Button
                            className="mt-8 gap-2.5 pl-5 pr-6 shadow-sm transition-transform active:scale-95"
                            variant="primary" // Assure-toi que ce variant utilise bien ta couleur `verde`
                            onClick={() => window.location.reload()}
                        >
                            <RefreshCcw className="h-4 w-4" />
                            <span className="font-semibold tracking-wide">Rafraîchir l'application</span>
                        </Button>

                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
