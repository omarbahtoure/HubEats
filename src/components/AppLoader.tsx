import { motion } from 'framer-motion';

interface AppLoaderProps {
  message?: string;
  /** Si true, plein écran (z-50). Sinon centré dans son container. */
  fullscreen?: boolean;
}

/**
 * Splash de chargement aux couleurs du drapeau italien (vert / blanc / rouge).
 * - Trois bandes animées qui se remplissent en séquence
 * - Logo HubEats centré
 * - Message contextuel optionnel
 */
export function AppLoader({ message = 'Chargement…', fullscreen = false }: AppLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-bianco'
          : 'flex min-h-[60vh] items-center justify-center'
      }
    >
      <div className="flex w-full max-w-sm flex-col items-center px-6">
        {/* Logo avec animation pulse */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <motion.img
            src="/hubEats.svg"
            alt="HubEats"
            className="h-24 w-auto"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>

        {/* Wordmark */}
        <h1 className="mb-6 font-display text-2xl font-bold tracking-tight">
          <span className="text-verde">Hub</span>
          <span className="text-rosso">Eats</span>
        </h1>

        {/* Barre tricolore animée */}
        <div className="flex w-full max-w-[220px] gap-1 overflow-hidden rounded-full">
          <motion.div
            className="h-1.5 flex-1 rounded-full bg-verde"
            initial={{ scaleX: 0, originX: 0 }}
            animate={{ scaleX: [0, 1, 1, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, times: [0, 0.33, 0.66, 1] }}
          />
          <motion.div
            className="h-1.5 flex-1 rounded-full bg-grigio-200"
            initial={{ scaleX: 0, originX: 0 }}
            animate={{ scaleX: [0, 0, 1, 1, 0] }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              times: [0, 0.2, 0.5, 0.8, 1],
              delay: 0.15,
            }}
          />
          <motion.div
            className="h-1.5 flex-1 rounded-full bg-rosso"
            initial={{ scaleX: 0, originX: 0 }}
            animate={{ scaleX: [0, 0, 0, 1, 0] }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              times: [0, 0.33, 0.66, 0.9, 1],
              delay: 0.3,
            }}
          />
        </div>

        <p className="mt-5 text-sm font-medium text-grigio-500">{message}</p>
      </div>
    </div>
  );
}
