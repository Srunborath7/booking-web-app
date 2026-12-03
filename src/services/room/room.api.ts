import { httpClient } from '@/services/http/client';
import type {
  Room,
  RoomCreatePayload,
  RoomListParams,
  RoomType,
  RoomTypeCreatePayload,
  RoomTypeListParams,
  RoomTypeUpdatePayload,
  RoomUpdatePayload,
} from './type';

const ROOM_TYPES_BASE = '/api/v1/room-types';
const ROOMS_BASE = '/api/v1/rooms';

function buildQuery(params?: Record<string, string | number | boolean | undefined>): string {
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

export const roomTypeApi = {
  list: (params?: RoomTypeListParams) =>
    httpClient.get<RoomType[]>(
      `${ROOM_TYPES_BASE}/${buildQuery(params as Record<string, string | number | boolean | undefined>)}`
    ),

  getByUuid: (roomTypeUuid: string) =>
    httpClient.get<RoomType>(`${ROOM_TYPES_BASE}/${roomTypeUuid}`),

  create: (payload: RoomTypeCreatePayload) =>
    httpClient.post<RoomType>(`${ROOM_TYPES_BASE}/`, payload),

  update: (roomTypeUuid: string, payload: RoomTypeUpdatePayload) =>
    httpClient.patch<RoomType>(`${ROOM_TYPES_BASE}/${roomTypeUuid}`, payload),

  remove: (roomTypeUuid: string) =>
    httpClient.delete<void>(`${ROOM_TYPES_BASE}/${roomTypeUuid}`),
};

export const roomApi = {
  list: (params?: RoomListParams) =>
    httpClient.get<Room[]>(
      `${ROOMS_BASE}/${buildQuery(params as Record<string, string | number | boolean | undefined>)}`
    ),

  getByUuid: (roomUuid: string) =>
    httpClient.get<Room>(`${ROOMS_BASE}/${roomUuid}`),

  create: (payload: RoomCreatePayload) =>
    httpClient.post<Room>(`${ROOMS_BASE}/`, payload),

  update: (roomUuid: string, payload: RoomUpdatePayload) =>
    httpClient.patch<Room>(`${ROOMS_BASE}/${roomUuid}`, payload),

  remove: (roomUuid: string) =>
    httpClient.delete<void>(`${ROOMS_BASE}/${roomUuid}`),
};
