import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Package,
  Receipt,
  Users,
  Flag,
  ScrollText,
  Wrench,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { getNavItemsForRole } from '@/config/rbac';

const ICONS = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  menu: UtensilsCrossed,
  stocks: Package,
  expenses: Receipt,
  users: Users,
  flags: Flag,
  audit: ScrollText,
  maintenance: Wrench,
} as const;

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed }: SidebarProps) {
  const { role } = useAuth();
  const visible = getNavItemsForRole(role);

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-grigio-200 bg-bianco transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className="flex h-20 items-center justify-center border-b border-grigio-200 px-3">
        <img
          src="/hubEats.svg"
          alt="HubEats"
          title="HubEats"
          className={cn(
            'object-contain transition-all duration-200',
            collapsed ? 'h-10 w-10' : 'h-14 w-auto',
          )}
        />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navigation principale">
        {visible.map(({ to, labelKey, iconName }) => {
          const Icon = ICONS[iconName];
          return (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? t(labelKey) : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-verde-light text-verde-dark'
                    : 'text-grigio-600 hover:bg-grigio-100 hover:text-nero',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn('h-5 w-5 shrink-0', isActive && 'text-verde')}
                    aria-hidden
                  />
                  {!collapsed && <span>{t(labelKey)}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {onToggleCollapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          className={cn(
            'flex items-center gap-2 border-t border-grigio-200 px-3 py-2.5 text-xs font-medium text-grigio-500 transition-colors hover:bg-grigio-100 hover:text-nero',
            collapsed && 'justify-center',
          )}
          aria-label={collapsed ? 'Étendre le menu' : 'Réduire le menu'}
          title={collapsed ? 'Étendre' : 'Réduire'}
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" aria-hidden />
          ) : (
            <>
              <ChevronsLeft className="h-4 w-4" aria-hidden />
              <span>Réduire</span>
            </>
          )}
        </button>
      )}

      <div className="border-t border-grigio-200 p-3">
        <div
          className="h-1 rounded-full bg-gradient-to-r from-verde via-bianco to-rosso opacity-80"
          title="Italian Touch"
        />
      </div>
    </aside>
  );
}
