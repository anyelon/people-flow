import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getDatabase } from '../../database/mongodb-connection';
import { getFirebaseAuth } from '../../firebase/firebase-admin';
import { MongoUserRepository } from '../../repositories/mongo-user-repository';
import { AuthService } from '../../../application/services/auth-service';
import { SignUpRequest } from '../../../application/dtos/sign-up.dto';
import { SignInRequest } from '../../../application/dtos/sign-in.dto';
import { signUpFormSchema, signInFormSchema } from '@my-workspace/validation';

// Session cookie configuration
const SESSION_COOKIE_NAME = 'session';
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24; // 24 hours in seconds

/**
 * Sign-up request schema for OpenAPI documentation
 * Runtime validation uses Zod schemas from @my-workspace/validation
 */
const signUpRequestSchema = {
  type: 'object',
  required: ['email', 'password', 'firstName', 'lastName'],
  properties: {
    email: {
      type: 'string',
      format: 'email',
      description: 'User email address (normalized to lowercase)',
    },
    password: {
      type: 'string',
      minLength: 8,
      description:
        'Password (minimum 8 characters, uppercase, lowercase, number, special character)',
    },
    firstName: {
      type: 'string',
      minLength: 1,
      maxLength: 50,
      description:
        'First name (1-50 characters, alphabetic characters, spaces, hyphens, apostrophes)',
    },
    lastName: {
      type: 'string',
      minLength: 1,
      maxLength: 50,
      description:
        'Last name (1-50 characters, alphabetic characters, spaces, hyphens, apostrophes)',
    },
  },
} as const;

/**
 * User profile response schema for OpenAPI
 */
const userProfileResponseSchema = {
  type: 'object',
  required: [
    'id',
    'firebaseUid',
    'email',
    'firstName',
    'lastName',
    'role',
    'status',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: {
      type: 'string',
      description: 'MongoDB document ID',
    },
    firebaseUid: {
      type: 'string',
      description: 'Firebase Authentication UID',
    },
    email: {
      type: 'string',
      format: 'email',
      description: 'User email address',
    },
    firstName: {
      type: 'string',
      description: 'User first name',
    },
    lastName: {
      type: 'string',
      description: 'User last name',
    },
    role: {
      type: 'string',
      description: 'User role (RBAC)',
    },
    status: {
      type: 'string',
      enum: ['active', 'inactive'],
      description: 'Account status',
    },
    createdAt: {
      type: 'string',
      format: 'date-time',
      description: 'Profile creation timestamp',
    },
    updatedAt: {
      type: 'string',
      format: 'date-time',
      description: 'Last profile update timestamp',
    },
  },
} as const;

/**
 * Register authentication routes
 *
 * @param fastify - Fastify instance
 */
