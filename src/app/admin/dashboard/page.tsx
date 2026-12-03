'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/admin-shell';
import {
  BedDoubleIcon,
  CalendarCheckIcon,
  DollarSignIcon,
  SearchIcon,
  TrendingUpIcon,
  UsersIcon,
} from '@/components/admin/admin-icons';

type TimeRange = 'today' | '7d' | '30d';
type BookingStatus = 'Confirmed' | 'Checked In' | 'Pending' | 'Cancelled';

interface ChartPoint {
  label: string;
  revenue: number;
  bookings: number;
}

interface BookingItem {
  id: string;
  guest: string;
  email: string;
  room: string;
  checkIn: string;
  nights: number;
  amount: string;
  status: BookingStatus;
}

const METRICS_BY_RANGE: Record<
  TimeRange,
  {
    revenue: string;
    revenueTrend: string;
    occupancy: string;
    occupancyPct: number;
    occupancyTrend: string;
    bookings: string;
    bookingsTrend: string;
    availableRooms: string;
    totalRooms: number;
    chart: ChartPoint[];
  }
> = {
  today: {
    revenue: '$4,280',
    revenueTrend: '+8.2%',
    occupancy: '84%',
    occupancyPct: 84,
    occupancyTrend: '+4.1%',
    bookings: '18',
    bookingsTrend: '+3 vs yesterday',
    availableRooms: '12',
    totalRooms: 75,
    chart: [
      { label: '08:00', revenue: 520, bookings: 2 },
      { label: '10:00', revenue: 780, bookings: 3 },
      { label: '12:00', revenue: 1120, bookings: 5 },
      { label: '14:00', revenue: 940, bookings: 4 },
      { label: '16:00', revenue: 610, bookings: 3 },
      { label: '18:00', revenue: 310, bookings: 1 },
    ],
  },
  '7d': {
    revenue: '$28,940',
    revenueTrend: '+12.4%',
    occupancy: '81%',
    occupancyPct: 81,
    occupancyTrend: '+5.6%',
    bookings: '124',
    bookingsTrend: '+14 vs last week',
    availableRooms: '14',
    totalRooms: 75,
    chart: [
      { label: 'Mon', revenue: 3200, bookings: 14 },
      { label: 'Tue', revenue: 3650, bookings: 16 },
      { label: 'Wed', revenue: 3900, bookings: 17 },
      { label: 'Thu', revenue: 4350, bookings: 19 },
      { label: 'Fri', revenue: 5400, bookings: 24 },
      { label: 'Sat', revenue: 5120, bookings: 22 },
      { label: 'Sun', revenue: 3320, bookings: 12 },
    ],
  },
  '30d': {
    revenue: '$118,450',
    revenueTrend: '+16.8%',
    occupancy: '78%',
    occupancyPct: 78,
    occupancyTrend: '+6.2%',
    bookings: '492',
    bookingsTrend: '+48 vs last month',
    availableRooms: '16',
    totalRooms: 75,
    chart: [
      { label: 'Wk 1', revenue: 24800, bookings: 105 },
      { label: 'Wk 2', revenue: 28900, bookings: 121 },
      { label: 'Wk 3', revenue: 31200, bookings: 132 },
      { label: 'Wk 4', revenue: 33550, bookings: 134 },
    ],
  },
};

const ROOM_STATUS = [
  { label: 'Occupied', count: 51, total: 75, color: 'bg-slate-900' },
  { label: 'Available', count: 14, total: 75, color: 'bg-emerald-500' },
  { label: 'Cleaning', count: 7, total: 75, color: 'bg-amber-500' },
  { label: 'Maintenance', count: 3, total: 75, color: 'bg-rose-500' },
] as const;

const RECENT_BOOKINGS: BookingItem[] = [
  {
    id: 'BK-2048',
    guest: 'Sophia Chen',
    email: 'sophia.chen@example.com',
    room: 'Deluxe King · 402',
    checkIn: 'Today, 14:00',
    nights: 3,
    amount: '$690',
    status: 'Checked In',
  },
  {
    id: 'BK-2047',
    guest: 'Marcus Vance',
    email: 'marcus.v@example.com',
    room: 'Ocean Suite · 701',
    checkIn: 'Today, 15:30',
    nights: 2,
    amount: '$840',
    status: 'Confirmed',
  },
  {
    id: 'BK-2046',
    guest: 'Elena Rostova',
    email: 'elena.r@example.com',
    room: 'Standard Twin · 214',
    checkIn: 'Tomorrow',
    nights: 4,
    amount: '$520',
    status: 'Pending',
  },
  {
    id: 'BK-2045',
    guest: 'Liam O’Connor',
    email: 'liam.oc@example.com',
    room: 'Executive Studio · 508',
    checkIn: 'Tomorrow',
    nights: 1,
    amount: '$260',
    status: 'Confirmed',
  },
  {
    id: 'BK-2044',
    guest: 'Nadia Patel',
    email: 'nadia.p@example.com',
    room: 'Garden Queen · 109',
    checkIn: 'Dec 05',
    nights: 2,
    amount: '$340',
    status: 'Cancelled',
  },
];

