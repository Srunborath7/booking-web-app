'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { roomApi, roomTypeApi, type Room, type RoomType } from '@/services/room';
import { ApiError } from '@/types/api.types';

type ActiveTab = 'rooms' | 'room-types';
type AvailabilityFilter = 'all' | 'available' | 'unavailable';

export default function RoomsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('rooms');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Room filters
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Room form state
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomFloor, setRoomFloor] = useState('');
  const [roomTypeId, setRoomTypeId] = useState<number>(0);
  const [roomAvailable, setRoomAvailable] = useState(true);
  const [isSavingRoom, setIsSavingRoom] = useState(false);

  // Room Type form state
  const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [typeName, setTypeName] = useState('');
  const [typeDescription, setTypeDescription] = useState('');
  const [typeBasePrice, setTypeBasePrice] = useState('0');
  const [typeCapacity, setTypeCapacity] = useState('1');
  const [isSavingType, setIsSavingType] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [fetchedRooms, fetchedTypes] = await Promise.all([
        roomApi.list({ limit: 100 }),
        roomTypeApi.list({ limit: 100 }),
      ]);
      setRooms(fetchedRooms);
      setRoomTypes(fetchedTypes);
      setRoomTypeId((prev) =>
        prev > 0 ? prev : fetchedTypes[0]?.id ?? 0
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load rooms and room types.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      roomApi.list({ limit: 100 }),
      roomTypeApi.list({ limit: 100 }),
    ])
      .then(([fetchedRooms, fetchedTypes]) => {
        if (!active) return;
        setRooms(fetchedRooms);
        setRoomTypes(fetchedTypes);
        setRoomTypeId((prev) => (prev > 0 ? prev : fetchedTypes[0]?.id ?? 0));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load rooms and room types.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const roomTypeMap = useMemo(() => {
    const map = new Map<number, RoomType>();
    for (const rt of roomTypes) {
      map.set(rt.id, rt);
    }
    return map;
  }, [roomTypes]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (availabilityFilter === 'available' && !room.is_available) return false;
      if (availabilityFilter === 'unavailable' && room.is_available) return false;
      if (typeFilter !== 'all' && String(room.room_type_id) !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [rooms, availabilityFilter, typeFilter]);

  function openCreateRoom() {
    setEditingRoom(null);
    setRoomName('');
    setRoomFloor('');
    setRoomTypeId(roomTypes[0]?.id ?? 0);
    setRoomAvailable(true);
    setShowRoomForm(true);
  }

  function openEditRoom(room: Room) {
    setEditingRoom(room);
    setRoomName(room.name);
    setRoomFloor(room.floor);
    setRoomTypeId(room.room_type_id);
    setRoomAvailable(room.is_available);
    setShowRoomForm(true);
  }

  async function handleSaveRoom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!roomName.trim() || !roomFloor.trim() || !roomTypeId) {
      setError('Please enter room name, floor, and select a room type.');
      return;
    }

    setIsSavingRoom(true);
    try {
      if (editingRoom) {
        const updated = await roomApi.update(editingRoom.uuid, {
          name: roomName.trim(),
          floor: roomFloor.trim(),
          room_type_id: roomTypeId,
          is_available: roomAvailable,
        });
        setRooms((prev) =>
          prev.map((r) => (r.uuid === updated.uuid ? updated : r))
        );
      } else {
        const created = await roomApi.create({
          name: roomName.trim(),
          floor: roomFloor.trim(),
          room_type_id: roomTypeId,
          is_available: roomAvailable,
        });
        setRooms((prev) => [created, ...prev]);
      }
      setShowRoomForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save room.');
    } finally {
      setIsSavingRoom(false);
    }
  }

  async function handleToggleAvailability(room: Room) {
    setError(null);
    try {
      const updated = await roomApi.update(room.uuid, {
        is_available: !room.is_available,
      });
      setRooms((prev) =>
        prev.map((r) => (r.uuid === updated.uuid ? updated : r))
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update room status.'
      );
    }
  }

  async function handleDeleteRoom(room: Room) {
    setError(null);
    try {
      await roomApi.remove(room.uuid);
      setRooms((prev) => prev.filter((r) => r.uuid !== room.uuid));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete room.'
      );
    }
  }

  function openCreateType() {
    setEditingRoomType(null);
    setTypeName('');
    setTypeDescription('');
    setTypeBasePrice('100');
    setTypeCapacity('2');
    setShowTypeForm(true);
  }

  function openEditType(rt: RoomType) {
    setEditingRoomType(rt);
    setTypeName(rt.name);
    setTypeDescription(rt.description ?? '');
    setTypeBasePrice(String(rt.base_price));
    setTypeCapacity(String(rt.capacity));
    setShowTypeForm(true);
  }

  async function handleSaveRoomType(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const trimmedName = typeName.trim();
    const price = Number(typeBasePrice);
    const capacity = Number(typeCapacity);

    if (!trimmedName) {
      setError('Room type name is required.');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setError('Base price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('Capacity must be at least 1.');
      return;
    }

    setIsSavingType(true);
    try {
      if (editingRoomType) {
        const updated = await roomTypeApi.update(editingRoomType.uuid, {
          name: trimmedName,
          description: typeDescription.trim() || null,
          base_price: price,
          capacity,
        });
        setRoomTypes((prev) =>
          prev.map((rt) => (rt.uuid === updated.uuid ? updated : rt))
        );
      } else {
        const created = await roomTypeApi.create({
          name: trimmedName,
          description: typeDescription.trim() || null,
          base_price: price,
          capacity,
        });
        setRoomTypes((prev) => [created, ...prev]);
        if (!roomTypeId) setRoomTypeId(created.id);
      }
      setShowTypeForm(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to save room type.'
      );
    } finally {
      setIsSavingType(false);
    }
  }

  async function handleDeleteRoomType(rt: RoomType) {
    setError(null);
    try {
      await roomTypeApi.remove(rt.uuid);
      setRoomTypes((prev) => prev.filter((item) => item.uuid !== rt.uuid));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete room type.'
      );
    }
  }

  return (
    <AdminShell
      title="Rooms & Room Types"
      subtitle="Manage room inventory, pricing tiers, and availability."
    >
      {() => (
        <div className="space-y-6">
          {/* Top Tabs + Action */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab('rooms')}
                className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === 'rooms'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rooms ({rooms.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('room-types')}
                className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === 'room-types'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Room Types ({roomTypes.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadData()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
              {activeTab === 'rooms' ? (
                <button
                  type="button"
                  onClick={openCreateRoom}
                  disabled={roomTypes.length === 0}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  + Add Room
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateType}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800"
                >
                  + Add Room Type
                </button>
              )}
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

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading rooms &amp; room types...
            </div>
          ) : activeTab === 'rooms' ? (
            <div className="space-y-4">
              {/* Create / Edit Room Form */}
              {showRoomForm && (
                <form
                  onSubmit={handleSaveRoom}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <h2 className="text-base font-semibold text-slate-900">
                    {editingRoom ? `Edit ${editingRoom.name}` : 'New Room'}
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Room Name
                      </label>
                      <input
                        type="text"
                        required
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        placeholder="e.g. 402"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Floor
                      </label>
                      <input
                        type="text"
                        required
                        value={roomFloor}
                        onChange={(e) => setRoomFloor(e.target.value)}
                        placeholder="e.g. 4th Floor"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Room Type
                      </label>
                      <select
                        value={roomTypeId}
                        onChange={(e) => setRoomTypeId(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      >
                        {roomTypes.map((rt) => (
                          <option key={rt.id} value={rt.id}>
                            {rt.name} (${rt.base_price})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={roomAvailable}
                          onChange={(e) => setRoomAvailable(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                        Available for booking
                      </label>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRoomForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingRoom}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {isSavingRoom ? 'Saving...' : 'Save Room'}
                    </button>
                  </div>
                </form>
              )}

              {/* Room Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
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
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="all">All Room Types</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={String(rt.id)}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>

              {filteredRooms.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  {roomTypes.length === 0
                    ? 'Create a Room Type first, then add rooms.'
                    : 'No rooms found for the selected filter.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredRooms.map((room) => {
                    const rt = room.room_type ?? roomTypeMap.get(room.room_type_id);
                    return (
                      <div
                        key={room.uuid}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-mono text-slate-400">
                              Floor {room.floor} · {rt?.name ?? `Type #${room.room_type_id}`}
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                              {room.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleAvailability(room)}
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                              room.is_available
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {room.is_available ? 'Available' : 'Unavailable'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                          <span className="text-slate-500">
                            {rt ? `Up to ${rt.capacity} guests` : '—'}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {rt ? `$${rt.base_price}/night` : '—'}
                          </span>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditRoom(room)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRoom(room)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Create / Edit Room Type Form */}
              {showTypeForm && (
                <form
                  onSubmit={handleSaveRoomType}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <h2 className="text-base font-semibold text-slate-900">
                    {editingRoomType
                      ? `Edit ${editingRoomType.name}`
                      : 'New Room Type'}
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={typeName}
                        onChange={(e) => setTypeName(e.target.value)}
                        placeholder="e.g. Deluxe King"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Base Price ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={typeBasePrice}
                        onChange={(e) => setTypeBasePrice(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Capacity (guests)
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={typeCapacity}
                        onChange={(e) => setTypeCapacity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Description
                      </label>
                      <input
                        type="text"
                        value={typeDescription}
                        onChange={(e) => setTypeDescription(e.target.value)}
                        placeholder="Optional description"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTypeForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingType}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {isSavingType ? 'Saving...' : 'Save Room Type'}
                    </button>
                  </div>
                </form>
              )}

              {roomTypes.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  No room types created yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {roomTypes.map((rt) => (
                    <div
                      key={rt.uuid}
                      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {rt.name}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {rt.description || 'No description provided.'}
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-900">
                          ${rt.base_price}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>Max {rt.capacity} guests</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEditType(rt)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRoomType(rt)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-100"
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
        </div>
      )}
    </AdminShell>
  );
}
