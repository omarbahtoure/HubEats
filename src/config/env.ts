/** URLs API ,  jamais hardcodées ; lues depuis Vite env. */
export const API_BASE = import.meta.env.VITE_API_BASE as string;
export const WS_BASE = import.meta.env.VITE_WS_BASE as string;

/**
 * Client OAuth Google (format `xxx.apps.googleusercontent.com`).
 * Optionnel : vide ⇒ le bouton "Continuer avec Google" est désactivé sur la
 * page Login (UX préventive ,  sinon le back renverrait 503).
 */
export const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '';

export const IS_GOOGLE_LOGIN_ENABLED = GOOGLE_CLIENT_ID.length > 0;

if (!API_BASE || !WS_BASE) {
  throw new Error(
    'VITE_API_BASE et VITE_WS_BASE doivent être définis (.env.development / .env.production)',
  );
}
