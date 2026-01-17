import { FastifyInstance } from 'fastify';
import fastifySwagger from '@fastify/swagger';

/**
 * OpenAPI specification configuration
 * Auto-generates OpenAPI 3.1 spec from Fastify route schemas
 */
export async function configureOpenAPI(
  fastify: FastifyInstance,
): Promise<void> {
  await fastify.register(fastifySwagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Admin API',
        description:
          'Backend API for user profile management, authentication, and RBAC',
        version: '1.0.0',
        contact: {
          name: 'API Support',
          email: 'support@peopleflow.com',
        },
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT',
        },
      },
      servers: [
        {
          url: 'http://localhost:3002',
          description: 'Development server',
        },
        {
          url: 'https://api.peopleflow.com',
          description: 'Production server',
        },
      ],
      tags: [
        {
          name: 'auth',
          description: 'Authentication endpoints (sign-up, sign-in, sign-out)',
        },
        {
          name: 'users',
          description: 'User profile management',
        },
        {
          name: 'rbac',
          description: 'Role-based access control management',
        },
        {
          name: 'health',
          description: 'Health check and system status',
        },
      ],
      components: {
        securitySchemes: {
          sessionCookie: {
            type: 'apiKey',
            name: 'session',
            in: 'cookie',
            description: 'Firebase session cookie (httpOnly)',
          },
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'Firebase session cookie',
            description: 'Session cookie in Authorization header',
          },
        },
        schemas: {
          // Common schemas
          Error: {
            type: 'object',
            required: ['error', 'timestamp', 'path'],
            properties: {
              error: {
                type: 'object',
                required: ['message', 'code', 'statusCode'],
                properties: {
                  message: { type: 'string' },
                  code: { type: 'string' },
                  statusCode: { type: 'integer' },
                  details: { type: 'object' },
                },
              },
              timestamp: { type: 'string', format: 'date-time' },
              path: { type: 'string' },
              requestId: { type: 'string' },
            },
          },
          // User schemas
          UserProfile: {
            type: 'object',
            required: [
              'firebaseUID',
              'email',
              'firstName',
              'lastName',
              'displayName',
              'role',
              'status',
              'createdAt',
              'updatedAt',
            ],
            properties: {
              firebaseUID: { type: 'string' },
              email: { type: 'string', format: 'email' },
              firstName: { type: 'string', minLength: 1, maxLength: 50 },
              lastName: { type: 'string', minLength: 1, maxLength: 50 },
              displayName: { type: 'string', minLength: 1, maxLength: 100 },
              avatarURL: { type: 'string', format: 'uri' },
              role: { type: 'string' },
              status: {
                type: 'string',
                enum: ['active', 'suspended', 'deleted'],
              },
              metadata: { type: 'object' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          // RBAC schemas
          Permission: {
            type: 'object',
            required: ['entity', 'operations'],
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
          RBACRole: {
            type: 'object',
            required: [
              'roleName',
              'displayName',
              'permissions',
              'createdAt',
              'updatedAt',
            ],
            properties: {
              roleName: {
                type: 'string',
                minLength: 3,
                maxLength: 50,
                pattern: '^[a-z0-9_]+$',
              },
              displayName: { type: 'string', minLength: 3, maxLength: 100 },
              description: { type: 'string', maxLength: 500 },
              permissions: {
                type: 'array',
                items: { $ref: '#/components/schemas/Permission' },
              },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
      externalDocs: {
        url: 'https://docs.peopleflow.com',
        description: 'Full API documentation',
      },
    },
  });
}

/**
 * Get OpenAPI specification as JSON
 * Useful for exporting spec or serving via endpoint
 */
export function getOpenAPISpec(fastify: FastifyInstance): unknown {
  return fastify.swagger();
}
