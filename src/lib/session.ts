'use client';

import type { AuthAccount } from '@/services/auth/type';
import type { AuthUser } from '@/types/auth.types';

/**
 * Client-side session handling.
 * Tokens and user profile live in localStorage so page refreshes preserve auth
 * state; a lightweight `auth-token` cookie is mirrored for edge/middleware checks.
 */
const ACCESS_KEY = 'fp_access_token';
const REFRESH_KEY = 'fp_refresh_token';
const TENANT_CODE_KEY = 'fp_tenant_code';
const USER_KEY = 'fp_user';
const COOKIE_NAME = 'auth-token';
const COOKIE_PRESENCE_VALUE = '1';

export const USER_UPDATED_EVENT = 'fp:user-updated';

export interface JwtPayload {
  sub: string;
  username?: string;
  email?: string;
  role?: string;
  role_id?: number;
  permissions?: string[];
  full_name?: string;
  tenant_code?: string;
  exp?: number;
}

function base64UrlDecode(str: string): string {
  let output = str.replace(/-/g, '+').replace(/_/g, '/');
  switch (output.length % 4) {
    case 0:
      break;
    case 2:
      output += '==';
      break;
    case 3:
      output += '=';
      break;
    default:
      throw new Error('Illegal base64url string!');
  }
  try {
    return decodeURIComponent(
      atob(output)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch {
    return atob(output);
  }
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const jsonStr = base64UrlDecode(parts[1]);
    return JSON.parse(jsonStr) as JwtPayload;
  } catch {
    return null;
  }
}

export function isExpired(payload: JwtPayload | null): boolean {
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function getTenantCode(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TENANT_CODE_KEY);
}

export function setTenantCode(tenantCode: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  if (tenantCode) localStorage.setItem(TENANT_CODE_KEY, tenantCode);
  else localStorage.removeItem(TENANT_CODE_KEY);
}

export function saveSession(accessToken: string, refreshToken: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_KEY, refreshToken);
  }
  document.cookie = `${COOKIE_NAME}=${COOKIE_PRESENCE_VALUE}; path=/; max-age=604800; SameSite=Lax`;
}

export function saveUser(user: AuthUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent(USER_UPDATED_EVENT));
}

export function getStoredUserRaw(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(USER_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = getStoredUserRaw();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(TENANT_CODE_KEY);
  localStorage.removeItem(USER_KEY);
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  window.dispatchEvent(new CustomEvent(USER_UPDATED_EVENT));
}

export const SESSION_ENDED_EVENT = 'fp:session-ended';
const SESSION_ENDED_MESSAGE_KEY = 'fp_session_ended_message';

export function endSession(message?: string): void {
  if (typeof window === 'undefined') return;
  clearSession();
  try {
    if (message) sessionStorage.setItem(SESSION_ENDED_MESSAGE_KEY, message);
  } catch {
    // sessionStorage unavailable
  }
  window.dispatchEvent(new CustomEvent(SESSION_ENDED_EVENT));
}

export function takeSessionEndedMessage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const message = sessionStorage.getItem(SESSION_ENDED_MESSAGE_KEY);
    sessionStorage.removeItem(SESSION_ENDED_MESSAGE_KEY);
    return message;
  } catch {
    return null;
  }
}

export function userFromToken(token: string): AuthUser | null {
  const payload = decodeJwt(token);
  if (!payload || isExpired(payload)) return null;
  return {
    id: payload.sub,
    name: payload.username ?? payload.full_name ?? '',
    email: payload.email ?? '',
    role: payload.role ?? '',
    roleId: payload.role_id,
    permissions: payload.permissions ?? [],
    tenantCode: payload.tenant_code ?? null,
  };
}

export function userFromAccount(
  account: AuthAccount,
  token?: string | null
): AuthUser {
  const payload = token ? decodeJwt(token) : null;
  return {
    id: account.uuid || String(account.id),
    name: account.username || payload?.username || payload?.full_name || '',
    email: account.email || payload?.email || '',
    role: account.role || payload?.role || '',
    roleId: payload?.role_id,
    permissions: payload?.permissions ?? [],
    tenantCode: payload?.tenant_code ?? null,
  };
}

export function getCurrentUser(): AuthUser | null {
  const token = getAccessToken();
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload || isExpired(payload)) return null;
  return getStoredUser() ?? userFromToken(token);
}
