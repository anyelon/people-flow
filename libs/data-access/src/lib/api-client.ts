import type { ApiResponse, ApiError } from '@my-workspace/shared';
import { API_BASE_URL, HTTP_STATUS } from '@my-workspace/shared';

/**
 * Base API client for making HTTP requests
 * Pure functions with no side effects for testability
 */

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: unknown;
};

class ApiClientError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as ApiError;
    throw new ApiClientError(
      errorData.message || 'Request failed',
      response.status,
      errorData
    );
  }

  return response.json() as Promise<T>;
}

export async function fetchFromApi<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', headers = {}, body } = options;

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint}`;

  const config: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(url, config);
  return handleResponse<T>(response);
}

export async function get<T>(endpoint: string): Promise<T> {
  return fetchFromApi<T>(endpoint, { method: 'GET' });
}

export async function post<T>(endpoint: string, body: unknown): Promise<T> {
  return fetchFromApi<T>(endpoint, { method: 'POST', body });
}

export async function put<T>(endpoint: string, body: unknown): Promise<T> {
  return fetchFromApi<T>(endpoint, { method: 'PUT', body });
}

export async function del<T>(endpoint: string): Promise<T> {
  return fetchFromApi<T>(endpoint, { method: 'DELETE' });
}

export { ApiClientError, HTTP_STATUS };
export type { RequestOptions };
