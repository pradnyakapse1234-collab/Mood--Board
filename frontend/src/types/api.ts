export interface User {
  id: number;
  email: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface BoardSummary {
  id: number;
  title: string;
  description: string | null;
  created_at: string;
  pin_count?: number;
}

export interface BoardPayload {
  title: string;
  description: string;
}

export interface Pin {
  id: number;
  artwork_id: number;
  title: string;
  artist: string | null;
  image_url: string;
  note: string | null;
  created_at: string;
}

export interface BoardDetail {
  id: number;
  title: string;
  description: string | null;
  created_at: string;
  pins: Pin[];
}

export interface CreatePinRequest {
  artwork_id: number;
  title: string;
  artist: string | null;
  image_url: string;
}

export interface UpdatePinNoteRequest {
  note: string;
}

export interface ArtworkSearchResult {
  artwork_id: number;
  title: string;
  artist: string | null;
  image_url: string;
  image_placeholder?: string | null;
}

export interface ArtworkSearchResponse {
  results: ArtworkSearchResult[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface ApiErrorBody {
  detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>;
}
