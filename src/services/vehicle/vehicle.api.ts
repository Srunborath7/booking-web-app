import { httpClient } from '@/services/http/client';
import type {
  Vehicle,
  VehicleCreatePayload,
  VehicleListParams,
  VehicleUpdatePayload,
} from './type';

const VEHICLE_BASE = '/api/v1/vehicle';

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

export const vehicleApi = {
  list: (params?: VehicleListParams) =>
    httpClient.get<Vehicle[]>(
      `${VEHICLE_BASE}/${buildQuery(
        params as Record<string, string | number | boolean | undefined>
      )}`
    ),

  getByUuid: (uuid: string) =>
    httpClient.get<Vehicle>(`${VEHICLE_BASE}/${encodeURIComponent(uuid)}`),

  create: (payload: VehicleCreatePayload) =>
    httpClient.post<Vehicle>(`${VEHICLE_BASE}/`, payload),

  update: (uuid: string, payload: VehicleUpdatePayload) =>
    httpClient.patch<Vehicle>(
      `${VEHICLE_BASE}/${encodeURIComponent(uuid)}?vehicle_uuid=${encodeURIComponent(uuid)}`,
      payload
    ),

  remove: (uuid: string) =>
    httpClient.delete<void>(
      `${VEHICLE_BASE}/${encodeURIComponent(uuid)}?vehicle_uuid=${encodeURIComponent(uuid)}`
    ),
};
