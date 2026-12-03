import { httpClient } from '@/services/http/client';
import type {
  Customer,
  CustomerCreatePayload,
  CustomerListParams,
  CustomerUpdatePayload,
} from './type';

const CUSTOMERS_BASE = '/api/v1/customers';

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

export const customerApi = {
  list: (params?: CustomerListParams) =>
    httpClient.get<Customer[]>(
      `${CUSTOMERS_BASE}/${buildQuery(
        params as Record<string, string | number | boolean | undefined>
      )}`
    ),

  getByUuid: (customerUuid: string) =>
    httpClient.get<Customer>(`${CUSTOMERS_BASE}/${customerUuid}`),

  create: (payload: CustomerCreatePayload) =>
    httpClient.post<Customer>(`${CUSTOMERS_BASE}/`, payload),

  update: (customerUuid: string, payload: CustomerUpdatePayload) =>
    httpClient.patch<Customer>(`${CUSTOMERS_BASE}/${customerUuid}`, payload),

  remove: (customerUuid: string) =>
    httpClient.delete<void>(`${CUSTOMERS_BASE}/${customerUuid}`),
};
