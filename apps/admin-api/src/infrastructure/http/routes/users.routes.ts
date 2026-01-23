import { FastifyInstance } from 'fastify';
import { getDatabase } from '../../database/mongodb-connection';
import { MongoUserRepository } from '../../repositories/mongo-user-repository';
import { MongoRBACRepository } from '../../repositories/mongo-rbac-repository';
import { UserService } from '../../../application/services/user-service';
import { RBACService } from '../../../application/services/rbac-service';
import {
  authMiddleware,
  AuthenticatedRequest,
} from '../middlewares/auth-middleware';
import {
  rbacMiddleware,
  setRBACDependencies,
} from '../middlewares/rbac-middleware';
import {
  ForbiddenError,
  NotFoundError,
  sendErrorResponse,
  ErrorCode,
} from '../middlewares/error-handler';
import {
  emailSchema,
  firstNameSchema,
  lastNameSchema,
  genderSchema,
  genderWithDescriptionSchema,
  dateOfBirthSchema,
  phoneNumberSchema,
  addressSchema,
  type Gender,
  type Address,
} from '@my-workspace/validation';

interface ListUsersQuery {
  page?: number;
  pageSize?: number;
}

interface CreateUserBody {
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
}

interface UserIdParams {
  id: string;
}

interface UpdateUserBody {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  avatarURL?: string;
  metadata?: Record<string, unknown>;
  // Extended profile fields
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
}

/**
 * OpenAPI schema for user list response
 */
const userListResponseSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          firebaseUid: { type: 'string' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          displayName: { type: 'string' },
          role: { type: 'string' },
          status: { type: 'string', enum: ['active', 'suspended', 'deleted'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
    total: { type: 'number' },
    page: { type: 'number' },
    pageSize: { type: 'number' },
  },
} as const;

/**
 * OpenAPI schema for single user response
 */
const userResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    firebaseUid: { type: 'string' },
    email: { type: 'string', format: 'email' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    displayName: { type: 'string' },
    avatarURL: { type: 'string' },
    role: { type: 'string' },
    status: { type: 'string', enum: ['active', 'suspended', 'deleted'] },
    metadata: { type: 'object' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    // Extended profile fields
    gender: {
      type: 'string',
      enum: [
        'male',
        'female',
        'non-binary',
        'prefer-not-to-say',
        'prefer-to-describe',
      ],
    },
    genderDescription: { type: 'string' },
    dateOfBirth: { type: 'string', format: 'date' },
    phoneNumber: { type: 'string' },
    address: {
      type: 'object',
      properties: {
        country: { type: 'string' },
        street: { type: 'string' },
        street2: { type: 'string' },
        city: { type: 'string' },
        state: { type: 'string' },
        postalCode: { type: 'string' },
      },
    },
  },
} as const;

/**
 * OpenAPI schema for error responses
 */
const errorResponseSchema = {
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
} as const;

/**
 * Helper to check if user can access another user's data
 * Users can access their own data, users with 'users:read' permission can access anyone's data
 */
async function canAccessUser(
  rbacService: RBACService,
  requestingUserRole: string,
  requestingUserFirebaseUID: string,
  targetUserFirebaseUID: string,
): Promise<boolean> {
  // Users can always access their own data
  if (requestingUserFirebaseUID === targetUserFirebaseUID) {
    return true;
  }

  // Check if user has permission to read other users via RBAC
  const permissionResult = await rbacService.checkPermission(
    requestingUserRole,
    'users',
    'read',
  );

  return permissionResult.success && permissionResult.data === true;
}

/**
 * Register user routes
 *
 * @param fastify - Fastify instance
 */
export async function registerUsersRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  const db = getDatabase();
  const userRepository = new MongoUserRepository(db);
  const rbacRepository = new MongoRBACRepository(db);
  const userService = new UserService(userRepository);
  const rbacService = new RBACService(rbacRepository);

  // Initialize RBAC dependencies for middleware
  setRBACDependencies({
    getUserRepository: () => userRepository,
    getRBACRepository: () => rbacRepository,
  });

  /**
   * GET /api/users
   *
   * List all users (admin only)
   */
  fastify.get<{ Querystring: ListUsersQuery }>(
    '/api/users',
    {
      preHandler: [authMiddleware, rbacMiddleware('users', 'list')],
      schema: {
        tags: ['users'],
        summary: 'List all users',
        description:
          'Returns a paginated list of all users. Requires admin role.',
        security: [{ bearerAuth: [] }],
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'number', default: 1 },
            pageSize: { type: 'number', default: 20, maximum: 100 },
          },
        },
        response: {
          200: {
            description: 'List of users',
            ...userListResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const page = request.query.page || 1;
      const pageSize = Math.min(request.query.pageSize || 20, 100);

      const result = await userService.listUsers({ page, pageSize });

      if (!result.success) {
        return sendErrorResponse(
          reply,
          request,
          500,
          ErrorCode.INTERNAL_SERVER_ERROR,
          result.error.message,
        );
      }

      return reply.code(200).send(result.data);
    },
  );

  /**
   * POST /api/users
   *
   * Create a new user (admin only)
   */
  fastify.post<{ Body: CreateUserBody }>(
    '/api/users',
    {
      preHandler: [authMiddleware, rbacMiddleware('users', 'write')],
      schema: {
        tags: ['users'],
        summary: 'Create a new user',
        description: 'Creates a new user profile. Requires admin role.',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['email', 'firstName', 'lastName'],
          properties: {
            email: { type: 'string', format: 'email' },
            firstName: { type: 'string', minLength: 1, maxLength: 50 },
            lastName: { type: 'string', minLength: 1, maxLength: 50 },
            role: { type: 'string', enum: ['admin', 'user', 'guest'] },
          },
        },
        response: {
          201: {
            description: 'User created',
            ...userResponseSchema,
          },
          400: {
            description: 'Validation error',
            ...errorResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      // Validate email with Zod (includes normalization: trim, lowercase)
      const emailResult = emailSchema.safeParse(request.body.email);
      if (!emailResult.success) {
        return sendErrorResponse(
          reply,
          request,
          400,
          ErrorCode.VALIDATION_ERROR,
          emailResult.error.issues[0].message,
        );
      }

      // Validate first/last names with Zod
      const firstNameResult = firstNameSchema.safeParse(request.body.firstName);
      if (!firstNameResult.success) {
        return sendErrorResponse(
          reply,
          request,
          400,
          ErrorCode.VALIDATION_ERROR,
          firstNameResult.error.issues[0].message,
        );
      }

      const lastNameResult = lastNameSchema.safeParse(request.body.lastName);
      if (!lastNameResult.success) {
        return sendErrorResponse(
          reply,
          request,
          400,
          ErrorCode.VALIDATION_ERROR,
          lastNameResult.error.issues[0].message,
        );
      }

      // Note: For full user creation, we'd need Firebase integration
      // This endpoint is for admin creation of MongoDB profiles
      return sendErrorResponse(
        reply,
        request,
        501,
        ErrorCode.NOT_IMPLEMENTED,
        'User creation via API not implemented. Use /api/auth/sign-up.',
      );
    },
  );

  /**
   * GET /api/users/me
   *
   * Get current user's profile
   * Returns the authenticated user's own profile data.
   */
  fastify.get(
    '/api/users/me',
    {
      preHandler: [authMiddleware],
      schema: {
        tags: ['users'],
        summary: 'Get current user profile',
        description: "Returns the authenticated user's profile.",
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'User profile',
            ...userResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          404: {
            description: 'User profile not found',
            ...errorResponseSchema,
          },
          500: {
            description: 'Internal server error',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const authUser = authRequest.user;

      if (!authUser) {
        return reply.code(401).send({
          error: {
            message: 'User not authenticated',
            code: 'UNAUTHORIZED',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      // Get current user's profile using their Firebase UID
      const result = await userService.getUserById(authUser.firebaseUID);

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError('User profile not found');
        }
        return reply.code(500).send({
          error: {
            message: 'Failed to retrieve user profile',
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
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
   * PATCH /api/users/me
   *
   * Update current user's profile
   * Users can update firstName, lastName, and extended profile fields.
   */
  fastify.patch<{ Body: UpdateUserBody }>(
    '/api/users/me',
    {
      preHandler: [authMiddleware],
      schema: {
        tags: ['users'],
        summary: 'Update current user profile',
        description:
          "Updates the authenticated user's profile including extended profile fields (gender, dateOfBirth, phoneNumber, address).",
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            gender: {
              type: 'string',
              enum: [
                'male',
                'female',
                'non-binary',
                'prefer-not-to-say',
                'prefer-to-describe',
              ],
            },
            genderDescription: { type: 'string' },
            dateOfBirth: { type: 'string', format: 'date' },
            phoneNumber: { type: 'string' },
            address: {
              type: 'object',
              properties: {
                country: { type: 'string' },
                street: { type: 'string' },
                street2: { type: 'string' },
                city: { type: 'string' },
                state: { type: 'string' },
                postalCode: { type: 'string' },
              },
            },
          },
        },
        response: {
          200: {
            description: 'Updated user profile',
            ...userResponseSchema,
          },
          400: {
            description: 'Validation error',
            ...errorResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          404: {
            description: 'User profile not found',
            ...errorResponseSchema,
          },
          500: {
            description: 'Internal server error',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const authUser = authRequest.user;

      if (!authUser) {
        return reply.code(401).send({
          error: {
            message: 'User not authenticated',
            code: 'UNAUTHORIZED',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const updates = request.body;

      // Validate firstName if provided
      if (updates.firstName !== undefined) {
        const firstNameResult = firstNameSchema.safeParse(updates.firstName);
        if (!firstNameResult.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            firstNameResult.error.issues[0].message,
          );
        }
      }

      // Validate lastName if provided
      if (updates.lastName !== undefined) {
        const lastNameResult = lastNameSchema.safeParse(updates.lastName);
        if (!lastNameResult.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            lastNameResult.error.issues[0].message,
          );
        }
      }

      // Validate gender (with conditional description) if provided
      if (updates.gender !== undefined) {
        const genderValidation = genderWithDescriptionSchema.safeParse({
          gender: updates.gender,
          genderDescription: updates.genderDescription,
        });
        if (!genderValidation.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            genderValidation.error.issues[0].message,
          );
        }
      }

      // Validate dateOfBirth if provided
      if (updates.dateOfBirth !== undefined) {
        const dobResult = dateOfBirthSchema.safeParse(updates.dateOfBirth);
        if (!dobResult.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            dobResult.error.issues[0].message,
          );
        }
      }

      // Validate phoneNumber if provided
      if (updates.phoneNumber !== undefined) {
        const phoneResult = phoneNumberSchema.safeParse(updates.phoneNumber);
        if (!phoneResult.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            phoneResult.error.issues[0].message,
          );
        }
      }

      // Validate address if provided
      if (updates.address !== undefined) {
        const addressResult = addressSchema.safeParse(updates.address);
        if (!addressResult.success) {
          return sendErrorResponse(
            reply,
            request,
            400,
            ErrorCode.VALIDATION_ERROR,
            addressResult.error.issues[0].message,
          );
        }
      }

      // Users can update firstName, lastName, and extended profile fields via /me endpoint
      // Other fields (displayName, avatarURL, metadata) are ignored
      const allowedUpdates: UpdateUserBody = {};
      if (updates.firstName !== undefined) {
        allowedUpdates.firstName = updates.firstName;
      }
      if (updates.lastName !== undefined) {
        allowedUpdates.lastName = updates.lastName;
      }
      if (updates.gender !== undefined) {
        allowedUpdates.gender = updates.gender;
      }
      if (updates.genderDescription !== undefined) {
        allowedUpdates.genderDescription = updates.genderDescription;
      }
      if (updates.dateOfBirth !== undefined) {
        allowedUpdates.dateOfBirth = updates.dateOfBirth;
      }
      if (updates.phoneNumber !== undefined) {
        allowedUpdates.phoneNumber = updates.phoneNumber;
      }
      if (updates.address !== undefined) {
        allowedUpdates.address = updates.address;
      }

      // Update user profile
      const result = await userService.updateUserProfile(
        authUser.firebaseUID,
        allowedUpdates,
      );

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError('User profile not found');
        }
        return reply.code(500).send({
          error: {
            message: 'Failed to update user profile',
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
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
   * GET /api/users/:id
   *
   * Get user by Firebase UID (own profile or admin)
   */
  fastify.get<{ Params: UserIdParams }>(
    '/api/users/:id',
    {
      preHandler: [authMiddleware],
      schema: {
        tags: ['users'],
        summary: 'Get user by ID',
        description:
          'Returns user details. Users can view their own profile, admins can view any profile.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', description: 'User Firebase UID' },
          },
        },
        response: {
          200: {
            description: 'User details',
            ...userResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
            ...errorResponseSchema,
          },
          404: {
            description: 'User not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const userId = request.params.id;

      // Get the requesting user's profile to check role
      const authUser = authRequest.user;
      if (!authUser) {
        return reply.code(401).send({
          error: {
            message: 'User not authenticated',
            code: 'UNAUTHORIZED',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      // Get requesting user's MongoDB profile
      const requestingUserResult = await userRepository.findByFirebaseUID(
        authUser.firebaseUID,
      );
      if (!requestingUserResult.success || !requestingUserResult.data) {
        return reply.code(403).send({
          error: {
            message: 'User profile not found',
            code: 'FORBIDDEN',
            statusCode: 403,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const requestingUser = requestingUserResult.data;

      // Check if user can access this profile
      const hasAccess = await canAccessUser(
        rbacService,
        requestingUser.role,
        authUser.firebaseUID,
        userId,
      );
      if (!hasAccess) {
        request.log.warn(
          {
            userId: authUser.firebaseUID,
            targetUserId: userId,
            role: requestingUser.role,
          },
          'Permission denied: Cannot access other user profile',
        );
        throw new ForbiddenError(
          'You do not have permission to view this user',
        );
      }

      // Fetch the target user
      const result = await userService.getUserById(userId);

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError('User not found');
        }
        return reply.code(500).send({
          error: {
            message: result.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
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
   * PATCH /api/users/:id
   *
   * Update user profile (own profile or admin)
   */
  fastify.patch<{ Params: UserIdParams; Body: UpdateUserBody }>(
    '/api/users/:id',
    {
      preHandler: [authMiddleware],
      schema: {
        tags: ['users'],
        summary: 'Update user profile',
        description:
          'Updates user profile. Users can update their own profile, admins can update any profile.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', description: 'User Firebase UID' },
          },
        },
        body: {
          type: 'object',
          properties: {
            firstName: { type: 'string', minLength: 1, maxLength: 50 },
            lastName: { type: 'string', minLength: 1, maxLength: 50 },
            displayName: { type: 'string', maxLength: 100 },
            avatarURL: { type: 'string', format: 'uri' },
            metadata: { type: 'object' },
          },
        },
        response: {
          200: {
            description: 'User updated',
            ...userResponseSchema,
          },
          400: {
            description: 'Validation error',
            ...errorResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
            ...errorResponseSchema,
          },
          404: {
            description: 'User not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const userId = request.params.id;
      const updates = request.body;

      const authUser = authRequest.user;
      if (!authUser) {
        return reply.code(401).send({
          error: {
            message: 'User not authenticated',
            code: 'UNAUTHORIZED',
            statusCode: 401,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      // Get requesting user's MongoDB profile
      const requestingUserResult = await userRepository.findByFirebaseUID(
        authUser.firebaseUID,
      );
      if (!requestingUserResult.success || !requestingUserResult.data) {
        return reply.code(403).send({
          error: {
            message: 'User profile not found',
            code: 'FORBIDDEN',
            statusCode: 403,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      const requestingUser = requestingUserResult.data;

      // Check if user can update this profile
      const hasAccess = await canAccessUser(
        rbacService,
        requestingUser.role,
        authUser.firebaseUID,
        userId,
      );
      if (!hasAccess) {
        request.log.warn(
          {
            userId: authUser.firebaseUID,
            targetUserId: userId,
            role: requestingUser.role,
          },
          'Permission denied: Cannot update other user profile',
        );
        throw new ForbiddenError(
          'You do not have permission to update this user',
        );
      }

      // Validate firstName if provided
      if (updates.firstName !== undefined) {
        const firstNameResult = firstNameSchema.safeParse(updates.firstName);
        if (!firstNameResult.success) {
          return reply.code(400).send({
            error: {
              message: firstNameResult.error.issues[0].message,
              code: 'VALIDATION_ERROR',
              statusCode: 400,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            requestId: request.id,
          });
        }
      }

      // Validate lastName if provided
      if (updates.lastName !== undefined) {
        const lastNameResult = lastNameSchema.safeParse(updates.lastName);
        if (!lastNameResult.success) {
          return reply.code(400).send({
            error: {
              message: lastNameResult.error.issues[0].message,
              code: 'VALIDATION_ERROR',
              statusCode: 400,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            requestId: request.id,
          });
        }
      }

      const result = await userService.updateUserProfile(userId, updates);

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError('User not found');
        }
        return reply.code(500).send({
          error: {
            message: result.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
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
   * DELETE /api/users/:id
   *
   * Delete user (admin only)
   */
  fastify.delete<{ Params: UserIdParams }>(
    '/api/users/:id',
    {
      preHandler: [authMiddleware, rbacMiddleware('users', 'delete')],
      schema: {
        tags: ['users'],
        summary: 'Delete user',
        description: 'Soft deletes a user. Requires admin role.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', description: 'User Firebase UID' },
          },
        },
        response: {
          200: {
            description: 'User deleted',
            type: 'object',
            properties: {
              message: { type: 'string' },
              deletedAt: { type: 'string', format: 'date-time' },
            },
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
            ...errorResponseSchema,
          },
          404: {
            description: 'User not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const userId = request.params.id;

      const result = await userService.deleteUser(userId);

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError('User not found');
        }
        return reply.code(500).send({
          error: {
            message: result.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      return reply.code(200).send({
        message: 'User deleted successfully',
        deletedAt: new Date().toISOString(),
      });
    },
  );
}
