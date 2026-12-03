export interface RoomType {
  id: number;
  uuid: string;
  name: string;
  description?: string | null;
  base_price: number;
  capacity: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface RoomTypeCreatePayload {
  name: string;
  description?: string | null;
  base_price?: number;
  capacity?: number;
}

export interface RoomTypeUpdatePayload {
  name?: string | null;
  description?: string | null;
  base_price?: number | null;
  capacity?: number | null;
}

export interface RoomTypeListParams {
  min_capacity?: number;
  min_price?: number;
  max_price?: number;
  skip?: number;
  limit?: number;
}

export interface Room {
  id: number;
  uuid: string;
  name: string;
  floor: string;
  room_type_id: number;
  is_available: boolean;
  room_type?: RoomType | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface RoomCreatePayload {
  name: string;
  floor: string;
  room_type_id: number;
  is_available?: boolean;
}

export interface RoomUpdatePayload {
  name?: string | null;
  floor?: string | null;
  room_type_id?: number | null;
  is_available?: boolean | null;
}

export interface RoomListParams {
  room_type_id?: number;
  is_available?: boolean;
  skip?: number;
  limit?: number;
}
