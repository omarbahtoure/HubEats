import { motion } from 'framer-motion';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-bianco-soft">
      {/* Panneau gauche desktop : logo centré verticalement sur fond italien */}
      <div className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-verde via-verde-dark to-nero p-12 text-bianco lg:flex">
        {/* Bandes drapeau italien en arrière-plan, subtiles */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-verde opacity-10" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-rosso opacity-10" aria-hidden />

        <motion.div
          className="flex flex-col items-center text-center"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <img
            src="/hubEats.svg"
            alt="HubEats"
            className="mb-6 h-40 w-auto drop-shadow-2xl"
          />
          <h1 className="font-display text-3xl font-bold tracking-tight">
            <span className="text-bianco">Hub</span>
            <span className="text-rosso-light">Eats</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-verde-light/90">
            Back-office-gestion menu, commandes, stocks et pilotage en temps réel.
          </p>
        </motion.div>

        <p className="absolute bottom-8 text-xs text-verde-light/70">
          Italian Touch Design System
        </p>
      </div>

      {/* Panneau droit : formulaire centré */}
      <div className="flex flex-1 items-center justify-center p-6">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Logo visible aussi en mobile (panneau gauche caché) */}
          <div className="mb-6 flex flex-col items-center lg:hidden">
            <img src="/hubEats.svg" alt="HubEats" className="h-20 w-auto" />
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
