export interface Hotel {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  star_rating: number;
  description?: string | null;
  status: boolean;
  always_open: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface HotelCreatePayload {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  star_rating?: number;
  description?: string | null;
  status?: boolean;
  always_open?: boolean;
}

export interface HotelUpdatePayload {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  star_rating?: number | null;
  description?: string | null;
  status?: boolean | null;
  always_open?: boolean | null;
}

export interface HotelListParams {
  city?: string;
  country?: string;
  min_star_rating?: number;
  status?: boolean;
  always_open?: boolean;
  skip?: number;
  limit?: number;
}
