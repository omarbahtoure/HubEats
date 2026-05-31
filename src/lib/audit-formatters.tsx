import { CheckCircle2, MinusCircle, ShieldAlert, ShieldCheck, UserCog, UserX, Trash2, Plus, ArrowRight } from '@/lib/lucide-custom';
import type { ReactNode } from 'react';
import type { AuditLogResponse } from '@/api/types';
import { t } from '@/i18n';

type Diff = Record<string, unknown> | null | undefined;

function asBool(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return null;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return null;
}

/**
 * Rend une description **humaine et compacte** du changement, plutôt
 * que du JSON brut tronqué.
 *
 * Exemples :
 *  - "Activé" / "Désactivé" pour un flag
 *  - "ADMIN → SUPER_ADMIN" pour un rôle
 *  - "Compte activé" pour un toggle enabled
 *  - "Supprimé" pour les actions de delete
 */
export function renderAuditChange(entry: AuditLogResponse): ReactNode {
  const { action } = entry;
  const oldV: Diff = entry.oldValue;
  const newV: Diff = entry.newValue;

  switch (action) {
    case 'FLAG_UPDATED': {
      const oldEnabled = asBool(oldV?.enabled);
      const newEnabled = asBool(newV?.enabled);
      if (oldEnabled !== null && newEnabled !== null && oldEnabled !== newEnabled) {
        return newEnabled ? (
          <Chip tone="success" icon={CheckCircle2}>Activé</Chip>
        ) : (
          <Chip tone="danger" icon={MinusCircle}>Désactivé</Chip>
        );
      }
      // Sinon : métadonnées (description, etc.) ,  affiche un récap court
      return <Chip tone="info">Métadonnées modifiées</Chip>;
    }

    case 'FLAG_CREATED': {
      const initEnabled = asBool(newV?.enabled);
      return (
        <Chip tone="success" icon={Plus}>
          Créé {initEnabled !== null ? `(${initEnabled ? 'ON' : 'OFF'})` : ''}
        </Chip>
      );
    }

    case 'FLAG_DELETED':
    case 'STOCK_DELETED':
    case 'EXPENSE_DELETED':
    case 'MENU_ITEM_DELETED':
      return <Chip tone="danger" icon={Trash2}>Supprimé</Chip>;

    case 'USER_ROLE_CHANGED': {
      const oldRole = asString(oldV?.role);
      const newRole = asString(newV?.role);
      if (oldRole && newRole) {
        return (
          <span className="inline-flex items-center gap-1.5 text-sm">
            <UserCog className="h-3.5 w-3.5 text-grigio-500" aria-hidden />
            <span className="rounded-md bg-grigio-100 px-1.5 py-0.5 font-mono text-[11px] text-grigio-700">
              {oldRole}
            </span>
            <ArrowRight className="h-3 w-3 text-grigio-400" aria-hidden />
            <span className="rounded-md bg-verde-light px-1.5 py-0.5 font-mono text-[11px] font-semibold text-verde-dark">
              {newRole}
            </span>
          </span>
        );
      }
      return <Chip tone="info" icon={UserCog}>Rôle modifié</Chip>;
    }

    case 'USER_ENABLED_CHANGED': {
      const newEnabled = asBool(newV?.enabled);
      if (newEnabled === true) {
        return <Chip tone="success" icon={CheckCircle2}>Compte activé</Chip>;
      }
      if (newEnabled === false) {
        return <Chip tone="danger" icon={UserX}>Compte désactivé</Chip>;
      }
      return <Chip tone="info">Statut compte modifié</Chip>;
    }

    case 'MAINTENANCE_ENABLED':
      return <Chip tone="warning" icon={ShieldAlert}>Mode maintenance activé</Chip>;
    case 'MAINTENANCE_DISABLED':
      return <Chip tone="success" icon={ShieldCheck}>Service rétabli</Chip>;

    default:
      return <span className="text-xs text-grigio-400">, </span>;
  }
}

/** Petit chip coloré pour les changements. Pas d'animation. */
function Chip({
  children,
  tone,
  icon: Icon,
}: {
  children: ReactNode;
  tone: 'success' | 'danger' | 'warning' | 'info';
  icon?: typeof CheckCircle2;
}) {
  const cls =
    tone === 'success'
      ? 'bg-verde-light text-verde-dark'
      : tone === 'danger'
        ? 'bg-rosso-light text-rosso-dark'
        : tone === 'warning'
          ? 'bg-warning-light text-warning-dark'
          : 'bg-info-light text-info-dark';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {Icon && <Icon className="h-3 w-3" aria-hidden />}
      {children}
    </span>
  );
}

/** Pretty-print JSON pour l'affichage détaillé en dialog. */
export function prettyJson(value: Record<string, unknown> | null | undefined): string {
  if (!value) return ', ';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/** Label humain pour une action d'audit (utilise i18n avec fallback). */
export function auditActionLabel(action: string): string {
  return t(`audit.actionLabel.${action}` as never, action);
}

/** Classe Tailwind d'accent badge selon l'action. */
export function auditActionAccent(action: string): string {
  if (action.endsWith('_DELETED')) return 'bg-rosso-light text-rosso-dark';
  if (action.endsWith('_CREATED')) return 'bg-verde-light text-verde-dark';
  if (action.includes('MAINTENANCE')) return 'bg-warning-light text-warning-dark';
  return 'bg-info-light text-info-dark';
}
