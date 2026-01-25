/**
 * Server Actions for profile operations
 *
 * These functions run on the server and can be called from Client Components.
 * They use the session cookie to authenticate requests to admin-api.
 *
 * NOTE: Server Actions use environment variables (NEXT_PUBLIC_API_URL) instead of
 * importing @my-workspace/config because Next.js can't bundle Node.js-only libraries.
 */

'use server';

import { cookies } from 'next/headers';
import type { UserProfile } from '@/lib/api-client';
import type { Gender, Address } from '@my-workspace/validation';

// Lazy initialization of API base URL
// Uses NEXT_PUBLIC_API_URL environment variable
// Falls back to APP_ENV to determine default URL if env var not set
let cachedApiBaseUrl: string | null = null;

function getApiBaseUrl(): string {
  if (!cachedApiBaseUrl) {
    // Use NEXT_PUBLIC_API_URL if set, otherwise determine from APP_ENV
    if (process.env.NEXT_PUBLIC_API_URL) {
      cachedApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
    } else {
      // Fallback: determine URL based on APP_ENV
      const appEnv = process.env.APP_ENV || 'local';
      const urlMap: Record<string, string> = {
        local: 'http://localhost:3002',
        ci: 'http://localhost:3002',
        dev: 'https://api-dev.yourapp.com',
        prd: 'https://api.yourapp.com',
      };
      cachedApiBaseUrl = urlMap[appEnv] || 'http://localhost:3002';
    }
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
 * Server Action to update user profile fields.
 * This function can be called directly from form actions.
 *
 * @param data - Profile update data
 * @returns Profile result with updated user data or error
 */
export async function updateProfileAction(data: {
  firstName?: string;
  lastName?: string;
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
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
