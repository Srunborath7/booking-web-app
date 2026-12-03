import { ApiError } from '@/types/api.types';
import { logger } from '@/lib/logger';
import { getAccessToken, decodeJwt, endSession, getTenantCode } from '@/lib/session';

export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8010';

export function resolveUrl(rawUrl: string): string {
  if (
    typeof window !== 'undefined' &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return rawUrl
      .replace('//localhost:', `//${window.location.hostname}:`)
      .replace('//127.0.0.1:', `//${window.location.hostname}:`);
  }
  return rawUrl;
}

interface RequestOptions extends RequestInit {
  baseUrl?: string;
  suppressLog?: boolean;
}

async function request<T>(method: string, path: string, options?: RequestOptions): Promise<T> {
  const baseUrl = options?.baseUrl ?? BASE_URL;
  const url = resolveUrl(`${baseUrl}${path}`);

  const token = getAccessToken();
  const payload = token ? decodeJwt(token) : null;
  const tenantCode = payload?.tenant_code ?? getTenantCode();
  const userId = payload?.sub;

  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      method,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(tenantCode ? { 'tenant-code': tenantCode } : {}),
        ...(userId ? { 'user-id': userId } : {}),
        ...options?.headers,
      },
    });
  } catch (cause) {
    logger.error('API request failed', {
      url,
      method,
      cause: cause instanceof Error ? cause.message : String(cause),
    });
    throw new ApiError(0, 'NETWORK_ERROR', 'Network connection failed. Please check your connection.');
  }

  if (!response.ok) {
    let errorBody: {
      code?: string | number;
      message?: string;
      msg?: string;
      detail?: string | Array<{ msg?: string }>;
      details?: Record<string, string[]>;
    } = {};
    try {
      errorBody = await response.json();
    } catch {
      // non-JSON error body
    }
    const error = new ApiError(
      response.status,
      String(errorBody.code ?? 'UNKNOWN_ERROR'),
      errorBody.message ??
        errorBody.msg ??
        (typeof errorBody.detail === 'string' ? errorBody.detail : undefined) ??
        (Array.isArray(errorBody.detail)
          ? errorBody.detail
              .map((item) => item.msg)
              .filter(Boolean)
              .join('; ')
          : undefined) ??
        `Request failed with status ${response.status}`,
      errorBody.details
    );

    if (response.status === 401 && token && !path.includes('/login')) {
      endSession(error.message);
    }
    if (!options?.suppressLog) {
      logger.error('API request failed', {
        url,
        status: response.status,
        code: error.code,
        errorBody,
      });
    }
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const httpClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, { ...options, body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, { ...options, body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, { ...options, body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options),
  upload: <T>(path: string, formData: FormData, options?: RequestOptions) =>
    request<T>('POST', path, { ...options, body: formData }),
};
