import { httpClient } from '@/services/http/client';
import type {
  AuthAccount,
  LoginPayload,
  RegisterPayload,
  TokenResponse,
} from './type';

const AUTH_BASE = '/api/v1/auth';

export const authApi = {
  login: (payload: LoginPayload) =>
    httpClient.post<TokenResponse>(`${AUTH_BASE}/login`, payload),

  register: (payload: RegisterPayload) =>
    httpClient.post<AuthAccount>(`${AUTH_BASE}/`, payload),

  me: () => httpClient.get<AuthAccount>(`${AUTH_BASE}/me`),
};
