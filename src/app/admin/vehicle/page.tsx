'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { vehicleApi, type Vehicle } from '@/services/vehicle';
import { ApiError } from '@/types/api.types';

type AvailabilityFilter = 'all' | 'available' | 'unavailable';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2026');
  const [licensePlate, setLicensePlate] = useState('');
  const [vehicleType, setVehicleType] = useState('SUV');
  const [color, setColor] = useState('');
  const [seats, setSeats] = useState('4');
  const [pricePerDay, setPricePerDay] = useState('50');
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadVehicles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await vehicleApi.list({ limit: 100 });
      setVehicles(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load vehicles.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    vehicleApi
      .list({ limit: 100 })
      .then((data) => {
        if (!active) return;
        setVehicles(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load vehicles.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (availabilityFilter === 'available' && !v.is_available) return false;
      if (availabilityFilter === 'unavailable' && v.is_available) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.license_plate.toLowerCase().includes(q) ||
        v.vehicle_type.toLowerCase().includes(q)
      );
    });
  }, [vehicles, availabilityFilter, searchQuery]);

  function openCreateForm() {
    setEditingVehicle(null);
    setName('');
    setBrand('');
    setModel('');
    setYear(String(new Date().getFullYear()));
    setLicensePlate('');
    setVehicleType('SUV');
    setColor('');
    setSeats('4');
    setPricePerDay('50');
    setDescription('');
    setIsAvailable(true);
    setIsActive(true);
    setShowForm(true);
  }

  function openEditForm(v: Vehicle) {
    setEditingVehicle(v);
    setName(v.name);
    setBrand(v.brand);
    setModel(v.model);
    setYear(String(v.year));
    setLicensePlate(v.license_plate);
    setVehicleType(v.vehicle_type);
    setColor(v.color ?? '');
    setSeats(String(v.seats));
    setPricePerDay(String(v.price_per_day));
    setDescription(v.description ?? '');
    setIsAvailable(v.is_available);
    setIsActive(v.is_active);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsedYear = Number(year);
    const parsedSeats = Number(seats);
    const parsedPrice = Number(pricePerDay);

    if (
      !name.trim() ||
      !brand.trim() ||
      !model.trim() ||
      !licensePlate.trim() ||
      !vehicleType.trim()
    ) {
      setError(
        'Name, brand, model, license plate, and vehicle type are required.'
      );
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
      setError('Year must be between 1900 and 2100.');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError('Seats must be at least 1.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Price per day must be 0 or greater.');
      return;
    }

    const payload = {
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      year: parsedYear,
      license_plate: licensePlate.trim(),
      vehicle_type: vehicleType.trim(),
      color: color.trim() || null,
      seats: parsedSeats,
      price_per_day: parsedPrice,
      description: description.trim() || null,
      is_available: isAvailable,
      is_active: isActive,
    };

    setIsSaving(true);
    try {
      if (editingVehicle) {
        const updated = await vehicleApi.update(editingVehicle.uuid, payload);
        setVehicles((prev) =>
          prev.map((item) => (item.uuid === updated.uuid ? updated : item))
        );
      } else {
        const created = await vehicleApi.create(payload);
        setVehicles((prev) => [created, ...prev]);
      }
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to save vehicle.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleAvailability(v: Vehicle) {
    setError(null);
    try {
      const updated = await vehicleApi.update(v.uuid, {
        is_available: !v.is_available,
      });
      setVehicles((prev) =>
        prev.map((item) => (item.uuid === updated.uuid ? updated : item))
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update vehicle availability.'
      );
    }
  }

  async function handleDelete(v: Vehicle) {
    setError(null);
    try {
      await vehicleApi.remove(v.uuid);
      setVehicles((prev) => prev.filter((item) => item.uuid !== v.uuid));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete vehicle.'
      );
    }
  }

  return (
    <AdminShell
      title="Vehicles"
      subtitle="Manage fleet vehicles, daily rental rates, and availability."
    >
      {() => (
        <div className="space-y-6">
          {/* Header Actions & Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'available', 'unavailable'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setAvailabilityFilter(status)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium capitalize transition-colors ${
                    availabilityFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, brand, plate..."
                className="w-full sm:w-60 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadVehicles()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800"
              >
                + Add Vehicle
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

          {/* Create / Edit Vehicle Form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">
                {editingVehicle
                  ? `Edit ${editingVehicle.name}`
                  : 'Create Vehicle'}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Vehicle Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Airport Transfer SUV"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Toyota"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Fortuner"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Year *
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    License Plate *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    placeholder="PP-2AB-1234"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Vehicle Type *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    placeholder="SUV, Sedan, Van..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Color
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Pearl White"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Seats
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Price Per Day ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={pricePerDay}
                    onChange={(e) => setPricePerDay(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional notes, driver options, etc."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Available for booking
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Active in fleet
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
                  {isSaving ? 'Saving...' : 'Save Vehicle'}
                </button>
              </div>
            </form>
          )}

          {/* Vehicle Grid */}
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading vehicles...
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No vehicles found. Click &ldquo;+ Add Vehicle&rdquo; to add one.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredVehicles.map((v) => (
                <div
                  key={v.uuid}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-slate-400">
                          {v.vehicle_type} · {v.license_plate}
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                          {v.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {v.brand} {v.model} ({v.year})
                          {v.color ? ` · ${v.color}` : ''}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleToggleAvailability(v)}
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                          v.is_available
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {v.is_available ? 'Available' : 'Unavailable'}
                      </button>
                    </div>

                    {v.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {v.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-xs text-slate-500">
                        {v.seats} seats {!v.is_active ? '· Inactive' : ''}
                      </span>
                      <span className="font-semibold text-slate-900">
                        ${v.price_per_day}/day
                      </span>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(v)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(v)}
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
