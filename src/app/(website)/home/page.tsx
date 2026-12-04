'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ADMIN_DASHBOARD_ROUTE,
  isAdminOrStaff,
  LOGIN_ROUTE,
  useAuthSession,
} from '@/lib/navigation';
import { clearSession } from '@/lib/session';
import { hotelApi, type Hotel } from '@/services/hotel';
import { roomApi, roomTypeApi, type Room, type RoomType } from '@/services/room';
import { vehicleApi, type Vehicle } from '@/services/vehicle';
import { ApiError } from '@/types/api.types';
import {
  RoomBookingModal,
  type ClientRoom,
} from '@/components/website/room-booking-modal';
import {
  BedIcon,
  CalendarIcon,
  CheckCircleIcon,
  LogOutIcon,
  MapPinIcon,
  SearchIcon,
  StarIcon,
  UsersIcon,
} from '@/components/website/website-icons';

type ClientBookingStatus = 'Confirmed' | 'Completed' | 'Cancelled';

interface ClientBooking {
  id: string;
  roomName: string;
  roomNumber: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  total: number;
  status: ClientBookingStatus;
}

const ACCENT_GRADIENTS = [
  'from-emerald-900 via-slate-900 to-slate-800',
  'from-sky-950 via-slate-900 to-slate-800',
  'from-amber-950 via-slate-900 to-slate-800',
  'from-teal-950 via-slate-900 to-slate-800',
  'from-indigo-950 via-slate-900 to-emerald-950',
  'from-slate-800 via-slate-900 to-zinc-900',
] as const;

