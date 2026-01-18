/**
 * Authentication API client for admin app
 *
 * Provides functions for user authentication operations via admin-api.
 * Uses Firebase session cookies for session management.
 */

import { post, get, ApiError } from './base-client';

/**
 * User profile returned from API
 */
export interface UserProfile {
  id: string;
  firebaseUid: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Sign-up request data
 */
export interface SignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * Sign-in request data
 */
export interface SignInData {
  email: string;
  password: string;
}

/**
 * Sign-in response from API
 */
export interface SignInResponse {
  user: UserProfile;
  expiresIn: number;
}

/**
 * Authentication result type
 */
export interface AuthResult {
  success: boolean;
  user?: UserProfile;
  error?: string;
}

/**
 * Sign up a new user
 *
 * Creates a Firebase account and MongoDB profile via admin-api.
 * On success, user is automatically signed in with session cookie.
 *
 * @param data - Sign-up data (email, password, firstName, lastName)
 * @returns Authentication result
 */
export async function signUp(data: SignUpData): Promise<AuthResult> {
  try {
    const user = await post<UserProfile>('/api/auth/sign-up', data);

    // After sign-up, sign in to get session cookie
    const signInResult = await signIn({
      email: data.email,
      password: data.password,
    });

    if (!signInResult.success) {
      // Sign-up succeeded but sign-in failed - user exists but not authenticated
      return {
        success: true,
        user,
        error:
          'Account created but automatic sign-in failed. Please sign in manually.',
      };
    }

    return {
      success: true,
      user: signInResult.user,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        success: false,
        error: error.message,
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Sign-up failed',
    };
  }
}

/**
 * Sign in an existing user
 *
 * Authenticates with admin-api and receives session cookie.
 * Session cookie is automatically stored by browser.
 *
 * @param data - Sign-in data (email, password)
 * @returns Authentication result
 */
export async function signIn(data: SignInData): Promise<AuthResult> {
  try {
    const response = await post<SignInResponse>('/api/auth/sign-in', data);

    return {
      success: true,
      user: response.user,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        success: false,
        error: error.message,
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Sign-in failed',
    };
  }
}

/**
 * Sign out current user
 *
 * Clears the session cookie via admin-api.
 *
 * @returns True if sign-out was successful
 */
export async function signOut(): Promise<boolean> {
  try {
    await post('/api/auth/sign-out', {});
    return true;
  } catch {
    // Even if the API call fails, we consider the user signed out locally
    return true;
  }
}

/**
 * Get current session
 *
 * Validates session cookie and retrieves user profile.
 * Returns null if not authenticated or session expired.
 *
 * @returns User profile or null
 */
export async function getSession(): Promise<UserProfile | null> {
  try {
    const user = await get<UserProfile>('/api/auth/session');
    return user;
  } catch {
    // Session invalid or expired
    return null;
  }
}

/**
 * Check if user is authenticated
 *
 * Quick check to see if valid session exists.
 *
 * @returns True if authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return session !== null;
}

// Re-export ApiError for error handling
export { ApiError };
