/**
 * Numérotation lisible des commandes.
 *
 * Source de vérité : `orderNumber` fourni par le back (champ V6 ordering)
 * — partagé avec l'app mobile, donc le N°0042 affiché ici est exactement
 * celui que voit le client / le livreur.
 *
 * Fallback historique : pour les commandes qui n'ont pas (encore) de
 * `orderNumber` (cache front pré-V6, simulation démo, etc.) on continue
 * à allouer un compteur local persisté en localStorage. Ce mapping sert
 * aussi de cache UUID↔numéro pour la recherche par N° (parseOrderInput).
 */

const STORAGE_KEY = 'orders.numbering';
const PADDING = 4;

interface NumberingState {
  /** Compteur monotone pour le fallback local. */
  nextNumber: number;
  /** Mapping UUID → numéro (vient du back si dispo, sinon local). */
  map: Record<string, number>;
}

interface OrderNumberInput {
  id: string;
  orderNumber?: number | null;
}

function readState(): NumberingState {
  if (typeof window === 'undefined') {
    return { nextNumber: 1, map: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { nextNumber: 1, map: {} };
    const parsed = JSON.parse(raw) as Partial<NumberingState>;
    return {
      nextNumber: typeof parsed.nextNumber === 'number' ? parsed.nextNumber : 1,
      map: parsed.map && typeof parsed.map === 'object' ? parsed.map : {},
    };
  } catch {
    return { nextNumber: 1, map: {} };
  }
}

function writeState(state: NumberingState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** Mémorise un mapping UUID→numéro (utile pour la recherche par N°). */
function rememberMapping(uuid: string, n: number): void {
  const state = readState();
  if (state.map[uuid] === n) return;
  state.map[uuid] = n;
  writeState(state);
}

/** Retourne le numéro lisible d'une commande. Préfère celui du back. */
export function getOrderNumber(order: OrderNumberInput): number {
  if (typeof order.orderNumber === 'number' && order.orderNumber > 0) {
    rememberMapping(order.id, order.orderNumber);
    return order.orderNumber;
  }
  // Fallback : compteur local.
  const state = readState();
  if (state.map[order.id] != null) return state.map[order.id];
  const n = state.nextNumber;
  state.map[order.id] = n;
  state.nextNumber = n + 1;
  writeState(state);
  return n;
}

/** Format affichable : N°0042. */
export function formatOrderNumber(order: OrderNumberInput): string {
  const n = getOrderNumber(order);
  return `N°${String(n).padStart(PADDING, '0')}`;
}

/** Réinitialise le compteur local (utile si l'admin veut repartir à 1). */
export function resetOrderNumbering(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Recherche inverse : depuis un numéro, retrouve l'UUID associé. */
export function findUuidByOrderNumber(n: number): string | null {
  const state = readState();
  for (const [uuid, num] of Object.entries(state.map)) {
    if (num === n) return uuid;
  }
  return null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tente de comprendre une saisie utilisateur (UUID complet OU numéro)
 * et retourne :
 *  - { kind: 'uuid', uuid } si c'est un UUID valide
 *  - { kind: 'number', n, uuid } si le numéro est connu en cache local
 *  - { kind: 'number', n, uuid: null } si numéro non connu (l'appelant
 *    doit faire la résolution serveur via un endpoint dédié)
 *  - { kind: 'unknown' } si format incompris
 *
 * Accepte les formats : `42`, `N°42`, `n°42`, `#42`, `0042`, `N°0042`, UUID.
 */
export type ParsedOrderInput =
  | { kind: 'uuid'; uuid: string }
  | { kind: 'number'; n: number; uuid: string | null }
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
      return { kind: 'number', n, uuid: findUuidByOrderNumber(n) };
    }
  }

  return { kind: 'unknown' };
}
