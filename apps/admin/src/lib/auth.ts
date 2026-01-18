/**
 * Authentication module for admin app
 *
 * Provides authentication functions that communicate with admin-api.
 * Uses Firebase session cookies for session management.
 */

import type {
  User,
  AuthCredentials,
  SignupData,
  AuthResult,
} from './auth-types';
import * as authClient from './api-client/auth-client';

/**
 * Get current logged-in user from session
 *
 * Makes an API call to validate the session cookie and retrieve user profile.
 * Returns null if not authenticated or session expired.
 */
export async function getCurrentUser(): Promise<User | null> {
  const session = await authClient.getSession();
  if (!session) {
    return null;
  }

  return {
    id: session.id,
    firebaseUid: session.firebaseUid,
    email: session.email,
    firstName: session.firstName,
    lastName: session.lastName,
    role: session.role,
    status: session.status,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

/**
 * Login with email and password
 *
 * Authenticates with admin-api which verifies credentials with Firebase
 * and creates a session cookie.
 */
export async function login(credentials: AuthCredentials): Promise<AuthResult> {
  const result = await authClient.signIn({
    email: credentials.email,
    password: credentials.password,
  });

  if (!result.success) {
    return {
      success: false,
      error: result.error || 'Login failed',
    };
  }

  if (!result.user) {
    return {
      success: false,
      error: 'Login succeeded but no user data returned',
    };
  }

  return {
    success: true,
    user: {
      id: result.user.id,
      firebaseUid: result.user.firebaseUid,
      email: result.user.email,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      role: result.user.role,
      status: result.user.status,
      createdAt: result.user.createdAt,
      updatedAt: result.user.updatedAt,
    },
  };
}

/**
 * Signup a new user
 *
 * Creates a Firebase account and MongoDB profile via admin-api.
 * On success, user is automatically signed in with session cookie.
 */
export async function signup(data: SignupData): Promise<AuthResult> {
  const result = await authClient.signUp({
    email: data.email,
    password: data.password,
    firstName: data.firstName,
    lastName: data.lastName,
  });

  if (!result.success) {
    return {
      success: false,
      error: result.error || 'Signup failed',
    };
  }

  if (!result.user) {
    return {
      success: false,
      error: 'Signup succeeded but no user data returned',
    };
  }

  return {
    success: true,
    user: {
      id: result.user.id,
      firebaseUid: result.user.firebaseUid,
      email: result.user.email,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      role: result.user.role,
      status: result.user.status,
      createdAt: result.user.createdAt,
      updatedAt: result.user.updatedAt,
    },
    error: result.error, // May contain warning about auto-signin failure
  };
}

/**
 * Logout current user
 *
 * Clears the session cookie via admin-api.
 */
export async function logout(): Promise<void> {
  await authClient.signOut();
}

/**
 * Check if user is authenticated
 *
 * Quick check to see if valid session exists.
 */
export async function isAuthenticated(): Promise<boolean> {
  return authClient.isAuthenticated();
}

/**
 * Clear current user session
 *
 * Alias for logout to maintain backwards compatibility.
 */
export async function clearCurrentUser(): Promise<void> {
  await logout();
}
