import type { ReactNode } from 'react';
import Link from 'next/link';
import { AuthTabs } from '@/components/auth/auth-tabs';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-slate-50 text-slate-900">
      {/* Left: Editorial Hospitality Showcase (Desktop) */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white">
        {/* Ambient gradient accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.22), transparent 45%), radial-gradient(circle at 85% 80%, rgba(245, 158, 11, 0.18), transparent 45%)',
          }}
        />
        {/* Subtle architectural grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-900 font-bold text-lg shadow-md">
            B
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">
              Booking Portal
            </span>
            <p className="text-xs text-slate-400">Stays &amp; Reservations</p>
          </div>
        </div>

        {/* Center Hero Copy */}
        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-300 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Instant room availability
          </div>

          <h1 className="text-4xl font-semibold tracking-tight leading-[1.15] text-white">
            Curated stays, effortless reservations.
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Discover handpicked rooms, manage upcoming trips, and check in with
            zero friction — all from one clean portal.
          </p>

          {/* Feature highlights */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <p className="text-lg font-semibold text-white">24/7</p>
              <p className="mt-0.5 text-xs text-slate-400">Concierge desk</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <p className="text-lg font-semibold text-white">Instant</p>
              <p className="mt-0.5 text-xs text-slate-400">Confirmation</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <p className="text-lg font-semibold text-white">100%</p>
              <p className="mt-0.5 text-xs text-slate-400">Verified rooms</p>
            </div>
          </div>
        </div>

        {/* Footer Quote */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
          <span>Trusted by travelers &amp; hospitality teams</span>
          <span>Secure JWT session</span>
        </div>
      </aside>

      {/* Right: Auth Form Area */}
      <section className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="mx-auto w-full max-w-md space-y-6">
          {/* Mobile Brand Lockup */}
          <div className="flex flex-col items-center text-center lg:hidden space-y-2">
            <Link
              href="/"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-lg shadow-sm"
            >
              B
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Booking Portal
              </h1>
              <p className="text-xs text-slate-500">
                Curated stays &amp; effortless reservations
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xl shadow-slate-200/50 space-y-6">
            <AuthTabs />
            {children}
          </div>

          <p className="text-center text-xs text-slate-400">
            Protected by encrypted authentication
          </p>
        </div>
      </section>
    </main>
  );
}
