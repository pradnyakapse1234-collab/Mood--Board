import type {
  ApiErrorBody,
  ArtworkSearchResponse,
  AuthCredentials,
  AuthResponse,
  BoardDetail,
  BoardPayload,
  BoardSummary,
  CreatePinRequest,
  Pin,
  UpdatePinNoteRequest,
  User,
} from '../types/api';

const TOKEN_STORAGE_KEY = 'mood_board_access_token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors (e.g., restricted browser contexts)
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (!raw || !raw.trim()) {
    throw new ApiError(
      'API base URL is not configured. Set VITE_API_BASE_URL in frontend/.env.',
      0,
    );
  }
  return raw.trim().replace(/\/+$/, '');
}

export function getArtworkImageUrl(imageUrl: string): string {
  const match = imageUrl.match(/\/iiif\/2\/([0-9a-f-]{36})\//i);

  if (!match) {
    return imageUrl;
  }

  return `${getApiBaseUrl()}/images/${match[1]}`;
}

function extractErrorMessage(body: ApiErrorBody | null, status: number): string {
  if (body?.detail) {
    if (typeof body.detail === 'string') {
      return body.detail;
    }
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const messages = body.detail
        .map((item) => item.msg)
        .filter((msg): msg is string => Boolean(msg));
      if (messages.length > 0) {
        return messages.join('. ');
      }
    }
  }

  switch (status) {
    case 400:
      return 'The request could not be processed. Please check your input.';
    case 401:
      return 'Your session has expired or your credentials are invalid.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 422:
      return 'Please verify the entered information and try again.';
    case 502:
      return 'The artwork service is temporarily unavailable. Please try again shortly.';
    default:
      return status >= 500
        ? 'An unexpected server error occurred. Please try again later.'
        : 'Request failed. Please try again.';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options;
  const baseUrl = getApiBaseUrl();

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the server. Please verify the backend is running and VITE_API_BASE_URL is correct.',
      0,
    );
  }

  if (!response.ok) {
    let errorBody: ApiErrorBody | null = null;
    try {
      errorBody = (await response.json()) as ApiErrorBody;
    } catch {
      errorBody = null;
    }

    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(extractErrorMessage(errorBody, response.status), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  auth: {
    register(credentials: AuthCredentials): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: credentials,
        auth: false,
      });
    },

    login(credentials: AuthCredentials): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: credentials,
        auth: false,
      });
    },

    me(signal?: AbortSignal): Promise<User> {
      return request<User>('/auth/me', { signal });
    },
  },

  boards: {
    list(signal?: AbortSignal): Promise<BoardSummary[]> {
      return request<BoardSummary[]>('/boards', { signal });
    },

    get(boardId: number, signal?: AbortSignal): Promise<BoardDetail> {
      return request<BoardDetail>(`/boards/${boardId}`, { signal });
    },

    create(payload: BoardPayload): Promise<BoardSummary> {
      return request<BoardSummary>('/boards', {
        method: 'POST',
        body: payload,
      });
    },

    update(boardId: number, payload: BoardPayload): Promise<BoardSummary> {
      return request<BoardSummary>(`/boards/${boardId}`, {
        method: 'PUT',
        body: payload,
      });
    },

    remove(boardId: number): Promise<void> {
      return request<void>(`/boards/${boardId}`, {
        method: 'DELETE',
      });
    },
  },

  pins: {
    create(boardId: number, payload: CreatePinRequest): Promise<Pin> {
      return request<Pin>(`/boards/${boardId}/pins`, {
        method: 'POST',
        body: payload,
      });
    },

    updateNote(pinId: number, payload: UpdatePinNoteRequest): Promise<Pin> {
      return request<Pin>(`/pins/${pinId}`, {
        method: 'PATCH',
        body: payload,
      });
    },

    remove(pinId: number): Promise<void> {
      return request<void>(`/pins/${pinId}`, {
        method: 'DELETE',
      });
    },
  },

  search: {
    artworks(
      query: string,
      page = 1,
      limit = 12,
      signal?: AbortSignal,
    ): Promise<ArtworkSearchResponse> {
      const safeLimit = Math.min(Math.max(1, limit), 30);
      const params = new URLSearchParams({
        q: query,
        page: String(page),
        limit: String(safeLimit),
      });
      return request<ArtworkSearchResponse>(`/search?${params.toString()}`, { signal });
    },
  },
};
