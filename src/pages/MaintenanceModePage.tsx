import { Construction, LogOut, Shield } from '@/lib/lucide-custom';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/i18n';

/**
 * Écran plein écran affiché quand le flag `web.admin.maintenance_mode = true`.
 * Toujours accompagné d'une porte de sortie pour permettre à un SUPER_ADMIN
 * de se reconnecter et désactiver le flag.
 */
export function MaintenanceModePage() {
    const navigate = useNavigate();
    const { isAuthenticated, userEmail, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-grigio-50 p-6 text-center">

            {/* ICÔNE ANIMÉE */}
            <div className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] border border-warning/20 bg-gradient-to-br from-warning-light/80 to-warning-light/30 text-warning-dark shadow-sm animate-in zoom-in duration-500">
                <Construction className="h-12 w-12" strokeWidth={1.5} aria-hidden />
            </div>

            {/* TEXTES (Apparition en cascade) */}
            <h1 className="mt-8 font-display text-4xl font-bold tracking-tight text-nero animate-in fade-in slide-in-from-bottom-3 duration-500 delay-100 fill-mode-both">
                <span className="text-verde">Hub</span>
                <span className="text-rosso">Eats</span>
            </h1>

            <h2 className="mt-4 font-display text-2xl font-semibold text-nero animate-in fade-in slide-in-from-bottom-3 duration-500 delay-200 fill-mode-both">
                {t('maintenance.title')}
            </h2>

            <p className="mt-3 max-w-md text-base leading-relaxed text-grigio-500 animate-in fade-in slide-in-from-bottom-3 duration-500 delay-300 fill-mode-both">
                {t('maintenance.body')}
            </p>

            {/* PANNEAU DE CONTRÔLE TECHNIQUE */}
            <div className="mt-10 flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-grigio-200 bg-bianco p-6 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-500 fill-mode-both">
                {isAuthenticated ? (
                    <div className="space-y-4">
                        {userEmail && (
                            <div className="rounded-xl bg-grigio-50 p-3">
                                <p className="text-xs text-grigio-500 uppercase tracking-wide font-semibold">
                                    Session active
                                </p>
                                <p className="mt-0.5 text-sm font-medium text-nero truncate">
                                    {userEmail}
                                </p>
                            </div>
                        )}
                        <Button variant="outline" className="w-full" onClick={() => void handleLogout()}>
                            <LogOut className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
                            Changer de compte
                        </Button>
                    </div>
                ) : (
                    <Button variant="outline" className="w-full border-grigio-300 bg-grigio-50 hover:bg-grigio-100 hover:text-nero transition-colors" onClick={() => navigate('/login')}>
                        <Shield className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden />
                        Connexion technique
                    </Button>
                )}

                <div className="border-t border-grigio-100 pt-4">
                    <p className="text-[11px] font-medium leading-relaxed text-grigio-400">
                        Seul un compte disposant des droits <strong className="text-grigio-500">SUPER_ADMIN</strong> peut contourner et désactiver ce mode de maintenance.
                    </p>
                </div>
            </div>

        </div>
    );
}
