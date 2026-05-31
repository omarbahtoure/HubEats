/**
 * Numérotation lisible des commandes.
 *
 * Source UNIQUE de vérité : `orderNumber` fourni par le back (champ V6
 * ordering, séquence serveur `order_number_seq`) ,  partagé avec les apps
 * mobiles, donc le `N°0042` affiché ici est exactement celui que voit le
 * client / le livreur / le back-office.
 *
 * ⚠️ Aucun compteur local : si le back ne fournit pas (encore) le numéro
 * on affiche `N°, ` plutôt que d'en inventer un. Plus de `localStorage`.
 */

const PADDING = 4;

interface OrderNumberInput {
  id: string;
  orderNumber?: number | null;
}

/** Numéro serveur d'une commande, ou `null` si le back ne l'a pas fourni. */
export function getOrderNumber(order: OrderNumberInput): number | null {
  return typeof order.orderNumber === 'number' && order.orderNumber > 0
    ? order.orderNumber
    : null;
}

/** Format affichable : `N°0042`, ou `N°, ` si le numéro serveur est absent. */
export function formatOrderNumber(order: OrderNumberInput): string {
  const n = getOrderNumber(order);
  return n == null ? 'N°, ' : `N°${String(n).padStart(PADDING, '0')}`;
}

/**
 * Résolution inverse `N° → UUID`, faite EN MÉMOIRE sur la liste déjà
 * chargée (plus de cache `localStorage`). Renvoie `null` si la commande
 * n'est pas dans la liste courante ,  l'appelant invite alors à saisir
 * l'UUID complet (le back n'expose pas d'endpoint `numéro → UUID`).
 */
export function findUuidByOrderNumber(
  n: number,
  orders: readonly OrderNumberInput[],
): string | null {
  const match = orders.find((o) => getOrderNumber(o) === n);
  return match ? match.id : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tente de comprendre une saisie utilisateur (UUID complet OU numéro)
 * et retourne :
 *  - { kind: 'uuid', uuid } si c'est un UUID valide
 *  - { kind: 'number', n } si c'est un numéro (la résolution vers l'UUID
 *    est à la charge de l'appelant via `findUuidByOrderNumber(n, orders)`)
 *  - { kind: 'unknown' } si format incompris
 *
 * Accepte les formats : `42`, `N°42`, `n°42`, `#42`, `0042`, `N°0042`, UUID.
 */
export type ParsedOrderInput =
  | { kind: 'uuid'; uuid: string }
  | { kind: 'number'; n: number }
  | { kind: 'unknown' };

export function parseOrderInput(raw: string): ParsedOrderInput {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'unknown' };

  if (UUID_RE.test(trimmed)) {
    return { kind: 'uuid', uuid: trimmed.toLowerCase() };
  }

  // N°42, n°42, #42, 0042, 42
  const numMatch = trimmed.match(/^(?:n°|N°|#)?\s*0*(\d+)$/i);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    if (Number.isFinite(n) && n > 0) {
      return { kind: 'number', n };
    }
  }

  return { kind: 'unknown' };
}
