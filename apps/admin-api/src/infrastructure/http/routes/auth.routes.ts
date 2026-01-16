import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getDatabase } from '../../database/mongodb-connection';
import { getFirebaseAuth } from '../../firebase/firebase-admin';
import { MongoUserRepository } from '../../repositories/mongo-user-repository';
import { AuthService } from '../../../application/services/auth-service';
import { SignUpRequest } from '../../../application/dtos/sign-up.dto';
import { signUpFormSchema } from '@my-workspace/validation';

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
  fastify: FastifyInstance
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
      reply: FastifyReply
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
    }
  );
}
