import { useEffect, useState } from 'react';
import { Download, X } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'ui.pwaInstallDismissedAt';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

function recentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const t = parseInt(raw, 10);
    if (Number.isNaN(t)) return false;
    return Date.now() - t < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function markDismissed(): void {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

/**
 * Bandeau discret en bas qui invite à installer l'app si :
 * - le navigateur a déclenché `beforeinstallprompt`
 * - l'utilisateur ne l'a pas dismissé dans les 7 derniers jours
 *
 * Pas d'animation gratuite : juste une apparition fade + bouton tap.
 */
export function InstallPwaPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (recentlyDismissed()) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!visible || !event) return null;

  const install = async () => {
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
      setEvent(null);
    }
  };

  const dismiss = () => {
    markDismissed();
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Installer HubEats"
      className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-grigio-200 bg-bianco p-3 shadow-xl dark:border-[hsl(var(--border))] dark:bg-[hsl(220_16%_15%)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-verde-light text-verde">
          <Download className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-nero dark:text-[hsl(var(--foreground))]">
            Installer HubEats
          </p>
          <p className="text-xs text-grigio-500 dark:text-[hsl(var(--muted-foreground))]">
            Accède au back-office en un clic depuis ta tablette ,  plein écran, lancement rapide,
            fonctionne même hors-ligne sur les pages déjà visitées.
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="primary" size="sm" onClick={() => void install()}>
              <Download className="h-3.5 w-3.5" aria-hidden />
              Installer
            </Button>
            <Button variant="ghost" size="sm" onClick={dismiss}>
              Plus tard
            </Button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
