import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

const TZ = 'Africa/Casablanca';

/** Centimes backend → affichage MAD (ex. 17500 → "175,00 DH"). */
export function formatPrice(cents: number, currency = 'MAD'): string {
  const value = cents / 100;
  if (currency === 'MAD') {
    return `${value.toLocaleString('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`;
  }
  return value.toLocaleString('fr-MA', { style: 'currency', currency });
}

export function formatDate(iso: string): string {
  return formatInTimeZone(new Date(iso), TZ, "d MMMM yyyy 'à' HH:mm", { locale: fr });
}

export function formatRelativeOrAbsolute(iso: string): string {
  const date = new Date(iso);
  const hours = (Date.now() - date.getTime()) / (1000 * 60 * 60);
  if (hours < 24) {
    return formatDistanceToNow(date, { addSuffix: true, locale: fr });
  }
  return formatDate(iso);
}

export function formatShortDate(iso: string): string {
  return format(new Date(iso), 'dd MMM yyyy', { locale: fr });
}
