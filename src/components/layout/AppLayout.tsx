import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ContentMaintenanceGuard } from '@/components/maintenance/ContentMaintenanceGuard';
import { useAuth } from '@/hooks/useAuth';
import { useAdminFeed } from '@/hooks/useAdminFeed';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useNewOrderAlert } from '@/hooks/useNewOrderAlert';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    'ui.sidebarCollapsed',
    false,
    (v): v is boolean => typeof v === 'boolean',
  );
  const { logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const { status: wsStatus } = useAdminFeed(isAuthenticated);
  // Branche le bip "nouvelle commande" globalement (jouera selon toggle Topbar)
  useNewOrderAlert();

  // Ferme le drawer mobile à chaque navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-bianco-soft">
      <div className="hidden lg:flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
        />
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              className="absolute inset-0 bg-nero/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <motion.aside
              className="relative z-50 h-full"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            >
              <Sidebar />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onMenuClick={() => setMobileOpen(true)}
          onLogout={() => void logout()}
          wsStatus={wsStatus}
        />
        <motion.main
          key={location.pathname}
          className="flex-1 overflow-y-auto p-4 lg:p-6"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="mx-auto max-w-7xl">
            <ContentMaintenanceGuard>
              <Outlet />
            </ContentMaintenanceGuard>
          </div>
        </motion.main>
      </div>
    </div>
  );
}
