import { useEffect, useRef, useState } from 'react';
import { Languages, Check } from '@/lib/lucide-custom';
import { LOCALES, useLocaleStore, type Locale } from '@/i18n';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

/**
 * Switcher de langue (FR / EN / AR).
 * - Bouton icône `Languages` dans le Topbar
 * - Popover avec la liste des locales et marqueur ✓ sur la locale active
 * - Sélection : persiste dans localStorage + applique `lang` et `dir` sur <html>
 */
export function LocaleSwitcher() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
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

  const current = LOCALES.find((l) => l.value === locale) ?? LOCALES[0];

  const handlePick = (next: Locale) => {
    setLocale(next);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        aria-label="Changer de langue"
        title={`Langue : ${current.nativeLabel}`}
        aria-expanded={open}
        className="relative hidden sm:inline-flex"
      >
        <Languages className="h-5 w-5 text-grigio-500" aria-hidden />
        <span className="absolute -bottom-0.5 -right-0.5 rounded-md bg-verde px-1 py-px text-[8px] font-bold uppercase leading-none text-bianco">
          {locale}
        </span>
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-grigio-200 bg-bianco py-1 shadow-xl dark:border-[hsl(var(--border))] dark:bg-[hsl(220_16%_15%)]"
        >
          {LOCALES.map((opt) => {
            const isActive = opt.value === locale;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handlePick(opt.value)}
                role="menuitemradio"
                aria-checked={isActive}
                className={cn(
                  'flex w-full items-center justify-between px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-verde-light/60 text-verde-dark font-semibold dark:bg-verde/15'
                    : 'text-nero hover:bg-grigio-50 dark:text-[hsl(var(--foreground))] dark:hover:bg-[hsl(220_16%_18%)]',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-grigio-400">
                    {opt.value}
                  </span>
                  <span>{opt.nativeLabel}</span>
                </span>
                {isActive && <Check className="h-4 w-4 text-verde" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
