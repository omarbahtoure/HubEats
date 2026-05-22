/**
 * Numérotation séquentielle locale des commandes.
 * Le back ne fournit pas d'orderNumber lisible (juste un UUID), donc on attribue
 * un compteur incrémental côté front, persistant via localStorage.
 *
 * Si l'UUID a déjà été vu → on retourne son numéro mémorisé.
 * Sinon → on incrémente le compteur global et on associe.
 *
 * Limitation : le numéro est propre à chaque navigateur (pas partagé entre devices).
 */

const STORAGE_KEY = 'orders.numbering';
const PADDING = 4;

interface NumberingState {
  /** Compteur monotone. */
  nextNumber: number;
  /** Mapping UUID → numéro attribué. */
  map: Record<string, number>;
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

/** Retourne (et alloue si nécessaire) le numéro séquentiel d'une commande. */
export function getOrderNumber(uuid: string): number {
  const state = readState();
  if (state.map[uuid] != null) return state.map[uuid];
  const n = state.nextNumber;
  state.map[uuid] = n;
  state.nextNumber = n + 1;
  writeState(state);
  return n;
}

/** Format affichable : N°0042. */
export function formatOrderNumber(uuid: string): string {
  const n = getOrderNumber(uuid);
  return `N°${String(n).padStart(PADDING, '0')}`;
}

/** Réinitialise le compteur (utile si l'admin veut repartir à 1). */
export function resetOrderNumbering(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
