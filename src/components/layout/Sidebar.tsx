import { NavLink, useLocation } from 'react-router-dom';
import { motion, LayoutGroup } from 'framer-motion';
import {
  LayoutGrid,
  Utensils,
  Users,
  Megaphone,
  ShieldAlert,
  Activity,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  Package,
  Categorie,
  Depenses,
  Delivry,
} from '@/lib/lucide-custom';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { getNavItemsForRole } from '@/config/rbac';

// 💎 Icônes mises à jour : Plus abstraites, géométriques et professionnelles
const ICONS = {
  dashboard: LayoutGrid,
  orders: Categorie,     // /icone_personaliser/categorie.png  (à déposer)
  menu: Utensils,
  stocks: Package,       // /icone_personaliser/Package.png   (boîtes 3D)
  expenses: Depenses,    // /icone_personaliser/depenses.png  (pièces + ↓ rouge ,  à déposer)
  users: Users,
  couriers: Delivry,
  notificationsAdmin: Megaphone,
  flags: ShieldAlert,
  audit: Activity,
  maintenance: Settings2,
} as const;

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed }: SidebarProps) {
  const { role } = useAuth();
  const location = useLocation();
  const visible = getNavItemsForRole(role);

  return (
      <aside
          className={cn(
              'flex h-full flex-col border-r border-grigio-200 bg-bianco transition-[width] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] select-none',
              collapsed ? 'w-[80px]' : 'w-64',
          )}
      >
        {/* Zone Logo ,  Hauteur fixe, sans distorsion */}
        <div className="flex h-16 items-center justify-center border-b border-grigio-100 px-4">
          <img
              src="/hubEats.svg"
              alt="HubEats"
              className={cn(
                  'object-contain transition-all duration-300 ease-out',
                  collapsed ? 'h-7 w-7' : 'h-9 w-auto',
              )}
          />
        </div>

        {/* Navigation Principale avec LayoutGroup pour synchroniser l'animation du sélecteur */}
        <LayoutGroup id="sidebar-nav">
          <nav className="flex-1 space-y-1 overflow-y-auto p-3 custom-scrollbar" aria-label="Navigation principale">
            {visible.map(({ to, labelKey, iconName }) => {
              const Icon = ICONS[iconName];
              if (!Icon) return null;

              // Détection stricte de l'état actif pour framer-motion
              const isActive = location.pathname === to;

              return (
                  <NavLink
                      key={to}
                      to={to}
                      title={collapsed ? t(labelKey) : undefined}
                      className={cn(
                          // gap réduit + padding plus serré pour laisser respirer l'icône
                          'group relative flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all duration-200 isolation-auto',
                          isActive
                              ? 'text-verde-dark'
                              : 'text-grigio-500 hover:bg-grigio-50/80 hover:text-nero',
                          collapsed && 'justify-center px-0 w-14 mx-auto',
                      )}
                  >
                    {/* 1. Fond actif fluide (Animé par le GPU via layoutId) */}
                    {isActive && (
                        <motion.span
                            layoutId="active-nav-bg"
                            className="absolute inset-0 bg-grigio-50/80 rounded-xl -z-10"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                    )}

                    {/* 2. Pilule d'ancrage latérale fluide */}
                    {isActive && (
                        <motion.span
                            layoutId="active-nav-indicator"
                            className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-verde"
                            style={{ left: collapsed ? '-6px' : '0px' }}
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                    )}

                    {/* 3. Icône PNG native ,  XL pour être bien lisible, pas de teinte (couleurs d'origine) */}
                    <Icon
                        className={cn(
                            'shrink-0 transition-transform duration-200 ease-out',
                            collapsed ? 'h-10 w-10' : 'h-9 w-9',
                            isActive && 'scale-110',
                        )}
                        aria-hidden
                    />

                    {/* 4. Libellé textuel */}
                    {!collapsed && (
                        <span
                            className={cn(
                                'truncate transition-colors duration-200',
                                isActive ? 'text-verde-dark' : 'text-grigio-500 group-hover:text-nero',
                            )}
                        >
                          {t(labelKey)}
                        </span>
                    )}
                  </NavLink>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Bouton de repli du menu */}
        {onToggleCollapsed && (
            <div className="p-3 border-t border-grigio-100">
              <button
                  type="button"
                  onClick={onToggleCollapsed}
                  className={cn(
                      'w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold tracking-wide uppercase text-grigio-400 transition-all duration-150 hover:bg-grigio-50 hover:text-nero',
                      collapsed && 'justify-center px-0 h-9 w-12 mx-auto',
                  )}
                  aria-label={collapsed ? 'Étendre le menu' : 'Réduire le menu'}
              >
                {collapsed ? (
                    <PanelLeftOpen className="h-6 w-6 shrink-0 transition-colors" aria-hidden />
                ) : (
                    <>
                      <PanelLeftClose className="h-6 w-6 shrink-0 transition-colors" aria-hidden />
                      <span>{t('common.collapse')}</span>
                    </>
                )}
              </button>
            </div>
        )}

        {/* Signature Visuelle Discrète */}
        <div className="px-6 py-4 flex justify-center border-t border-grigio-100 bg-grigio-50/30">
          <div className="flex gap-1.5 items-center opacity-30 tracking-tight transition-opacity hover:opacity-100 cursor-default">
            <span className="h-1.5 w-1.5 rounded-full bg-verde" />
            <span className="h-1.5 w-1.5 rounded-full bg-grigio-300" />
            <span className="h-1.5 w-1.5 rounded-full bg-rosso" />
          </div>
        </div>
      </aside>
  );
}
