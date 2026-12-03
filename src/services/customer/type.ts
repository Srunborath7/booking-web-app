import type { AuthAccount } from '@/services/auth/type';

export interface Customer {
  id: number;
  uuid: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  date_of_birth?: string | null;
  nationality?: string | null;
  id_number?: string | null;
  is_account: boolean;
  auth_account_id?: number | null;
  is_active: boolean;
  auth_account?: AuthAccount | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CustomerCreatePayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  date_of_birth?: string | null;
  nationality?: string | null;
  id_number?: string | null;
  is_account?: boolean;
  auth_account_id?: number | null;
  is_active?: boolean;
}

export interface CustomerUpdatePayload {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  date_of_birth?: string | null;
  nationality?: string | null;
  id_number?: string | null;
  is_account?: boolean | null;
  auth_account_id?: number | null;
  is_active?: boolean | null;
}

export interface CustomerListParams {
  city?: string;
  country?: string;
  date_of_birth?: string;
  is_account?: boolean;
  is_active?: boolean;
  skip?: number;
  limit?: number;
}
