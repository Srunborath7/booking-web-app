'use client';

import { useState, type FormEvent } from 'react';
import { CalendarIcon, CloseIcon, UsersIcon } from './website-icons';

export interface ClientRoom {
  id: string;
  number: string;
  name: string;
  category: string;
  pricePerNight: number;
  maxGuests: number;
  bedType: string;
  rating: number;
  location: string;
  description: string;
  accentGradient: string;
}

interface RoomBookingModalProps {
  room: ClientRoom;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  onClose: () => void;
  onConfirm: (details: {
    room: ClientRoom;
    checkIn: string;
    checkOut: string;
    guests: number;
    nights: number;
    total: number;
    notes: string;
  }) => void;
}

function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffMs = end.getTime() - start.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return days > 0 ? days : 1;
}

export function RoomBookingModal({
  room,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  onClose,
  onConfirm,
}: RoomBookingModalProps) {
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(Math.min(initialGuests, room.maxGuests));
  const [notes, setNotes] = useState('');

  const nights = calculateNights(checkIn, checkOut);
  const total = nights * room.pricePerNight;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onConfirm({
      room,
      checkIn,
      checkOut,
      guests,
      nights,
      total,
      notes: notes.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
              {room.category} · Room {room.number}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-0.5 text-lg font-semibold text-slate-900"
            >
              Reserve {room.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="modal-checkin"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
              >
                <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                Check-in
              </label>
              <input
                id="modal-checkin"
                type="date"
                required
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="modal-checkout"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
              >
                <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                Check-out
              </label>
              <input
                id="modal-checkout"
                type="date"
                required
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="modal-guests"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <UsersIcon className="h-3.5 w-3.5 text-slate-400" />
              Guests (max {room.maxGuests})
            </label>
            <select
              id="modal-guests"
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
            >
              {Array.from({ length: room.maxGuests }, (_, i) => i + 1).map(
                (count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'Guest' : 'Guests'}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="modal-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Special requests (optional)
            </label>
            <textarea
              id="modal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Late check-in, high floor, extra pillows..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                ${room.pricePerNight} × {nights}{' '}
                {nights === 1 ? 'night' : 'nights'}
              </span>
              <span>${total.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
              <span>Total</span>
              <span>${total.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-slate-800 transition-colors"
            >
              Confirm reservation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
