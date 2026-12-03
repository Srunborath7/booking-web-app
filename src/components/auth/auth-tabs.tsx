'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/login', label: 'Sign in' },
  { href: '/register', label: 'Create account' },
] as const;

export function AuthTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Authentication mode"
      className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 border border-slate-200/80"
    >
      {TABS.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={`rounded-lg py-2 text-center text-sm font-medium transition-all ${
              isActive
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
