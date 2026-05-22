import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useNewOrderAlert } from '@/hooks/useNewOrderAlert';
import { playOrderChime } from '@/lib/audio';

/**
 * Toggle son notification nouvelle commande. Persistant via localStorage.
 * Au clic d'activation : joue un chime test pour confirmer + débloquer l'AudioContext (gesture user).
 */
export function SoundToggle() {
  const { soundEnabled, toggleSound } = useNewOrderAlert();

  const onClick = () => {
    const next = !soundEnabled;
    toggleSound();
    if (next) {
      // gesture-initialized → AudioContext peut démarrer
      playOrderChime();
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={soundEnabled ? 'Désactiver le son' : 'Activer le son'}
      title={soundEnabled ? 'Son activé' : 'Son désactivé'}
      className="hidden sm:inline-flex"
    >
      {soundEnabled ? (
        <Volume2 className="h-5 w-5 text-verde" />
      ) : (
        <VolumeX className="h-5 w-5 text-grigio-400" />
      )}
    </Button>
  );
}
