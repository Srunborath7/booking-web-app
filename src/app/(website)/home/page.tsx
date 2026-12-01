'use client';

import { useRouter } from 'next/navigation';
import { LOGIN_ROUTE, RoleGuard } from '@/lib/navigation';
import { clearSession } from '@/lib/session';

export default function HomePage() {
  const router = useRouter();

  function handleLogout() {
    clearSession();
    router.replace(LOGIN_ROUTE);
  }

  return (
    <RoleGuard allow="customer">
      {(user) => (
        <main className="min-h-screen bg-slate-50 dark:bg-zinc-950 px-6 py-10">
          <div className="mx-auto max-w-4xl space-y-6">
            <header className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-4 shadow-sm">
              <div>
                <h1 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">
                  Booking Home
                </h1>
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Signed in as {user.name || user.email} ({user.role})
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Sign out
              </button>
            </header>

            <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
              <h2 className="text-base font-medium text-slate-900 dark:text-zinc-50">
                Welcome back{user.name ? `, ${user.name}` : ''}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                Browse available rooms and manage your bookings here.
              </p>
            </section>
          </div>
        </main>
      )}
    </RoleGuard>
  );
}
