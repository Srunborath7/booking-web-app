'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  getAccessToken,
  getStoredUserRaw,
  SESSION_ENDED_EVENT,
  USER_UPDATED_EVENT,
  userFromToken,
} from '@/lib/session';
import { syncCurrentUser } from '@/services/auth';
import type { AuthUser } from '@/types/auth.types';

export const CUSTOMER_HOME_ROUTE = '/';
export const ADMIN_DASHBOARD_ROUTE = '/admin/dashboard';
export const LOGIN_ROUTE = '/login';

export function isAdminOrStaff(role?: string | null): boolean {
  return role === 'admin' || role === 'staff';
}

export function getHomeRouteForRole(role?: string | null): string {
  if (isAdminOrStaff(role)) {
    return ADMIN_DASHBOARD_ROUTE;
  }
  return CUSTOMER_HOME_ROUTE;
}

function subscribeToSession(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(SESSION_ENDED_EVENT, callback);
  window.addEventListener(USER_UPDATED_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(SESSION_ENDED_EVENT, callback);
    window.removeEventListener(USER_UPDATED_EVENT, callback);
  };
}

function getServerNull(): string | null {
  return null;
}

/**
 * Reactive hook returning the current authenticated user (or `null` when
 * signed out), synced across tabs, page refreshes, and `/me` verification.
 */
export function useAuthSession(): AuthUser | null {
  const syncedTokenRef = useRef<string | null>(null);

  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerNull
  );
  const storedUserRaw = useSyncExternalStore(
    subscribeToSession,
    getStoredUserRaw,
    getServerNull
  );

  const user = useMemo<AuthUser | null>(() => {
    if (!token) return null;
    const tokenUser = userFromToken(token);
    if (!tokenUser) return null;

    if (storedUserRaw) {
      try {
        const parsed = JSON.parse(storedUserRaw) as AuthUser;
        if (parsed && parsed.id) {
          return parsed;
        }
      } catch {
        // Ignore malformed stored user and fall back to token claims
      }
    }
    return tokenUser;
  }, [token, storedUserRaw]);

  useEffect(() => {
    if (!token || !user) return;
    if (syncedTokenRef.current === token) return;
    syncedTokenRef.current = token;
    syncCurrentUser().catch(() => {
      // 401 is handled globally by httpClient -> endSession()
    });
  }, [token, user]);

  return user;
}

interface RoleGuardProps {
  /**
   * 'customer' allows only role === 'customer'.
   * 'staff' allows only role === 'admin' or role === 'staff'.
   */
  allow: 'customer' | 'staff';
  children: (user: AuthUser) => ReactNode;
}

export function RoleGuard({ allow, children }: RoleGuardProps) {
  const router = useRouter();
  const user = useAuthSession();

  const isAllowed =
    user !== null &&
    (allow === 'customer'
      ? user.role === 'customer'
      : isAdminOrStaff(user.role));

  useEffect(() => {
    if (!user) {
      router.replace(LOGIN_ROUTE);
      return;
    }
    if (!isAllowed) {
      router.replace(getHomeRouteForRole(user.role));
    }
  }, [isAllowed, router, user]);

  if (!user || !isAllowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Checking access...
      </div>
    );
  }

  return <>{children(user)}</>;
}
