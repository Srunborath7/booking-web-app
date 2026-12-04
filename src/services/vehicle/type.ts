export interface Vehicle {
  id: number;
  uuid: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  license_plate: string;
  vehicle_type: string;
  color?: string | null;
  seats: number;
  price_per_day: number;
  description?: string | null;
  is_available: boolean;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface VehicleCreatePayload {
  name: string;
  brand: string;
  model: string;
  year: number;
  license_plate: string;
  vehicle_type: string;
  color?: string | null;
  seats?: number;
  price_per_day?: number;
  description?: string | null;
  is_available?: boolean;
  is_active?: boolean;
}

export interface VehicleUpdatePayload {
  name?: string | null;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  license_plate?: string | null;
  vehicle_type?: string | null;
  color?: string | null;
  seats?: number | null;
  price_per_day?: number | null;
  description?: string | null;
  is_available?: boolean | null;
  is_active?: boolean | null;
}

export interface VehicleListParams {
  name?: string;
  brand?: string;
  model?: string;
  year?: number;
  license_plate?: string;
  vehicle_type?: string;
  color?: string;
  seats?: number;
  price_per_day?: number;
  is_available?: boolean;
  status?: boolean;
  skip?: number;
  limit?: number;
}
