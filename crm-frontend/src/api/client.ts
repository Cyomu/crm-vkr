const TOKEN_KEY = 'crm_access_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function apiBase(): string {
  if (import.meta.env.DEV) return '/api';
  const url = import.meta.env.VITE_API_URL;
  if (!url) {
    console.warn('VITE_API_URL не задан, используется /api');
    return '/api';
  }
  return url.replace(/\/$/, '');
}

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export async function api<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const url = `${apiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string>),
  };
  if (init.json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const errBody = data as { message?: string | string[] };
    const msg = Array.isArray(errBody?.message)
      ? errBody.message.join(', ')
      : (errBody?.message ?? res.statusText);
    throw new ApiError(String(msg || `HTTP ${res.status}`), res.status, data);
  }

  if (res.status === 204 || text === '') {
    return undefined as T;
  }
  return data as T;
}
