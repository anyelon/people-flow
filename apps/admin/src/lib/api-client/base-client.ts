/**
 * Base API client for admin app
 *
 * Provides common functionality for making HTTP requests to admin-api.
 * Handles error responses, credentials (cookies), and common headers.
 */

// Lazy initialization of API base URL
// Defers getConfig() call until first API request to avoid module-level execution issues
// Client-side: uses NEXT_PUBLIC_API_URL environment variable (set at build time)
// Server-side: uses getConfig() to read from APP_ENV-based configuration
let API_BASE_URL: string | null = null;

async function getApiBaseUrl(): Promise<string> {
  if (!API_BASE_URL) {
    // Client-side (browser): use NEXT_PUBLIC_API_URL with localhost fallback
    if (typeof window !== 'undefined') {
      API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    } else {
      // Server-side: use dynamic import to prevent client-side bundling
      const { getConfig } = await import('@my-workspace/config');
      const config = getConfig();
      API_BASE_URL = config.urls.api;
    }
  }
  return API_BASE_URL;
}

/**
 * API error response structure from admin-api
 */
export interface ApiErrorResponse {
  error: {
    message: string;
    code: string;
    statusCode: number;
  };
  timestamp: string;
  path: string;
  requestId: string;
}

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly timestamp?: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static fromResponse(response: ApiErrorResponse): ApiError {
    return new ApiError(
      response.error.message,
      response.error.statusCode,
      response.error.code,
      response.timestamp,
      response.requestId,
    );
  }
}

/**
 * Request options for API calls
 */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Make an HTTP request to admin-api
 *
 * @param endpoint - API endpoint (without base URL)
 * @param options - Request options
 * @returns Response data
 * @throws ApiError if request fails
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;

  const baseUrl = await getApiBaseUrl();
  const url = `${baseUrl}${endpoint}`;
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  console.log(
    `[api-client] ${requestId} ${method} ${endpoint} starting at ${url}`,
  );
  const startTime = Date.now();

  const config: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    // Include credentials (cookies) for session authentication
    credentials: 'include',
  };

  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
    console.log(`[api-client] ${requestId} request body:`, body);
  }

  try {
    const response = await fetch(url, config);
    const duration = Date.now() - startTime;
    console.log(
      `[api-client] ${requestId} response received: ${response.status} (${duration}ms)`,
    );

    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      if (!response.ok) {
        console.error(
          `[api-client] ${requestId} non-JSON error response: ${response.status}`,
        );
        throw new ApiError(
          `Request failed with status ${response.status}`,
          response.status,
          'REQUEST_FAILED',
        );
      }
      return {} as T;
    }

    const data = await response.json();
    console.log(
      `[api-client] ${requestId} JSON data received, ok=${response.ok}`,
    );

    if (!response.ok) {
      // Handle API error response
      console.error(`[api-client] ${requestId} error response:`, data);
      if (data.error) {
        throw ApiError.fromResponse(data as ApiErrorResponse);
      }
      throw new ApiError(
        data.message || 'Request failed',
        response.status,
        'REQUEST_FAILED',
      );
    }

    console.log(`[api-client] ${requestId} success`);
    return data as T;
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(
      `[api-client] ${requestId} failed after ${duration}ms:`,
      error instanceof Error ? error.message : String(error),
    );
    throw error;
  }
}

/**
 * GET request helper
 */
export async function get<T>(endpoint: string): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'GET' });
}

/**
 * POST request helper
 */
export async function post<T>(endpoint: string, body?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'POST', body });
}

/**
 * PUT request helper
 */
export async function put<T>(endpoint: string, body?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'PUT', body });
}

/**
 * PATCH request helper
 */
export async function patch<T>(endpoint: string, body?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'PATCH', body });
}

/**
 * DELETE request helper
 */
export async function del<T>(endpoint: string): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'DELETE' });
}
