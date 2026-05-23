import { Moon, Sun } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';

/**
 * Toggle thème light / dark (persiste dans localStorage, suit aussi le système au boot).
 * Pas d'animation gratuite : juste un swap d'icône avec transition opacity.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={isDark ? 'Mode clair' : 'Mode sombre'}
      className="hidden sm:inline-flex"
    >
      {isDark ? (
        <Sun className="h-5 w-5 text-warning-dark dark:text-warning" aria-hidden />
      ) : (
        <Moon className="h-5 w-5 text-grigio-500" aria-hidden />
      )}
    </Button>
  );
}
