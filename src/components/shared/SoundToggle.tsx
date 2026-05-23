import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Check, Play, Bell, ChevronDown } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { useNewOrderAlert } from '@/hooks/useNewOrderAlert';
import { useOrdersFeedStore } from '@/stores/orders-feed.store';
import { SOUND_PROFILES, playSound, type SoundProfile } from '@/lib/audio';
import { cn } from '@/lib/cn';

/**
 * Toggle son + sélecteur de profil sonore + bouton de simulation.
 *
 * - Clic simple = toggle ON/OFF (joue le chime sélectionné en feedback)
 * - Clic flèche = popover avec :
 *   * Liste des 5 sons (sélection + preview)
 *   * Bouton "Simuler une nouvelle commande" pour tester le flux complet
 *     (toast + son), utile en démo et debug
 */
export function SoundToggle() {
  const { soundEnabled, toggleSound, soundProfile, setSoundProfile } = useNewOrderAlert();
  const simulateNewOrder = useOrdersFeedStore((s) => s.simulateNewOrder);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleToggleClick = () => {
    const next = !soundEnabled;
    toggleSound();
    if (next) playSound(soundProfile); // feedback à l'activation
  };

  const handlePick = (next: SoundProfile) => {
    setSoundProfile(next);
    playSound(next); // preview immédiat
  };

  return (
    <div ref={containerRef} className="relative hidden sm:inline-flex">
      {/* Bouton principal (toggle) + petite flèche menu */}
      <div className="inline-flex items-center rounded-lg">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggleClick}
          aria-label={soundEnabled ? 'Désactiver le son' : 'Activer le son'}
          title={soundEnabled ? `Son activé (${soundProfile})` : 'Son désactivé'}
        >
          {soundEnabled ? (
            <Volume2 className="h-5 w-5 text-verde" />
          ) : (
            <VolumeX className="h-5 w-5 text-grigio-400" />
          )}
        </Button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Options du son"
          aria-expanded={open}
          className="-ml-1 flex h-7 w-5 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
        >
          <ChevronDown
            className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')}
            aria-hidden
          />
        </button>
      </div>

      {/* Popover */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-xl border border-grigio-200 bg-bianco shadow-xl"
        >
          <div className="border-b border-grigio-100 px-3 py-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-grigio-500">
              Son de notification
            </p>
            <p className="mt-0.5 text-[11px] text-grigio-400">
              Choisis le son joué à chaque nouvelle commande
            </p>
          </div>

          <ul className="max-h-72 overflow-y-auto py-1">
            {SOUND_PROFILES.map((opt) => {
              const isActive = opt.value === soundProfile;
              return (
                <li key={opt.value}>
                  <div
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 transition-colors',
                      isActive ? 'bg-verde-light/60' : 'hover:bg-grigio-50',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handlePick(opt.value)}
                      className="flex flex-1 items-center gap-2 text-left"
                      aria-pressed={isActive}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          isActive
                            ? 'border-verde bg-verde text-bianco'
                            : 'border-grigio-300 bg-bianco',
                        )}
                      >
                        {isActive && <Check className="h-3 w-3" aria-hidden />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'text-sm',
                            isActive
                              ? 'font-semibold text-verde-dark'
                              : 'font-medium text-nero',
                          )}
                        >
                          {opt.label}
                        </p>
                        <p className="truncate text-[11px] text-grigio-500">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => playSound(opt.value)}
                      aria-label={`Tester le son ${opt.label}`}
                      title="Tester"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-grigio-400 transition-colors hover:bg-grigio-100 hover:text-nero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-grigio-100 p-2">
            <button
              type="button"
              onClick={() => {
                simulateNewOrder();
                setOpen(false);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-verde px-3 py-2 text-xs font-semibold text-bianco transition-colors hover:bg-verde-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden />
              Simuler une nouvelle commande
            </button>
            <p className="mt-1.5 px-1 text-center text-[10px] text-grigio-400">
              Vérifie que le toast + son fonctionnent (mode démo)
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
