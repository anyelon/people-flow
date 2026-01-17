import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from './auth-middleware';
import { UnauthorizedError, ForbiddenError } from './error-handler';
import { Operation } from '../../../domain/entities/rbac-role.entity';

// Note: These will be injected via dependency injection in the route registration
// For now, we'll use a module-level reference that gets set during app initialization
let getUserRepository: (() => unknown) | null = null;
let getRBACRepository: (() => unknown) | null = null;

/**
 * Set repository accessors for RBAC middleware
 * Called during app initialization to inject dependencies
 */
export function setRBACDependencies(deps: {
  getUserRepository: () => unknown;
  getRBACRepository: () => unknown;
}): void {
  getUserRepository = deps.getUserRepository;
  getRBACRepository = deps.getRBACRepository;
}

/**
 * RBAC middleware factory
 * Creates middleware that checks if authenticated user has required permission
 *
 * Usage:
 *   fastify.get('/users', {
 *     preHandler: [authMiddleware, rbacMiddleware('users', 'list')]
 *   }, handler)
 *
 * @param entity - The entity to check permission for (e.g., 'users', 'profiles')
 * @param operation - The operation to check (e.g., 'read', 'write', 'list', 'delete')
 * @returns Fastify preHandler function
 */
export function rbacMiddleware(entity: string, operation: Operation) {
  return async (request: AuthenticatedRequest): Promise<void> => {
    // Ensure user is authenticated
    if (!request.user) {
      throw new UnauthorizedError('User must be authenticated');
    }

    // Check if repositories are available
    if (!getUserRepository || !getRBACRepository) {
      request.log.error('RBAC repositories not initialized');
      throw new ForbiddenError('Authorization service unavailable');
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const userRepository = getUserRepository() as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rbacRepository = getRBACRepository() as any;

      // Get user profile from MongoDB
      const userResult = await userRepository.findByFirebaseUID(
        request.user.firebaseUID,
      );

      if (!userResult.success || !userResult.data) {
        request.log.warn(
          { userId: request.user.firebaseUID },
          'User profile not found for RBAC check',
        );
        throw new ForbiddenError('User profile not found');
      }

      const userRole = userResult.data.role;

      // Get role permissions from rbac_roles collection
      const roleResult = await rbacRepository.findByRoleName(userRole);

      if (!roleResult.success || !roleResult.data) {
        request.log.warn(
          { userId: request.user.firebaseUID, role: userRole },
          'Role not found for RBAC check',
        );
        throw new ForbiddenError('Role configuration not found');
      }

      // Check if role has permission for (entity, operation)
      const hasPermission = roleResult.data.hasPermission(entity, operation);

      if (!hasPermission) {
        request.log.warn(
          {
            userId: request.user.firebaseUID,
            role: userRole,
            entity,
            operation,
          },
          'Permission denied',
        );
        throw new ForbiddenError(
          `You do not have permission to ${operation} ${entity}`,
        );
      }

      // Permission granted - log for audit
      request.log.info(
        {
          userId: request.user.firebaseUID,
          role: userRole,
          entity,
          operation,
        },
        'Permission granted',
      );
    } catch (error) {
      // Re-throw known errors
      if (
        error instanceof UnauthorizedError ||
        error instanceof ForbiddenError
      ) {
        throw error;
      }

      // Log unexpected errors
      request.log.error(
        { error, requestId: request.id },
        'RBAC middleware error',
      );
      throw new ForbiddenError('Authorization check failed');
    }
  };
}

/**
 * Admin-only middleware
 * Convenience middleware that checks for admin role
 *
 * Usage:
 *   fastify.delete('/users/:id', {
 *     preHandler: [authMiddleware, adminOnlyMiddleware]
 *   }, handler)
 */
export async function adminOnlyMiddleware(
  request: AuthenticatedRequest,
): Promise<void> {
  if (!request.user) {
    throw new UnauthorizedError('User must be authenticated');
  }

  // Check if repositories are available
  if (!getUserRepository) {
    request.log.error('User repository not initialized');
    throw new ForbiddenError('Authorization service unavailable');
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userRepository = getUserRepository() as any;

    // Get user profile
    const userResult = await userRepository.findByFirebaseUID(
      request.user.firebaseUID,
    );

    if (!userResult.success || !userResult.data) {
      request.log.warn(
        { userId: request.user.firebaseUID },
        'User profile not found for admin check',
      );
      throw new ForbiddenError('User profile not found');
    }

    // Check if user has admin role
    if (userResult.data.role !== 'admin') {
      request.log.warn(
        {
          userId: request.user.firebaseUID,
          role: userResult.data.role,
        },
        'Admin access denied',
      );
      throw new ForbiddenError('Admin access required');
    }

    // Admin check passed - log for audit
    request.log.info(
      { userId: request.user.firebaseUID },
      'Admin access granted',
    );
  } catch (error) {
    // Re-throw known errors
    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
      throw error;
    }

    // Log unexpected errors
    request.log.error(
      { error, requestId: request.id },
      'Admin check middleware error',
    );
    throw new ForbiddenError('Admin check failed');
  }
}
