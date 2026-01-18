/**
 * Users API client for admin app
 *
 * Provides functions for user profile operations via admin-api.
 * All operations require authentication via session cookie.
 */

import { get, patch, ApiError } from './base-client';
import type { UserProfile } from './auth-client';

/**
 * Update profile request data
 * Only firstName and lastName can be updated via /me endpoint
 */
export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
}

/**
 * Profile operation result type
 */
export interface ProfileResult {
  success: boolean;
  user?: UserProfile;
  error?: string;
}

/**
 * Get current user's profile
 *
 * Retrieves the authenticated user's profile from admin-api.
 * Requires valid session cookie.
 *
 * @returns Profile result with user data or error
 */
export async function getProfile(): Promise<ProfileResult> {
  try {
    const user = await get<UserProfile>('/api/users/me');

    return {
      success: true,
      user,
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
      error: error instanceof Error ? error.message : 'Failed to load profile',
    };
  }
}

/**
 * Update current user's profile
 *
 * Updates the authenticated user's firstName and/or lastName via admin-api.
 * Other fields (email, role, status) cannot be modified through this endpoint.
 *
 * @param data - Profile update data (firstName, lastName)
 * @returns Profile result with updated user data or error
 */
export async function updateProfile(
  data: UpdateProfileData,
): Promise<ProfileResult> {
  try {
    const user = await patch<UserProfile>('/api/users/me', data);

    return {
      success: true,
      user,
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
      error:
        error instanceof Error ? error.message : 'Failed to update profile',
    };
  }
}

// Re-export ApiError for error handling
export { ApiError };
