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

/** Recherche inverse : depuis un numéro séquentiel, retrouve l'UUID associé. */
export function findUuidByOrderNumber(n: number): string | null {
  const state = readState();
  for (const [uuid, num] of Object.entries(state.map)) {
    if (num === n) return uuid;
  }
  return null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tente de comprendre une saisie utilisateur (UUID complet OU numéro séquentiel)
 * et retourne :
 *  - { kind: 'uuid', uuid } si c'est un UUID valide
 *  - { kind: 'number', n, uuid } si c'est un numéro séquentiel connu (n=42)
 *  - { kind: 'number', n, uuid: null } si numéro inconnu localement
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
