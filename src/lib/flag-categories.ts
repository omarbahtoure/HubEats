import { t } from '@/i18n';

/**
 * Catégorise un feature flag selon son préfixe (avant le 1er point).
 * Permet de grouper la page admin par domaine fonctionnel.
 */

export type FlagCategoryKey =
  | 'restaurant'
  | 'ordering'
  | 'payment'
  | 'delivery'
  | 'auth'
  | 'catalog'
  | 'notification'
  | 'mobile'
  | 'web'
  | 'maintenance'
  | 'other';

const PREFIX_TO_CATEGORY: Record<string, FlagCategoryKey> = {
  restaurant: 'restaurant',
  ordering: 'ordering',
  payment: 'payment',
  delivery: 'delivery',
  auth: 'auth',
  catalog: 'catalog',
  notification: 'notification',
  mobile: 'mobile',
  web: 'web',
  maintenance: 'maintenance',
};

const CATEGORY_LABEL_KEY: Record<FlagCategoryKey, string> = {
  restaurant: 'flags.categoryRestaurant',
  ordering: 'flags.categoryOrdering',
  payment: 'flags.categoryPayment',
  delivery: 'flags.categoryDelivery',
  auth: 'flags.categoryAuth',
  catalog: 'flags.categoryCatalog',
  notification: 'flags.categoryNotification',
  mobile: 'flags.categoryMobile',
  web: 'flags.categoryWeb',
  maintenance: 'flags.categoryMaintenance',
  other: 'flags.categoryOther',
};

/** Ordre d'affichage des catégories dans la page admin. */
export const CATEGORY_ORDER: FlagCategoryKey[] = [
  'restaurant',
  'ordering',
  'payment',
  'delivery',
  'catalog',
  'auth',
  'notification',
  'mobile',
  'web',
  'maintenance',
  'other',
];

export function categoryOf(flagName: string): FlagCategoryKey {
  const prefix = flagName.split('.')[0]?.toLowerCase() ?? '';
  return PREFIX_TO_CATEGORY[prefix] ?? 'other';
}

export function categoryLabel(category: FlagCategoryKey): string {
  return t(CATEGORY_LABEL_KEY[category]);
}
