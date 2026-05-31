import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';

interface AlertDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  className?: string;
}

/**
 * AlertDialog ,  modal de confirmation alignée sur le design system Italian Touch.
 * Remplace `window.confirm()` qui n'est pas accessible ni stylé.
 */
export function AlertDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  loading,
  className,
}: AlertDialogProps) {
  const accentClasses =
    variant === 'danger'
      ? 'bg-rosso-light text-rosso'
      : 'bg-verde-light text-verde';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0 bg-nero/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={loading ? undefined : onClose}
            aria-hidden
          />
          <motion.div
            role="alertdialog"
            aria-modal
            aria-labelledby="alert-dialog-title"
            aria-describedby={description ? 'alert-dialog-desc' : undefined}
            className={cn(
              'relative z-10 w-full max-w-md rounded-2xl border border-grigio-200 bg-bianco p-6 shadow-xl',
              className,
            )}
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', damping: 22, stiffness: 320 }}
          >
            <div className="flex items-start gap-4">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  accentClasses,
                )}
              >
                <AlertTriangle className="h-5 w-5" aria-hidden />
              </div>
              <div className="flex-1">
                <h2
                  id="alert-dialog-title"
                  className="font-display text-lg font-semibold text-nero"
                >
                  {title}
                </h2>
                {description && (
                  <p id="alert-dialog-desc" className="mt-1.5 text-sm text-grigio-500">
                    {description}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose} disabled={loading}>
                {cancelLabel ?? t('common.cancel')}
              </Button>
              <Button
                variant={variant === 'danger' ? 'destructive' : 'primary'}
                onClick={onConfirm}
                loading={loading}
              >
                {confirmLabel ?? 'Confirmer'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
