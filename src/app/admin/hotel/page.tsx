'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { hotelApi, type Hotel } from '@/services/hotel';
import { ApiError } from '@/types/api.types';

type StatusFilter = 'all' | 'active' | 'inactive';

export default function HotelsPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [starRating, setStarRating] = useState('3');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(true);
  const [alwaysOpen, setAlwaysOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadHotels = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await hotelApi.list({ limit: 100 });
      setHotels(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load hotels.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    hotelApi
      .list({ limit: 100 })
      .then((data) => {
        if (!active) return;
        setHotels(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load hotels.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredHotels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hotels.filter((hotel) => {
      if (statusFilter === 'active' && !hotel.status) return false;
      if (statusFilter === 'inactive' && hotel.status) return false;
      if (
        q &&
        !hotel.name.toLowerCase().includes(q) &&
        !hotel.city.toLowerCase().includes(q) &&
        !hotel.country.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [hotels, statusFilter, searchQuery]);

  function openCreateForm() {
    setEditingHotel(null);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setCity('');
    setCountry('');
    setStarRating('3');
    setDescription('');
    setStatus(true);
    setAlwaysOpen(false);
    setShowForm(true);
  }

  function openEditForm(hotel: Hotel) {
    setEditingHotel(hotel);
    setName(hotel.name);
    setEmail(hotel.email);
    setPhone(hotel.phone);
    setAddress(hotel.address);
    setCity(hotel.city);
    setCountry(hotel.country);
    setStarRating(String(hotel.star_rating));
    setDescription(hotel.description ?? '');
    setStatus(hotel.status);
    setAlwaysOpen(hotel.always_open);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !country.trim()
    ) {
      setError('Please fill in all required hotel fields.');
      return;
    }

    const stars = Math.min(5, Math.max(1, Number(starRating) || 3));
    setIsSaving(true);
    try {
      if (editingHotel) {
        const updated = await hotelApi.update(editingHotel.uuid, {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          country: country.trim(),
          star_rating: stars,
          description: description.trim() || null,
          status,
          always_open: alwaysOpen,
        });
        setHotels((prev) =>
          prev.map((h) => (h.uuid === updated.uuid ? updated : h))
        );
      } else {
        const created = await hotelApi.create({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          country: country.trim(),
          star_rating: stars,
          description: description.trim() || null,
          status,
          always_open: alwaysOpen,
        });
        setHotels((prev) => [created, ...prev]);
      }
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to save hotel.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleStatus(hotel: Hotel) {
    setError(null);
    try {
      const updated = await hotelApi.update(hotel.uuid, {
        status: !hotel.status,
      });
      setHotels((prev) =>
        prev.map((h) => (h.uuid === updated.uuid ? updated : h))
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update hotel status.'
      );
    }
  }

  async function handleDelete(hotel: Hotel) {
    setError(null);
    try {
      await hotelApi.remove(hotel.uuid);
      setHotels((prev) => prev.filter((h) => h.uuid !== hotel.uuid));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete hotel.'
      );
    }
  }

  return (
    <AdminShell
      title="Hotels"
      subtitle="Create and manage hotel properties, locations, and operating status."
    >
      {() => (
        <div className="space-y-6">
          {/* Header Actions & Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'active', 'inactive'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStatusFilter(item)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium capitalize transition-colors ${
                    statusFilter === item
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item}
                </button>
              ))}

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, city, country..."
                className="w-full sm:w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadHotels()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800"
              >
                + Add Hotel
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {/* Create / Edit Hotel Form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">
                {editingHotel ? `Edit ${editingHotel.name}` : 'Create Hotel'}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Hotel Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Grand Palace Hotel"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@grandpalace.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Phone *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+855 23 123 456"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Riverside Blvd"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Phnom Penh"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Cambodia"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Star Rating (1–5)
                  </label>
                  <select
                    value={starRating}
                    onChange={(e) => setStarRating(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Star' : 'Stars'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional property description"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={status}
                    onChange={(e) => setStatus(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Active status
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={alwaysOpen}
                    onChange={(e) => setAlwaysOpen(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Open 24/7
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Hotel'}
                </button>
              </div>
            </form>
          )}

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading hotels...
            </div>
          ) : filteredHotels.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No hotels found. Click &ldquo;+ Add Hotel&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredHotels.map((hotel) => (
                <div
                  key={hotel.uuid}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-amber-600">
                          {'★'.repeat(hotel.star_rating)}
                          {'☆'.repeat(Math.max(0, 5 - hotel.star_rating))}
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                          {hotel.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(hotel)}
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                          hotel.status
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {hotel.status ? 'Active' : 'Inactive'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-500">
                      {hotel.address}, {hotel.city}, {hotel.country}
                    </p>

                    {hotel.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {hotel.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{hotel.email}</span>
                      <span>{hotel.always_open ? '24/7 Open' : hotel.phone}</span>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(hotel)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(hotel)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
