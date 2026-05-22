import { apiGet, apiPost } from '@/api/client';
import { mapUserFromApi, type AuthResponse, type AuthUser } from '@/api/types';

/** Login-le formulaire envoie `userEmail`, mappé vers `email` pour le backend. */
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
