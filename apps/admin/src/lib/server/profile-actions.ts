/**
 * Server Actions for profile operations
 *
 * These functions run on the server and can be called from Client Components.
 * They use the session cookie to authenticate requests to admin-api.
 */

'use server';

import { cookies } from 'next/headers';
import { getConfig } from '@my-workspace/config';
import type { UserProfile } from '@/lib/api-client';

// Lazy initialization of API base URL
// Defers getConfig() call until first Server Action execution
let cachedApiBaseUrl: string | null = null;

function getApiBaseUrl(): string {
  if (!cachedApiBaseUrl) {
    const config = getConfig();
    cachedApiBaseUrl = config.urls.api;
  }
  return cachedApiBaseUrl;
}

interface ProfileResult {
  success: boolean;
  user?: UserProfile;
  error?: string;
}

/**
 * Get user profile server-side
 *
 * Fetches profile from admin-api using the session cookie.
 * This function runs on the server and has access to httpOnly cookies.
 *
 * @returns Profile result with user data or error
 */
export async function getProfileServerSide(): Promise<ProfileResult> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie) {
      return {
        success: false,
        error: 'Not authenticated',
      };
    }

    const response = await fetch(`${getApiBaseUrl()}/api/users/me`, {
      method: 'GET',
      headers: {
        Cookie: `session=${sessionCookie.value}`,
      },
      cache: 'no-store', // Always fetch fresh data
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.error?.message || 'Failed to load profile',
      };
    }

    const user = await response.json();

    return {
      success: true,
      user,
    };
  } catch (error) {
    console.error('[profile-actions] Error fetching profile:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load profile',
    };
  }
}

/**
 * Update user profile
 *
 * Server Action to update user's firstName and/or lastName.
 * This function can be called directly from form actions.
 *
 * @param data - Profile update data
 * @returns Profile result with updated user data or error
 */
export async function updateProfileAction(data: {
  firstName?: string;
  lastName?: string;
}): Promise<ProfileResult> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie) {
      return {
        success: false,
        error: 'Not authenticated',
      };
    }

    const response = await fetch(`${getApiBaseUrl()}/api/users/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `session=${sessionCookie.value}`,
      },
      body: JSON.stringify(data),
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.error?.message || 'Failed to update profile',
      };
    }

    const user = await response.json();

    return {
      success: true,
      user,
    };
  } catch (error) {
    console.error('[profile-actions] Error updating profile:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to update profile',
    };
  }
}
