'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LOGIN_ROUTE, RoleGuard } from '@/lib/navigation';
import { clearSession } from '@/lib/session';
import type { AuthUser } from '@/types/auth.types';
import {
  BedDoubleIcon,
  BuildingIcon,
  CarIcon,
  CloseIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  UsersIcon,
} from './admin-icons';

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
  { href: '/admin/hotel', label: 'Hotels', icon: BuildingIcon },
  { href: '/admin/room', label: 'Rooms', icon: BedDoubleIcon },
  { href: '/admin/vehicle', label: 'Vehicles', icon: CarIcon },
  { href: '/admin/customer', label: 'Customers', icon: UsersIcon },
] as const;

interface AdminShellProps {
  title: string;
  subtitle?: string;
  children: (user: AuthUser) => ReactNode;
}

export function AdminShell({ title, subtitle, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleLogout() {
    clearSession();
    router.replace(LOGIN_ROUTE);
  }

  function renderNavLinks(onNavigate?: () => void) {
    return (
      <nav aria-label="Admin navigation" className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <RoleGuard allow="staff">
      {(user) => {
        const displayName = user.name || user.email || 'Staff';
        const initials = displayName.slice(0, 2).toUpperCase();

        return (
          <div className="min-h-screen bg-slate-50 text-slate-900 flex">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 bg-white">
              <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-base shadow-sm">
                  B
                </div>
                <div>
                  <p className="text-sm font-semibold tracking-tight text-slate-900">
                    Booking Portal
                  </p>
                  <p className="text-[11px] text-slate-500">Admin Console</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
                <div>
                  <p className="px-3.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Management
                  </p>
                  {renderNavLinks()}
                </div>
              </div>

              {/* Sidebar User Footer */}
              <div className="border-t border-slate-100 p-3.5">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 border border-slate-200/60">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-semibold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {displayName}
                    </p>
                    <p className="truncate text-xs capitalize text-slate-500">
                      {user.role}
                    </p>
                  </div>
                </div>
              </div>
            </aside>

            {/* Mobile Drawer Overlay */}
            {mobileMenuOpen && (
              <div
                className="fixed inset-0 z-40 lg:hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
              >
                <div
                  className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
                  <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-base">
                        B
                      </div>
                      <span className="text-sm font-semibold text-slate-900">
                        Booking Portal
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close navigation menu"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <CloseIcon className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto px-3 py-5">
                    {renderNavLinks(() => setMobileMenuOpen(false))}
                  </div>

                  <div className="border-t border-slate-100 p-4">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <LogOutIcon className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </aside>
              </div>
            )}

            {/* Main Content Column */}
            <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
              {/* Top Sticky Header */}
              <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(true)}
                      aria-label="Open navigation menu"
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                    >
                      <MenuIcon className="h-5 w-5" />
                    </button>
                    <div className="min-w-0">
                      <h1 className="truncate text-base sm:text-lg font-semibold tracking-tight text-slate-900">
                        {title}
                      </h1>
                      {subtitle && (
                        <p className="hidden sm:block truncate text-xs text-slate-500">
                          {subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    <Link
                      href="/"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                      Home
                    </Link>

                    <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="font-medium text-slate-700 max-w-36 truncate">
                        {displayName}
                      </span>
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                        {user.role}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                      <LogOutIcon className="h-4 w-4" />
                      <span className="hidden xs:inline sm:inline">Sign out</span>
                    </button>
                  </div>
                </div>
              </header>

              {/* Page Body */}
              <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {children(user)}
              </main>
            </div>
          </div>
        );
      }}
    </RoleGuard>
  );
}
