/**
 * Auth API Client
 *
 * Client for communicating with the admin-api authentication endpoints.
 * Uses fetch with credentials to maintain session cookies across requests.
 */

// Lazy initialization of API base URL
// Uses NEXT_PUBLIC_API_URL environment variable with localhost fallback
// NOTE: Next.js apps should NOT import @my-workspace/config - that library is for Node.js services only
let cachedApiBaseUrl: string | null = null;

function getApiBaseUrl(): string {
  if (!cachedApiBaseUrl) {
    // Use NEXT_PUBLIC_API_URL with localhost fallback
    // Works for both client-side and server-side rendering
    cachedApiBaseUrl =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
  }
  return cachedApiBaseUrl;
}

const API_PATH = '/api';

interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  createdAt?: string;
}

interface AuthResponse {
  user: User;
  sessionToken?: string;
}

type Result<T> =
  | { success: true; data: T }
  | { success: false; error: ApiError };

interface SignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface SignInData {
  email: string;
  password: string;
}

async function handleResponse<T>(response: Response): Promise<Result<T>> {
  const data = await response.json();

  if (!response.ok) {
    return {
      success: false,
      error: data.error || {
        message: 'An unexpected error occurred',
        code: 'UNKNOWN_ERROR',
        statusCode: response.status,
      },
    };
  }

  return {
    success: true,
    data: data.data || data,
  };
}

async function handleNetworkError(error: unknown): Promise<Result<never>> {
  const message = error instanceof Error ? error.message : 'Network error';
  return {
    success: false,
    error: {
      message,
      code: 'NETWORK_ERROR',
      statusCode: 0,
    },
  };
}

/**
 * Sign up a new user
 */
async function signUp(data: SignUpData): Promise<Result<AuthResponse>> {
  try {
    const response = await fetch(`${getApiBaseUrl()}${API_PATH}/auth/sign-up`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    return handleResponse<AuthResponse>(response);
  } catch (error) {
    return handleNetworkError(error);
  }
}

/**
 * Sign in an existing user
 */
async function signIn(data: SignInData): Promise<Result<AuthResponse>> {
  try {
    const response = await fetch(`${getApiBaseUrl()}${API_PATH}/auth/sign-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    return handleResponse<AuthResponse>(response);
  } catch (error) {
    return handleNetworkError(error);
  }
}

/**
 * Sign out the current user
 */
async function signOut(): Promise<Result<void>> {
  try {
    const response = await fetch(
      `${getApiBaseUrl()}${API_PATH}/auth/sign-out`,
      {
        method: 'POST',
        credentials: 'include',
      },
    );

    return handleResponse<void>(response);
  } catch (error) {
    return handleNetworkError(error);
  }
}

/**
 * Get the current user's profile
 */
async function getProfile(): Promise<Result<User>> {
  try {
    const response = await fetch(`${getApiBaseUrl()}${API_PATH}/users/me`, {
      method: 'GET',
      credentials: 'include',
    });

    return handleResponse<User>(response);
  } catch (error) {
    return handleNetworkError(error);
  }
}

export const authClient = {
  signUp,
  signIn,
  signOut,
  getProfile,
};

export type { SignUpData, SignInData, User, AuthResponse, ApiError, Result };
