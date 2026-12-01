'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  getAccessToken,
  SESSION_ENDED_EVENT,
  userFromToken,
} from '@/lib/session';
import type { AuthUser } from '@/types/auth.types';

export const CUSTOMER_HOME_ROUTE = '/';
export const ADMIN_DASHBOARD_ROUTE = '/admin/dashboard';
export const LOGIN_ROUTE = '/login';

export function getHomeRouteForRole(role?: string | null): string {
  if (!role || role === 'customer') {
    return CUSTOMER_HOME_ROUTE;
  }
  return ADMIN_DASHBOARD_ROUTE;
}

function subscribeToSession(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(SESSION_ENDED_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(SESSION_ENDED_EVENT, callback);
  };
}

function getServerToken(): string | null {
  return null;
}

interface RoleGuardProps {
  /**
   * 'customer' allows only role === 'customer'.
   * 'staff' allows any authenticated role !== 'customer'.
   */
  allow: 'customer' | 'staff';
  children: (user: AuthUser) => ReactNode;
}

export function RoleGuard({ allow, children }: RoleGuardProps) {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerToken
  );
  const user = token ? userFromToken(token) : null;
  const isAllowed =
    user !== null &&
    (allow === 'customer'
      ? user.role === 'customer'
      : user.role !== 'customer');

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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 text-sm text-slate-500 dark:text-zinc-400">
        Checking access...
      </div>
    );
  }

  return <>{children(user)}</>;
}
