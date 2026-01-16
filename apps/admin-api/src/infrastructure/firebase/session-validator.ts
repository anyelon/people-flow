import { Result, success, failure } from '../../domain/types/result';
import { verifySessionCookie } from './firebase-admin';

export interface SessionData {
  uid: string;
  email?: string;
}

/**
 * Validates a Firebase session cookie
 * Returns user ID if valid, error if invalid/expired/revoked
 *
 * @param sessionCookie - Session cookie from HTTP request
 * @returns Result with session data or error
 */
export async function validateSession(
  sessionCookie: string
): Promise<Result<SessionData, Error>> {
  try {
    const decoded = await verifySessionCookie(sessionCookie, true);
    return success({
      uid: decoded.uid,
      email: decoded.email,
    });
  } catch (error) {
    if (error instanceof Error) {
      // Firebase auth errors are wrapped in Error objects
      if (
        error.message.includes('expired') ||
        error.message.includes('invalid') ||
        error.message.includes('revoked')
      ) {
        return failure(
          new Error('Invalid or expired session. Please sign in again.')
        );
      }
      return failure(error);
    }
    return failure(new Error('Unknown error occurred during session validation'));
  }
}
