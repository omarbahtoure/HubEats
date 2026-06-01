import { useEffect, useRef } from 'react';
import { GOOGLE_CLIENT_ID, IS_GOOGLE_LOGIN_ENABLED } from '@/config/env';

/**
 * Hook qui charge le SDK Google Identity Services (GSI) et rend le bouton
 * officiel "Sign In with Google" dans le `<div>` fourni.
 *
 * Usage :
 *   const ref = useRef<HTMLDivElement>(null);
 *   useGoogleSignIn(ref, async (idToken) => { ... });
 *
 *   return <div ref={ref} />;
 *
 * Si `VITE_GOOGLE_CLIENT_ID` est vide, le hook est un no-op (le composant
 * appelant doit en plus masquer le bouton ,  voir `IS_GOOGLE_LOGIN_ENABLED`).
 */
const GSI_SCRIPT_ID = 'google-identity-services-script';
const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface GsiCredentialResponse {
  credential: string;
  select_by?: string;
}

// Typage minimal de window.google
declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: GsiCredentialResponse) => void;
            ux_mode?: 'popup' | 'redirect';
            auto_select?: boolean;
            itp_support?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
              width?: number | string;
              locale?: string;
            },
          ) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

function loadGsiScript(): Promise<void> {
  if (document.getElementById(GSI_SCRIPT_ID)) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.id = GSI_SCRIPT_ID;
    s.src = GSI_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Impossible de charger Google Identity Services'));
    document.head.appendChild(s);
  });
}

/**
 * Module-level flag : on n'initialise google.accounts.id qu'UNE seule fois
 * par session (React StrictMode en dev fait tourner useEffect 2× → sinon
 * GSI gueule "initialize() called multiple times").
 */
let gsiInitialized = false;
// Référence dynamique vers la dernière callback déclarée (pour qu'un nouveau
// mount puisse "rebrancher" sa propre callback sans réinitialiser GSI).
let currentCredentialHandler: ((idToken: string) => void) | null = null;

export function useGoogleSignIn(
  containerRef: React.RefObject<HTMLDivElement | null>,
  onCredential: (idToken: string) => void | Promise<void>,
  options?: { text?: 'continue_with' | 'signin_with'; width?: number },
) {
  // On garde la dernière callback dans une ref pour éviter de réinitialiser
  // GSI à chaque rerender du parent.
  const cbRef = useRef(onCredential);
  cbRef.current = onCredential;

  useEffect(() => {
    if (!IS_GOOGLE_LOGIN_ENABLED) return;
    if (!containerRef.current) return;

    let cancelled = false;
    const parent = containerRef.current;

    // On enregistre la callback courante (la fabrique de bouton n'aura qu'à
    // déléguer vers `currentCredentialHandler` à chaque trigger).
    currentCredentialHandler = (idToken) => {
      void cbRef.current(idToken);
    };

    loadGsiScript()
      .then(() => {
        if (cancelled) return;
        const gid = window.google?.accounts?.id;
        if (!gid) return;

        // Init UNE seule fois par session
        if (!gsiInitialized) {
          gid.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (resp) => {
              if (resp?.credential && currentCredentialHandler) {
                currentCredentialHandler(resp.credential);
              }
            },
            ux_mode: 'popup',
            auto_select: false,
            itp_support: true,
          });
          gsiInitialized = true;
        }

        // En revanche, on re-rend le bouton à chaque mount (sinon le DOM
        // perdrait le bouton lors d'un rerender React).
        parent.innerHTML = '';
        gid.renderButton(parent, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: options?.text ?? 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: options?.width ?? 320,
        });
      })
      .catch((err) => {
        // Si GSI ne charge pas (offline / bloqué), on laisse simplement le
        // conteneur vide. Le user pourra utiliser le login email/password.
        console.warn('[GSI] init failed', err);
      });

    return () => {
      cancelled = true;
    };
  }, [containerRef, options?.text, options?.width]);
}
