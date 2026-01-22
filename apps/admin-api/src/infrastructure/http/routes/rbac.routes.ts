import { FastifyInstance } from 'fastify';
import { getDatabase } from '../../database/mongodb-connection';
import { MongoRBACRepository } from '../../repositories/mongo-rbac-repository';
import { MongoUserRepository } from '../../repositories/mongo-user-repository';
import { RBACService } from '../../../application/services/rbac-service';
import {
  RBACRole,
  Permission,
  Operation,
} from '../../../domain/entities/rbac-role.entity';
import { authMiddleware } from '../middlewares/auth-middleware';
import {
  rbacMiddleware,
  setRBACDependencies,
} from '../middlewares/rbac-middleware';
import { NotFoundError, ConflictError } from '../middlewares/error-handler';

interface RoleNameParams {
  roleName: string;
}

interface CreateRoleBody {
  roleName: string;
  displayName: string;
  description?: string;
  permissions: Permission[];
}

interface UpdateRoleBody {
  displayName?: string;
  description?: string;
  permissions?: Permission[];
}

interface CheckPermissionBody {
  roleName: string;
  entity: string;
  operation: Operation;
}

interface RoleResponse {
  roleName: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

/**
 * OpenAPI schema for role response
 */
const roleResponseSchema = {
  type: 'object',
  properties: {
    roleName: { type: 'string' },
    displayName: { type: 'string' },
    description: { type: 'string' },
    permissions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          entity: { type: 'string' },
          operations: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['read', 'write', 'list', 'delete'],
            },
          },
          conditions: { type: 'object' },
        },
      },
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
} as const;

/**
 * OpenAPI schema for role list response
 */
