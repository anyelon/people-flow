/**
 * Base API client for admin app
 *
 * Provides common functionality for making HTTP requests to admin-api.
 * Handles error responses, credentials (cookies), and common headers.
 */

// Lazy initialization of API base URL
// Uses NEXT_PUBLIC_API_URL environment variable with localhost fallback
// NOTE: Next.js apps should NOT import @my-workspace/config - that library is for Node.js services only
let API_BASE_URL: string | null = null;

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    // Use NEXT_PUBLIC_API_URL with localhost fallback
    // Works for both client-side and server-side rendering
    API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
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

  const url = `${getApiBaseUrl()}${endpoint}`;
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
