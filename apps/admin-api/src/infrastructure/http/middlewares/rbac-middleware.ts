import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from './auth-middleware';
import { UnauthorizedError } from './error-handler';
import { Operation } from '../../../domain/entities/rbac-role.entity';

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
  return async (
    request: AuthenticatedRequest,
    _reply: FastifyReply
  ): Promise<void> => {
    // Ensure user is authenticated
    if (!request.user) {
      throw new UnauthorizedError('User must be authenticated');
    }

    // TODO: Implement actual RBAC check
    // This is a skeleton implementation that will be completed in Phase 3-4
    //
    // Steps to implement:
    // 1. Get user profile from MongoDB using request.user.firebaseUID
    // 2. Get user's role from profile
    // 3. Get role permissions from rbac_roles collection
    // 4. Check if role has permission for (entity, operation)
    // 5. If conditions exist, evaluate them (e.g., ownProfile: true)
    // 6. Throw ForbiddenError if permission denied
    //
    // Example implementation:
    /*
    const userRepository = getUserRepository();
    const rbacRepository = getRBACRepository();

    const userResult = await userRepository.findByFirebaseUID(
      request.user.firebaseUID
    );

    if (!userResult.success || !userResult.data) {
      throw new ForbiddenError('User profile not found');
    }

    const roleResult = await rbacRepository.findByRoleName(
      userResult.data.role
    );

    if (!roleResult.success || !roleResult.data) {
      throw new ForbiddenError('Role not found');
    }

    const hasPermission = roleResult.data.hasPermission(entity, operation);

    if (!hasPermission) {
      request.log.warn(
        {
          userId: request.user.firebaseUID,
          role: userResult.data.role,
          entity,
          operation,
        },
        'Permission denied'
      );
      throw new ForbiddenError(
        `You do not have permission to ${operation} ${entity}`
      );
    }
    */

    // Temporary: Log RBAC check for development
    request.log.info(
      {
        userId: request.user.firebaseUID,
        entity,
        operation,
      },
      'RBAC check (skeleton - not enforced yet)'
    );

    // Allow all authenticated users (temporary until repositories are implemented)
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
  _reply: FastifyReply
): Promise<void> {
  if (!request.user) {
    throw new UnauthorizedError('User must be authenticated');
  }

  // TODO: Implement actual admin check
  // This is a skeleton that will be completed in Phase 3-4
  //
  // Steps:
  // 1. Get user profile
  // 2. Check if user.role === 'admin'
  // 3. Throw ForbiddenError if not admin

  request.log.info(
    { userId: request.user.firebaseUID },
    'Admin check (skeleton - not enforced yet)'
  );

  // Temporary: Allow all authenticated users
}
