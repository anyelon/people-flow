import { FastifyRequest, FastifyReply } from 'fastify';
import { validateSession } from '../../firebase/session-validator';
import { UnauthorizedError } from './error-handler';

/**
 * Extended FastifyRequest with authenticated user information
 */
export interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    firebaseUID: string;
    email?: string;
  };
  cookies?: {
    session?: string;
    [key: string]: string | undefined;
  };
}

/**
 * Authentication middleware
 * Validates Firebase session cookie from request headers or cookies
 * Attaches user information to request object if valid
 *
 * Usage:
 *   fastify.get('/protected', { preHandler: authMiddleware }, handler)
 */
export async function authMiddleware(
  request: AuthenticatedRequest,
  _reply: FastifyReply,
): Promise<void> {
  try {
    // Extract session cookie from cookies or Authorization header
    const sessionCookie =
      request.cookies?.session ||
      request.headers.authorization?.replace('Bearer ', '');

    if (!sessionCookie) {
      request.log.warn(
        {
          path: request.url,
          method: request.method,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
        },
        'Unauthorized access attempt: No session cookie provided',
      );
      throw new UnauthorizedError('No session cookie provided');
    }

    // Validate session cookie with Firebase
    const result = await validateSession(sessionCookie);

    if (!result.success) {
      request.log.warn(
        {
          path: request.url,
          method: request.method,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          reason: 'invalid_or_expired_session',
        },
        'Unauthorized access attempt: Invalid or expired session cookie',
      );
      throw new UnauthorizedError('Invalid or expired session cookie');
    }

    // Attach user information to request
    request.user = {
      firebaseUID: result.data.uid,
      email: result.data.email,
    };

    // Log successful authentication for audit
    request.log.info(
      {
        userId: result.data.uid,
        email: result.data.email,
        path: request.url,
        method: request.method,
      },
      'User authenticated successfully',
    );

    // Continue to next handler
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }

    // Log unexpected errors
    request.log.error(
      { error, requestId: request.id },
      'Auth middleware error',
    );
    throw new UnauthorizedError('Authentication failed');
  }
}

/**
 * Optional authentication middleware
 * Does not throw error if session is invalid, but still attaches user if valid
 * Useful for endpoints that have different behavior for authenticated users
 */
export async function optionalAuthMiddleware(
  request: AuthenticatedRequest,
  _reply: FastifyReply,
): Promise<void> {
  try {
    const sessionCookie =
      request.cookies?.session ||
      request.headers.authorization?.replace('Bearer ', '');

    if (!sessionCookie) {
      return; // No session, continue without user
    }

    const result = await validateSession(sessionCookie);

    if (result.success) {
      request.user = {
        firebaseUID: result.data.uid,
        email: result.data.email,
      };
    }
  } catch (error) {
    // Silently fail for optional auth
    request.log.debug({ error, requestId: request.id }, 'Optional auth failed');
  }
}