export async function registerAuthRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  /**
   * POST /api/auth/sign-up
   *
   * Create new user account with Firebase Authentication and MongoDB profile
   */
  fastify.post<{
    Body: SignUpRequest;
  }>(
    '/api/auth/sign-up',
    {
      schema: {
        tags: ['auth'],
        summary: 'Sign up new user',
        description:
          'Creates a new user account with Firebase Authentication and MongoDB profile. Assigns default "user" role.',
        body: signUpRequestSchema,
        response: {
          201: {
            description: 'User created successfully',
            ...userProfileResponseSchema,
          },
          400: {
            description: 'Validation error',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
          409: {
            description: 'Email already exists',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
          500: {
            description: 'Server error',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SignUpRequest }>,
      reply: FastifyReply,
    ) => {
      // Validate request body using Zod schema
      const validationResult = signUpFormSchema.safeParse(request.body);

      if (!validationResult.success) {
        return reply.code(400).send({
          error: {
            message: validationResult.error.issues[0].message,
            code: 'VALIDATION_ERROR',
            statusCode: 400,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const db = getDatabase();
      const firebaseAuth = getFirebaseAuth();

      const userRepository = new MongoUserRepository(db);
      const authService = new AuthService(firebaseAuth, userRepository);

      const result = await authService.signUp(validationResult.data);

      if (!result.success) {
        const errorMessage = result.error.message;

        // Check for specific error types
        if (
          errorMessage.includes('email') &&
          errorMessage.includes('already')
        ) {
          return reply.code(409).send({
            error: {
              message: errorMessage,
              code: 'EMAIL_ALREADY_EXISTS',
              statusCode: 409,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            requestId: request.id,
          });
        }

        if (
          errorMessage.includes('required') ||
          errorMessage.includes('invalid') ||
          errorMessage.includes('must')
        ) {
          return reply.code(400).send({
            error: {
              message: errorMessage,
              code: 'VALIDATION_ERROR',
              statusCode: 400,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            requestId: request.id,
          });
        }

        // Generic server error
        return reply.code(500).send({
          error: {
            message: errorMessage,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      return reply.code(201).send(result.data);
    },
  );

  /**
   * POST /api/auth/sign-in
   *
   * Sign in existing user with email and password
   * Returns session cookie for subsequent authenticated requests
   */
  fastify.post<{
    Body: SignInRequest;
  }>(
    '/api/auth/sign-in',
    {
      schema: {
        tags: ['auth'],
        summary: 'Sign in existing user',
        description:
          'Authenticates user with email and password. Returns session cookie for subsequent requests.',
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            password: {
              type: 'string',
              minLength: 1,
              description: 'User password',
            },
          },
        },
        response: {
          200: {
            description: 'Sign-in successful',
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  firebaseUid: { type: 'string' },
                  email: { type: 'string' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  role: { type: 'string' },
                  status: { type: 'string' },
                },
              },
              expiresIn: { type: 'number' },
            },
          },
          401: {
            description: 'Invalid credentials',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
          400: {
            description: 'Validation error',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SignInRequest }>,
      reply: FastifyReply,
    ) => {
      // Validate request body using Zod schema
      const validationResult = signInFormSchema.safeParse(request.body);

      if (!validationResult.success) {
        return reply.code(400).send({
          error: {
            message: validationResult.error.issues[0].message,
            code: 'VALIDATION_ERROR',
            statusCode: 400,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const db = getDatabase();
      const firebaseAuth = getFirebaseAuth();

      const userRepository = new MongoUserRepository(db);
      const authService = new AuthService(firebaseAuth, userRepository);

      const result = await authService.signIn(validationResult.data);

      if (!result.success) {
        const errorMessage = result.error.message;

        // Determine appropriate status code
        const isAuthError =
          errorMessage.includes('Invalid email') ||
          errorMessage.includes('Invalid password') ||
          errorMessage.includes('disabled');

        const statusCode = isAuthError ? 401 : 400;
        const errorCode = isAuthError
          ? 'AUTHENTICATION_FAILED'
          : 'SIGN_IN_ERROR';

        return reply.code(statusCode).send({
          error: {
            message: errorMessage,
            code: errorCode,
            statusCode,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      // Set session cookie
      // Note: In development, admin (port 3001) and admin-api (port 3002) are technically
      // cross-origin (different ports = different origins). However, we use sameSite: 'lax'
      // with domain: 'localhost' which allows cookies to be sent on same-site navigations.
      // The key is using the same domain for both origins.
      reply.setCookie(SESSION_COOKIE_NAME, result.data.sessionCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_COOKIE_MAX_AGE,
        domain: process.env.NODE_ENV === 'production' ? undefined : 'localhost',
      });

      // Return user data (without the session cookie in response body)
      return reply.code(200).send({
        user: result.data.user,
        expiresIn: result.data.expiresIn,
      });
    },
  );

  /**
   * GET /api/auth/session
   *
   * Validate current session and return user profile
   * Used by frontend to check if user is authenticated
   */
  fastify.get(
    '/api/auth/session',
    {
      schema: {
        tags: ['auth'],
        summary: 'Get current session',
        description:
          'Validates session cookie and returns user profile if authenticated.',
        response: {
          200: {
            description: 'Session valid',
            ...userProfileResponseSchema,
          },
          401: {
            description: 'Not authenticated or session expired',
            type: 'object',
            properties: {
              error: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'number' },
                },
              },
              timestamp: { type: 'string' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Get session cookie from request
      const sessionCookie =
        request.cookies[SESSION_COOKIE_NAME] ||
        request.headers.authorization?.replace('Bearer ', '');

      if (!sessionCookie) {
        return reply.code(401).send({
          error: {
            message: 'Not authenticated',
            code: 'NOT_AUTHENTICATED',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const db = getDatabase();
      const firebaseAuth = getFirebaseAuth();

      const userRepository = new MongoUserRepository(db);
      const authService = new AuthService(firebaseAuth, userRepository);

      const result = await authService.getSession(sessionCookie);

      if (!result.success) {
        // Clear invalid session cookie - must use same settings as when cookie was set
        reply.clearCookie(SESSION_COOKIE_NAME, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          domain:
            process.env.NODE_ENV === 'production' ? undefined : 'localhost',
        });

        return reply.code(401).send({
          error: {
            message: result.error.message,
            code: 'SESSION_INVALID',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      return reply.code(200).send(result.data);
    },
  );

  /**
   * POST /api/auth/sign-out
   *
   * Sign out current user by clearing session cookie
   */
  fastify.post(
    '/api/auth/sign-out',
    {
      schema: {
        tags: ['auth'],
        summary: 'Sign out current user',
        description: 'Clears the session cookie to sign out the user.',
        response: {
          200: {
            description: 'Sign-out successful',
            type: 'object',
            properties: {
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Get session cookie to revoke Firebase tokens
      const sessionCookie =
        request.cookies[SESSION_COOKIE_NAME] ||
        request.headers.authorization?.replace('Bearer ', '');

      // Revoke Firebase refresh tokens if we have a valid session
      if (sessionCookie) {
        const db = getDatabase();
        const firebaseAuth = getFirebaseAuth();
        const userRepository = new MongoUserRepository(db);
        const authService = new AuthService(firebaseAuth, userRepository);

        // This invalidates the session in Firebase
        await authService.signOut(sessionCookie);
      }

      // Clear session cookie - must use same settings as when cookie was set
      reply.clearCookie(SESSION_COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        domain: process.env.NODE_ENV === 'production' ? undefined : 'localhost',
      });

      return reply.code(200).send({
        message: 'Signed out successfully',
      });
    },
  );
}
