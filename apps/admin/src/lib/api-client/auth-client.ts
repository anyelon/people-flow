/**
 * Authentication API client for admin app
 *
 * Provides functions for user authentication operations via admin-api.
 * Uses Firebase session cookies for session management.
 */

import { post, get, ApiError } from './base-client';
import type { Gender, Address } from '@my-workspace/validation';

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
  // Extended profile fields
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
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
    console.log('[auth-client] Starting sign-up for email:', data.email);
    const startTime = Date.now();

    const user = await post<UserProfile>('/api/auth/sign-up', data);
    console.log('[auth-client] Sign-up API response received:', {
      duration: Date.now() - startTime,
      userId: user.id,
    });

    // After sign-up, sign in to get session cookie
    console.log('[auth-client] Starting automatic sign-in after sign-up');
    const signInStart = Date.now();
    const signInResult = await signIn({
      email: data.email,
      password: data.password,
    });
    console.log('[auth-client] Sign-in API response received:', {
      duration: Date.now() - signInStart,
      success: signInResult.success,
      hasSession: !!signInResult.user,
    });

    if (!signInResult.success) {
      // Sign-up succeeded but sign-in failed - user exists but not authenticated
      console.warn(
        '[auth-client] Sign-up succeeded but auto sign-in failed:',
        signInResult.error,
      );
      return {
        success: true,
        user,
        error:
          'Account created but automatic sign-in failed. Please sign in manually.',
      };
    }

    if (!signInResult.user) {
      console.error('[auth-client] Sign-in result missing user data');
      return {
        success: true,
        user,
        error: 'Account created but session user data unavailable.',
      };
    }

    console.log('[auth-client] Sign-up complete with session:', {
      userId: signInResult.user.id,
    });
    return {
      success: true,
      user: signInResult.user,
    };
  } catch (error) {
    console.error(
      '[auth-client] Sign-up error:',
      error instanceof Error ? error.message : String(error),
    );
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