const STATUS_BADGE_STYLES: Record<BookingStatus, string> = {
  'Checked In': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

const STATUS_FILTERS: Array<'All' | BookingStatus> = [
  'All',
  'Checked In',
  'Confirmed',
  'Pending',
  'Cancelled',
];

export default function DashboardPage() {
  const [range, setRange] = useState<TimeRange>('7d');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');

  const activeMetrics = METRICS_BY_RANGE[range];
  const maxRevenue = Math.max(...activeMetrics.chart.map((c) => c.revenue));

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RECENT_BOOKINGS.filter((item) => {
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.guest.toLowerCase().includes(q) ||
        item.room.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [searchQuery, statusFilter]);

  return (
    <AdminShell
      title="Dashboard"
      subtitle="Overview of occupancy, revenue, and upcoming guest arrivals."
    >
      {(user) => (
        <div className="space-y-6">
          {/* Welcome & Controls Row */}
          <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
                  Welcome back, {user.name || user.email}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                  {user.role}
                </span>
              </div>
              <p className="text-sm text-slate-500">
                Here is your property performance snapshot.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Time range"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              >
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setRange(opt.value);
                      setHoveredBar(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      range === opt.value
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <Link
                href="/admin/room"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-xs hover:bg-slate-800 transition-colors"
              >
                <BedDoubleIcon className="h-4 w-4" />
                Manage Rooms
              </Link>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Total Revenue
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <DollarSignIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                {activeMetrics.revenue}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <TrendingUpIcon className="h-3.5 w-3.5" />
                {activeMetrics.revenueTrend} from previous period
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Occupancy Rate
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <UsersIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                {activeMetrics.occupancy}
              </p>
              <div className="mt-2.5 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all duration-300"
                    style={{ width: `${activeMetrics.occupancyPct}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-sky-600">
                  {activeMetrics.occupancyTrend} vs target
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Bookings
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <CalendarCheckIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                {activeMetrics.bookings}
              </p>
              <p className="mt-2 text-xs font-medium text-slate-500">
                {activeMetrics.bookingsTrend}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Available Rooms
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <BedDoubleIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                {activeMetrics.availableRooms}
                <span className="text-base font-normal text-slate-400">
                  {' '}
                  / {activeMetrics.totalRooms}
                </span>
              </p>
              <p className="mt-2 text-xs font-medium text-slate-500">
                Ready for immediate check-in
              </p>
            </div>
          </section>

          {/* Chart & Room Breakdown */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Revenue Bar Chart */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Revenue &amp; Booking Volume
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hover or tap a bar to inspect period totals
                  </p>
                </div>
                {hoveredBar !== null && activeMetrics.chart[hoveredBar] && (
                  <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white">
                    <span>{activeMetrics.chart[hoveredBar].label}:</span>
                    <span>
                      ${activeMetrics.chart[hoveredBar].revenue.toLocaleString()}
                    </span>
                    <span className="text-slate-300">
                      ({activeMetrics.chart[hoveredBar].bookings} bookings)
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-6 flex h-56 items-end gap-2 sm:gap-4 border-b border-slate-100 pb-2">
                {activeMetrics.chart.map((point, index) => {
                  const heightPct = Math.max(
                    12,
                    Math.round((point.revenue / maxRevenue) * 100)
                  );
                  const isHovered = hoveredBar === index;
                  return (
                    <button
                      key={point.label}
                      type="button"
                      onMouseEnter={() => setHoveredBar(index)}
                      onMouseLeave={() => setHoveredBar(null)}
                      onFocus={() => setHoveredBar(index)}
                      onBlur={() => setHoveredBar(null)}
                      className="group flex flex-1 flex-col items-center gap-2 h-full justify-end focus:outline-none"
                    >
                      <span
                        className={`text-[11px] font-medium transition-opacity ${
                          isHovered
                            ? 'opacity-100 text-slate-900'
                            : 'opacity-0 sm:group-hover:opacity-100 text-slate-500'
                        }`}
                      >
                        ${(point.revenue / 1000).toFixed(1)}k
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-12 rounded-t-xl transition-all duration-300 ${
                            isHovered
                              ? 'bg-emerald-500 shadow-md'
                              : 'bg-slate-900/85 group-hover:bg-slate-900'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {point.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Room Inventory Status */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Room Inventory Status
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live distribution across {activeMetrics.totalRooms} rooms
                </p>

                <div className="mt-5 space-y-4">
                  {ROOM_STATUS.map((item) => {
                    const pct = Math.round((item.count / item.total) * 100);
                    return (
                      <div key={item.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-700">
                            {item.label}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {item.count}{' '}
                            <span className="font-normal text-slate-400">
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 p-3.5 border border-slate-200/60">
                <p className="text-xs text-slate-600">
                  Need to update room availability or pricing?
                </p>
                <Link
                  href="/admin/room"
                  className="mt-1 inline-block text-xs font-semibold text-slate-900 hover:underline"
                >
                  Open Room Management →
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Bookings (Responsive Table on md+, Card List on Mobile) */}
          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Recent Bookings
                </h3>
                <p className="text-xs text-slate-500">
                  Track upcoming arrivals and reservation statuses
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search guest, room, or ID..."
                    className="w-full sm:w-56 rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        statusFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No bookings match your current filter.
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3.5">Booking</th>
                        <th className="px-6 py-3.5">Guest</th>
                        <th className="px-6 py-3.5">Room</th>
                        <th className="px-6 py-3.5">Check-in</th>
                        <th className="px-6 py-3.5">Amount</th>
                        <th className="px-6 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.map((booking) => (
                        <tr
                          key={booking.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-medium text-slate-600">
                            {booking.id}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-900">
                              {booking.guest}
                            </p>
                            <p className="text-xs text-slate-500">
                              {booking.email}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                            {booking.room}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                            {booking.checkIn} · {booking.nights}n
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                            {booking.amount}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[booking.status]}`}
                            >
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredBookings.map((booking) => (
                    <div key={booking.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-slate-900">
                            {booking.guest}
                          </p>
                          <p className="font-mono text-xs text-slate-400">
                            {booking.id} · {booking.room}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[booking.status]}`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {booking.checkIn} ({booking.nights} nights)
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {booking.amount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
