import { httpClient } from '@/services/http/client';
import type {
  Hotel,
  HotelCreatePayload,
  HotelListParams,
  HotelUpdatePayload,
} from './type';

const HOTELS_BASE = '/api/v1/hotels';

function buildQuery(
  params?: Record<string, string | number | boolean | undefined>
): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const hotelApi = {
  list: (params?: HotelListParams) =>
    httpClient.get<Hotel[]>(
      `${HOTELS_BASE}/${buildQuery(
        params as Record<string, string | number | boolean | undefined>
      )}`
    ),

  getByUuid: (hotelUuid: string) =>
    httpClient.get<Hotel>(`${HOTELS_BASE}/${hotelUuid}`),

  create: (payload: HotelCreatePayload) =>
    httpClient.post<Hotel>(`${HOTELS_BASE}/`, payload),

  update: (hotelUuid: string, payload: HotelUpdatePayload) =>
    httpClient.patch<Hotel>(`${HOTELS_BASE}/${hotelUuid}`, payload),

  remove: (hotelUuid: string) =>
    httpClient.delete<void>(`${HOTELS_BASE}/${hotelUuid}`),
};
