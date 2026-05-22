/** URLs API-jamais hardcodées ; lues depuis Vite env. */
export const API_BASE = import.meta.env.VITE_API_BASE as string;
export const WS_BASE = import.meta.env.VITE_WS_BASE as string;

if (!API_BASE || !WS_BASE) {
  throw new Error(
    'VITE_API_BASE et VITE_WS_BASE doivent être définis (.env.development / .env.production)',
  );
}
