import { apiGet, apiPost } from '@/api/client';
import { mapUserFromApi, type AuthResponse, type AuthUser } from '@/api/types';

/** Login — le formulaire envoie `userEmail`, mappé vers `email` pour le backend. */
export async function login(userEmail: string, password: string): Promise<{
  tokens: { accessToken: string; refreshToken: string };
  user: AuthUser;
}> {
  const data = await apiPost<AuthResponse>('/api/v1/auth/login', {
    email: userEmail,
    password,
  });
  return {
    tokens: {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    },
    user: mapUserFromApi(data.user),
  };
}

export async function logout(refreshToken: string): Promise<void> {
  await apiPost('/api/v1/auth/logout', { refreshToken });
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const data = await apiGet<import('@/api/types').UserApiResponse>('/api/v1/users/me');
  return mapUserFromApi(data);
}

/**
 * Forgot password — déclenche l'envoi d'un mail de reset (back : 204 systématique,
 * anti-énumération de comptes). Côté front on affiche toujours le même message.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await apiPost('/api/v1/auth/forgot-password', { email });
}

/**
 * Reset password — applique le nouveau mot de passe.
 * Le back révoque automatiquement TOUTES les sessions actives de l'utilisateur.
 */
export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await apiPost('/api/v1/auth/reset-password', { token, newPassword });
}

/**
 * Login Google — échange un ID Token Google contre un couple de tokens HubEats.
 * Le back vérifie la signature Google et lie / crée le compte côté DB.
 */
export async function loginWithGoogle(idToken: string): Promise<{
  tokens: { accessToken: string; refreshToken: string };
  user: AuthUser;
}> {
  const data = await apiPost<AuthResponse>('/api/v1/auth/google', { idToken });
  return {
    tokens: {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    },
    user: mapUserFromApi(data.user),
  };
}