const BOOKING_BADGE_STYLE: Record<ClientBookingStatus, string> = {
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-slate-100 text-slate-700 border-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function HomePage() {
  const router = useRouter();
  const user = useAuthSession();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [roomsError, setRoomsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [guestFilter, setGuestFilter] = useState(1);
  const [checkInDate, setCheckInDate] = useState('2026-12-18');
  const [checkOutDate, setCheckOutDate] = useState('2026-12-21');
  const [activeRoom, setActiveRoom] = useState<ClientRoom | null>(null);
  const [bookings, setBookings] = useState<ClientBooking[]>([]);
  const [confirmationBanner, setConfirmationBanner] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setIsLoadingRooms(true);
    setRoomsError(null);
    try {
      const [fetchedRooms, fetchedTypes, fetchedHotels, fetchedVehicles] =
        await Promise.all([
          roomApi.list({ is_available: true, limit: 100 }),
          roomTypeApi.list({ limit: 100 }),
          hotelApi.list({ status: true, limit: 20 }).catch(() => [] as Hotel[]),
          vehicleApi
            .list({ is_available: true, limit: 20 })
            .catch(() => [] as Vehicle[]),
        ]);
      setRooms(fetchedRooms);
      setRoomTypes(fetchedTypes);
      setHotels(fetchedHotels);
      setVehicles(fetchedVehicles);
    } catch (err) {
      setRoomsError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load available rooms right now.'
      );
    } finally {
      setIsLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      roomApi.list({ is_available: true, limit: 100 }),
      roomTypeApi.list({ limit: 100 }),
      hotelApi.list({ status: true, limit: 20 }).catch(() => [] as Hotel[]),
      vehicleApi
        .list({ is_available: true, limit: 20 })
        .catch(() => [] as Vehicle[]),
    ])
      .then(([fetchedRooms, fetchedTypes, fetchedHotels, fetchedVehicles]) => {
        if (!active) return;
        setRooms(fetchedRooms);
        setRoomTypes(fetchedTypes);
        setHotels(fetchedHotels);
        setVehicles(fetchedVehicles);
        setRoomsError(null);
      })
      .catch((err) => {
        if (!active) return;
        setRoomsError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load available rooms right now.'
        );
      })
      .finally(() => {
        if (active) setIsLoadingRooms(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    clearSession();
    router.replace(LOGIN_ROUTE);
  }

  const roomTypeMap = useMemo(() => {
    const map = new Map<number, RoomType>();
    for (const rt of roomTypes) {
      map.set(rt.id, rt);
    }
    return map;
  }, [roomTypes]);

  const categories = useMemo(() => {
    return ['All', ...roomTypes.map((rt) => rt.name)];
  }, [roomTypes]);

  const catalogRooms = useMemo<ClientRoom[]>(() => {
    return rooms.map((room, index) => {
      const rt = room.room_type ?? roomTypeMap.get(room.room_type_id);
      return {
        id: room.uuid,
        number: room.name,
        name: rt ? `${rt.name} · ${room.name}` : `Room ${room.name}`,
        category: rt?.name ?? 'Room',
        pricePerNight: rt?.base_price ?? 0,
        maxGuests: rt?.capacity ?? 1,
        bedType: rt?.name ?? 'Standard Bed',
        rating: 4.9,
        location: `Floor ${room.floor}`,
        description:
          rt?.description ||
          'Thoughtfully appointed room with modern essentials and instant confirmation.',
        accentGradient: ACCENT_GRADIENTS[index % ACCENT_GRADIENTS.length],
      };
    });
  }, [rooms, roomTypeMap]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogRooms.filter((room) => {
      const matchesCategory =
        selectedCategory === 'All' || room.category === selectedCategory;
      const matchesGuests = room.maxGuests >= guestFilter;
      const matchesQuery =
        !q ||
        room.name.toLowerCase().includes(q) ||
        room.category.toLowerCase().includes(q) ||
        room.description.toLowerCase().includes(q) ||
        room.location.toLowerCase().includes(q);
      return matchesCategory && matchesGuests && matchesQuery;
    });
  }, [catalogRooms, searchQuery, selectedCategory, guestFilter]);

  function handleConfirmBooking(details: {
    room: ClientRoom;
    checkIn: string;
    checkOut: string;
    guests: number;
    nights: number;
    total: number;
    notes: string;
  }) {
    const newId = `BK-${Math.floor(1100 + Math.random() * 8900)}`;
    const newBooking: ClientBooking = {
      id: newId,
      roomName: details.room.name,
      roomNumber: details.room.number,
      checkIn: details.checkIn,
      checkOut: details.checkOut,
      guests: details.guests,
      nights: details.nights,
      total: details.total,
      status: 'Confirmed',
    };

    setBookings((prev) => [newBooking, ...prev]);
    setActiveRoom(null);
    setConfirmationBanner(
      `Reservation ${newId} confirmed for ${details.room.name} (${details.nights} ${
        details.nights === 1 ? 'night' : 'nights'
      } · $${details.total.toLocaleString()}).`
    );
  }

  function handleCancelBooking(id: string) {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: 'Cancelled' } : item
      )
    );
  }

  const displayName = user ? user.name || user.email || 'Guest' : null;
  const canAccessDashboard = isAdminOrStaff(user?.role);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <a href="#top" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-base shadow-xs">
                B
              </div>
              <span className="text-base font-semibold tracking-tight text-slate-900">
                Booking Portal
              </span>
            </a>

            <nav
              aria-label="Client navigation"
              className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600"
            >
              <a href="#rooms" className="hover:text-slate-900 transition-colors">
                Explore Rooms
              </a>
              <a href="#bookings" className="hover:text-slate-900 transition-colors">
                My Bookings
              </a>
              <a href="#perks" className="hover:text-slate-900 transition-colors">
                Why Book Direct
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                {canAccessDashboard && (
                  <Link
                    href={ADMIN_DASHBOARD_ROUTE}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                  >
                    Dashboard
                  </Link>
                )}

                <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="max-w-36 truncate font-medium text-slate-700">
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
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero & Search Bar */}
        <section className="relative overflow-hidden bg-slate-900 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 25%, rgba(16, 185, 129, 0.25), transparent 45%), radial-gradient(circle at 85% 75%, rgba(245, 158, 11, 0.2), transparent 45%)',
            }}
          />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {displayName
                  ? `Welcome back, ${displayName}`
                  : 'Curated stays · Instant confirmation'}
              </span>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl leading-[1.12]">
                Find your next stay with instant confirmation.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Browse live room availability and room types, compare rates, and
                manage your reservations in one place.
              </p>
            </div>

            {/* Interactive Search & Availability Bar */}
            <div className="mt-8 rounded-2xl border border-white/10 bg-white p-3 sm:p-4 text-slate-900 shadow-xl">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <label
                    htmlFor="client-search"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
                  >
                    <SearchIcon className="h-3.5 w-3.5" />
                    Room or type
                  </label>
                  <input
                    id="client-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Deluxe, floor 4, suite..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="client-checkin"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                    Check-in
                  </label>
                  <input
                    id="client-checkin"
                    type="date"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="client-checkout"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                    Check-out
                  </label>
                  <input
                    id="client-checkout"
                    type="date"
                    min={checkInDate}
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="client-guests"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
                  >
                    <UsersIcon className="h-3.5 w-3.5" />
                    Guests
                  </label>
                  <select
                    id="client-guests"
                    value={guestFilter}
                    onChange={(e) => setGuestFilter(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  >
                    <option value={1}>1+ Guests</option>
                    <option value={2}>2+ Guests</option>
                    <option value={3}>3+ Guests</option>
                    <option value={4}>4+ Guests</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
          {confirmationBanner && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{confirmationBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmationBanner(null)}
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Featured Hotels (from /api/v1/hotels/) */}
          {hotels.length > 0 && (
            <section id="hotels" className="space-y-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                  Our Hotels
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Explore {hotels.length} active{' '}
                  {hotels.length === 1 ? 'property' : 'properties'}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {hotels.map((hotel) => (
                  <div
                    key={hotel.uuid}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-amber-600">
                        {'★'.repeat(hotel.star_rating)}
                      </span>
                      {hotel.always_open && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          Open 24/7
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {hotel.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {hotel.address}, {hotel.city}, {hotel.country}
                    </p>
                    {hotel.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {hotel.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Explore Rooms Section */}
          <section id="rooms" className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                  Available Rooms
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isLoadingRooms
                    ? 'Loading available rooms...'
                    : `Showing ${filteredRooms.length} of ${catalogRooms.length} available rooms`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
                      selectedCategory === category
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {roomsError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
                <p className="text-sm text-red-800">{roomsError}</p>
                <button
                  type="button"
                  onClick={() => void loadCatalog()}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Retry
                </button>
              </div>
            ) : isLoadingRooms ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  {catalogRooms.length === 0
                    ? 'No rooms are currently marked available.'
                    : 'No rooms match your current filters.'}
                </p>
                {catalogRooms.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setGuestFilter(1);
                    }}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredRooms.map((room) => (
                  <article
                    key={room.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:shadow-md"
                  >
                    <div
                      className={`relative h-44 bg-gradient-to-br ${room.accentGradient} p-5 text-white flex flex-col justify-between`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium backdrop-blur-xs">
                          {room.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium backdrop-blur-xs">
                          <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                          {room.rating.toFixed(1)}
                        </span>
                      </div>

                      <div>
                        <p className="flex items-center gap-1 text-xs text-slate-300">
                          <MapPinIcon className="h-3.5 w-3.5" />
                          {room.location}
                        </p>
                        <h3 className="mt-1 text-lg font-semibold tracking-tight">
                          {room.name}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                      <div className="space-y-3">
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {room.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <BedIcon className="h-3.5 w-3.5" />
                            {room.bedType}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <UsersIcon className="h-3.5 w-3.5" />
                            Up to {room.maxGuests}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                        <div>
                          <span className="text-xl font-semibold text-slate-900">
                            ${room.pricePerNight}
                          </span>
                          <span className="text-xs text-slate-500"> / night</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveRoom(room)}
                          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-slate-800 transition-colors"
                        >
                          Book now
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Available Vehicles (from /api/v1/vehicle/) */}
          {vehicles.length > 0 && (
            <section id="vehicles" className="space-y-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                  Available Vehicles
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add airport transfers or daily rentals to your stay
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vehicles.map((v) => (
                  <div
                    key={v.uuid}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {v.vehicle_type}
                        </span>
                        <span className="text-xs text-slate-500">
                          {v.seats} seats
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {v.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {v.brand} {v.model} ({v.year})
                        {v.color ? ` · ${v.color}` : ''}
                      </p>
                      {v.description && (
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                          {v.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-sm font-semibold text-slate-900">
                        ${v.price_per_day}
                        <span className="text-xs font-normal text-slate-500">
                          {' '}
                          / day
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {v.license_plate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* My Bookings Section */}
          <section
            id="bookings"
            className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden"
          >
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                My Bookings
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Reservations created during this session appear here
              </p>
            </div>

            {bookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No reservations yet. Select an available room above to book.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-medium text-slate-400">
                          {booking.id}
                        </span>
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                          {booking.roomName}
                        </h3>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${BOOKING_BADGE_STYLE[booking.status]}`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500">
                        {booking.checkIn} → {booking.checkOut} · {booking.nights}{' '}
                        {booking.nights === 1 ? 'night' : 'nights'} ·{' '}
                        {booking.guests}{' '}
                        {booking.guests === 1 ? 'guest' : 'guests'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="text-base font-semibold text-slate-900">
                        ${booking.total.toLocaleString()}
                      </span>
                      {booking.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking.id)}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Why Book Direct */}
          <section
            id="perks"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Best Rate Guarantee
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Book directly through the portal with zero hidden service fees.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Flexible Cancellation
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Modify or cancel confirmed stays anytime before check-in.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                24/7 Concierge Support
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Dedicated hospitality team available around the clock.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Booking Portal · Stays &amp; Reservations</span>
          <span>
            {user
              ? `Signed in as ${user.email || displayName}`
              : 'Browse freely · Sign in anytime'}
          </span>
        </div>
      </footer>

      {activeRoom && (
        <RoomBookingModal
          room={activeRoom}
          initialCheckIn={checkInDate}
          initialCheckOut={checkOutDate}
          initialGuests={guestFilter}
          onClose={() => setActiveRoom(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}
