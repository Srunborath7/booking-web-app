import { httpClient } from '@/services/http/client';
import {
  clearSession,
  decodeJwt,
  getAccessToken,
  isExpired,
  saveSession,
  saveUser,
  userFromAccount,
  userFromToken,
} from '@/lib/session';
import type { AuthUser } from '@/types/auth.types';
import { ApiError } from '@/types/api.types';
import type {
  AuthAccount,
  LoginPayload,
  RegisterPayload,
  TokenResponse,
} from './type';

const AUTH_BASE = '/api/v1/auth';

export const authApi = {
  login: (payload: LoginPayload) =>
    httpClient.post<TokenResponse>(`${AUTH_BASE}/login`, payload),

  register: (payload: RegisterPayload) =>
    httpClient.post<AuthAccount>(`${AUTH_BASE}/`, payload),

  me: () => httpClient.get<AuthAccount>(`${AUTH_BASE}/me`),

  listAccounts: (params?: { skip?: number; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.skip !== undefined) search.set('skip', String(params.skip));
    if (params?.limit !== undefined) search.set('limit', String(params.limit));
    const qs = search.toString();
    return httpClient.get<AuthAccount[]>(`${AUTH_BASE}/${qs ? `?${qs}` : ''}`);
  },
};

/**
 * Persists the access token, fetches the authoritative user profile (including
 * role) from `/me`, and stores the user in localStorage so refreshes preserve state.
 */
export async function authenticateWithToken(accessToken: string): Promise<AuthUser> {
  saveSession(accessToken, '');

  try {
    const account = await authApi.me();
    const user = userFromAccount(account, accessToken);
    if (!user.role) {
      clearSession();
      throw new ApiError(403, 'MISSING_ROLE', 'Account does not have an assigned role.');
    }
    saveUser(user);
    return user;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      clearSession();
      throw err;
    }

    const fallbackUser = userFromToken(accessToken);
    if (fallbackUser?.role) {
      saveUser(fallbackUser);
      return fallbackUser;
    }

    clearSession();
    throw err;
  }
}

/**
 * Refreshes the stored user profile from `/me` when a valid token exists.
 */
export async function syncCurrentUser(): Promise<AuthUser | null> {
  const token = getAccessToken();
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload || isExpired(payload)) {
    clearSession();
    return null;
  }

  const account = await authApi.me();
  const user = userFromAccount(account, token);
  saveUser(user);
  return user;
}