const roleListResponseSchema = {
  type: 'array',
  items: roleResponseSchema,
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
 * Permission request schema
 */
const permissionSchema = {
  type: 'object',
  required: ['entity', 'operations'],
  properties: {
    entity: { type: 'string', minLength: 1 },
    operations: {
      type: 'array',
      minItems: 1,
      items: { type: 'string', enum: ['read', 'write', 'list', 'delete'] },
    },
    conditions: { type: 'object' },
  },
} as const;

function mapRoleToResponse(role: RBACRole): RoleResponse {
  return {
    roleName: role.roleName,
    displayName: role.displayName,
    description: role.description,
    permissions: role.permissions,
    createdAt: role.createdAt.toISOString(),
    updatedAt: role.updatedAt.toISOString(),
  };
}

/**
 * Register RBAC management routes
 *
 * All routes require authentication and 'rbac' entity permissions.
 * Only admins should have access to RBAC management.
 *
 * @param fastify - Fastify instance
 */
export async function registerRBACRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  const db = getDatabase();
  const rbacRepository = new MongoRBACRepository(db);
  const rbacService = new RBACService(rbacRepository);

  // Initialize RBAC dependencies for middleware (needed for rbacMiddleware to work)
  const userRepository = new MongoUserRepository(db);

  setRBACDependencies({
    getUserRepository: () => userRepository,
    getRBACRepository: () => rbacRepository,
  });

  /**
   * GET /api/rbac/roles
   *
   * List all roles (admin only - requires 'rbac:list' permission)
   */
  fastify.get(
    '/api/rbac/roles',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'list')],
      schema: {
        tags: ['rbac'],
        summary: 'List all roles',
        description:
          'Returns a list of all RBAC roles. Requires admin role with rbac:list permission.',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'List of roles',
            ...roleListResponseSchema,
          },
          401: {
            description: 'Unauthorized',
            ...errorResponseSchema,
          },
          403: {
            description: 'Forbidden',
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
      const result = await rbacService.listRoles();

      if (!result.success) {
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

      const roles = result.data.map(mapRoleToResponse);
      return reply.code(200).send(roles);
    },
  );

  /**
   * GET /api/rbac/roles/:roleName
   *
   * Get role by name (admin only - requires 'rbac:read' permission)
   */
  fastify.get<{ Params: RoleNameParams }>(
    '/api/rbac/roles/:roleName',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'read')],
      schema: {
        tags: ['rbac'],
        summary: 'Get role by name',
        description:
          'Returns a single role by its name. Requires admin role with rbac:read permission.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['roleName'],
          properties: {
            roleName: {
              type: 'string',
              description:
                'Role name (lowercase, alphanumeric with underscores)',
            },
          },
        },
        response: {
          200: {
            description: 'Role details',
            ...roleResponseSchema,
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
            description: 'Role not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const roleName = request.params.roleName;

      const result = await rbacService.getRole(roleName);

      if (!result.success) {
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

      if (!result.data) {
        throw new NotFoundError(`Role '${roleName}' not found`);
      }

      return reply.code(200).send(mapRoleToResponse(result.data));
    },
  );

  /**
   * POST /api/rbac/roles
   *
   * Create a new role (admin only - requires 'rbac:write' permission)
   */
  fastify.post<{ Body: CreateRoleBody }>(
    '/api/rbac/roles',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'write')],
      schema: {
        tags: ['rbac'],
        summary: 'Create a new role',
        description:
          'Creates a new RBAC role. Requires admin role with rbac:write permission.',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['roleName', 'displayName', 'permissions'],
          properties: {
            roleName: {
              type: 'string',
              minLength: 3,
              maxLength: 50,
              pattern: '^[a-zA-Z0-9_]+$',
              description:
                'Unique role identifier (alphanumeric with underscores, will be normalized to lowercase)',
            },
            displayName: {
              type: 'string',
              minLength: 3,
              maxLength: 100,
              description: 'Human-readable role name',
            },
            description: {
              type: 'string',
              maxLength: 500,
              description: 'Role description',
            },
            permissions: {
              type: 'array',
              items: permissionSchema,
              description: 'Array of permissions for this role',
            },
          },
        },
        response: {
          201: {
            description: 'Role created',
            ...roleResponseSchema,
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
          409: {
            description: 'Role already exists',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      // Use RBACService.createRole() which includes validation and uniqueness check
      const result = await rbacService.createRole({
        roleName: request.body.roleName,
        displayName: request.body.displayName,
        description: request.body.description || '',
        permissions: request.body.permissions,
      });

      if (!result.success) {
        // Check for specific error types
        if (result.error.message.includes('already exists')) {
          throw new ConflictError(result.error.message);
        }

        // Validation errors (empty permissions, entity validation, etc.)
        if (
          result.error.message.includes('at least one permission') ||
          result.error.message.includes('roleName') ||
          result.error.message.includes('displayName') ||
          result.error.message.includes('permission')
        ) {
          return reply.code(400).send({
            error: {
              message: result.error.message,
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
            message: result.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      request.log.info(
        { roleName: request.body.roleName },
        'RBAC role created successfully',
      );

      return reply.code(201).send(mapRoleToResponse(result.data));
    },
  );

  /**
   * PATCH /api/rbac/roles/:roleName
   *
   * Update a role (admin only - requires 'rbac:write' permission)
   * Prevents removing admin RBAC permissions if only 1 admin exists
   */
  fastify.patch<{ Params: RoleNameParams; Body: UpdateRoleBody }>(
    '/api/rbac/roles/:roleName',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'write')],
      schema: {
        tags: ['rbac'],
        summary: 'Update a role',
        description:
          'Updates an existing RBAC role. Prevents removing admin RBAC permissions if only 1 admin exists. Requires admin role with rbac:write permission.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['roleName'],
          properties: {
            roleName: { type: 'string', description: 'Role name to update' },
          },
        },
        body: {
          type: 'object',
          properties: {
            displayName: {
              type: 'string',
              minLength: 3,
              maxLength: 100,
              description: 'Human-readable role name',
            },
            description: {
              type: 'string',
              maxLength: 500,
              description: 'Role description',
            },
            permissions: {
              type: 'array',
              items: permissionSchema,
              description: 'Array of permissions for this role',
            },
          },
        },
        response: {
          200: {
            description: 'Role updated',
            ...roleResponseSchema,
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
            description: 'Forbidden - Cannot remove last admin permissions',
            ...errorResponseSchema,
          },
          404: {
            description: 'Role not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const roleName = request.params.roleName;
      const updates = request.body;

      // Use RBACService.updateRole() which includes admin protection logic
      const result = await rbacService.updateRole(roleName, updates);

      if (!result.success) {
        // Check for specific error types
        if (result.error.message.includes('not found')) {
          throw new NotFoundError(`Role '${roleName}' not found`);
        }

        // Admin protection error (preventing last admin lockout)
        if (
          result.error.message.includes('Cannot remove admin RBAC permissions')
        ) {
          return reply.code(403).send({
            error: {
              message: result.error.message,
              code: 'FORBIDDEN',
              statusCode: 403,
            },
            timestamp: new Date().toISOString(),
            path: request.url,
            requestId: request.id,
          });
        }

        // Validation errors
        if (
          result.error.message.includes('displayName') ||
          result.error.message.includes('description') ||
          result.error.message.includes('permission')
        ) {
          return reply.code(400).send({
            error: {
              message: result.error.message,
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
            message: result.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      request.log.info({ roleName }, 'RBAC role updated successfully');

      return reply.code(200).send(mapRoleToResponse(result.data));
    },
  );

  /**
   * DELETE /api/rbac/roles/:roleName
   *
   * Delete a role (admin only - requires 'rbac:delete' permission)
   */
  fastify.delete<{ Params: RoleNameParams }>(
    '/api/rbac/roles/:roleName',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'delete')],
      schema: {
        tags: ['rbac'],
        summary: 'Delete a role',
        description:
          'Deletes an RBAC role. Cannot delete roles with assigned users. Requires admin role with rbac:delete permission.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['roleName'],
          properties: {
            roleName: { type: 'string', description: 'Role name to delete' },
          },
        },
        response: {
          200: {
            description: 'Role deleted',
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
            description: 'Role not found',
            ...errorResponseSchema,
          },
          409: {
            description: 'Role has assigned users',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const roleName = request.params.roleName.toLowerCase();

      // Check if role exists
      const existsResult = await rbacRepository.exists(roleName);
      if (!existsResult.success || !existsResult.data) {
        throw new NotFoundError(`Role '${roleName}' not found`);
      }

      // Check if role has assigned users
      const userCountResult = await rbacRepository.countUsersWithRole(roleName);
      if (userCountResult.success && userCountResult.data > 0) {
        throw new ConflictError(
          `Cannot delete role '${roleName}': ${userCountResult.data} users are assigned to this role`,
        );
      }

      // Delete role
      const deleteResult = await rbacRepository.delete(roleName);

      if (!deleteResult.success) {
        return reply.code(500).send({
          error: {
            message: deleteResult.error.message,
            code: 'INTERNAL_SERVER_ERROR',
            statusCode: 500,
          },
          timestamp: new Date().toISOString(),
          path: request.url,
          requestId: request.id,
        });
      }

      request.log.info({ roleName }, 'RBAC role deleted successfully');

      return reply.code(200).send({
        message: `Role '${roleName}' deleted successfully`,
        deletedAt: new Date().toISOString(),
      });
    },
  );

  /**
   * GET /api/rbac/roles/:roleName/permissions
   *
   * Get permissions for a specific role (admin only - requires 'rbac:read' permission)
   */
  fastify.get<{ Params: RoleNameParams }>(
    '/api/rbac/roles/:roleName/permissions',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'read')],
      schema: {
        tags: ['rbac'],
        summary: 'Get role permissions',
        description:
          'Returns permissions for a specific role. Requires admin role with rbac:read permission.',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['roleName'],
          properties: {
            roleName: { type: 'string', description: 'Role name' },
          },
        },
        response: {
          200: {
            description: 'Role permissions',
            type: 'array',
            items: permissionSchema,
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
            description: 'Role not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const roleName = request.params.roleName.toLowerCase();

      const result = await rbacService.getUserPermissions(roleName);

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError(`Role '${roleName}' not found`);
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
   * POST /api/rbac/check-permission
   *
   * Check if a role has a specific permission (admin only - requires 'rbac:read' permission)
   */
  fastify.post<{ Body: CheckPermissionBody }>(
    '/api/rbac/check-permission',
    {
      preHandler: [authMiddleware, rbacMiddleware('rbac', 'read')],
      schema: {
        tags: ['rbac'],
        summary: 'Check permission',
        description:
          'Checks if a role has a specific permission. Requires admin role with rbac:read permission.',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['roleName', 'entity', 'operation'],
          properties: {
            roleName: { type: 'string', description: 'Role to check' },
            entity: { type: 'string', description: 'Entity name' },
            operation: {
              type: 'string',
              enum: ['read', 'write', 'list', 'delete'],
              description: 'Operation to check',
            },
          },
        },
        response: {
          200: {
            description: 'Permission check result',
            type: 'object',
            properties: {
              hasPermission: { type: 'boolean' },
              roleName: { type: 'string' },
              entity: { type: 'string' },
              operation: { type: 'string' },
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
            description: 'Role not found',
            ...errorResponseSchema,
          },
        },
      },
    },
    async (request, reply) => {
      const result = await rbacService.checkPermission(
        request.body.roleName,
        request.body.entity,
        request.body.operation,
      );

      if (!result.success) {
        if (result.error.message.includes('not found')) {
          throw new NotFoundError(`Role '${request.body.roleName}' not found`);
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
        hasPermission: result.data,
        roleName: request.body.roleName,
        entity: request.body.entity,
        operation: request.body.operation,
      });
    },
  );
}
