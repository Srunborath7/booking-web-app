export type AccountRole = 'customer' | 'staff' | 'admin';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  role?: AccountRole;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthAccount {
  id: number;
  uuid: string;
  username: string;
  email: string;
  role: AccountRole;
  created_at?: string | null;
  updated_at?: string | null;
}
