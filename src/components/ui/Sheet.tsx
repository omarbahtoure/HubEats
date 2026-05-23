import { motion, AnimatePresence } from 'framer-motion';
import { X } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function Sheet({ open, onClose, title, children, className }: SheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            className="absolute inset-0 bg-nero/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-modal
            aria-labelledby="sheet-title"
            className={cn(
              'relative z-10 flex h-full w-full max-w-lg flex-col border-l border-grigio-200 bg-bianco shadow-xl',
              className,
            )}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          >
            <div className="flex items-center justify-between border-b border-grigio-200 px-6 py-4">
              <h2 id="sheet-title" className="text-lg font-semibold text-nero">
                {title}
              </h2>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
