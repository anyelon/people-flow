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
        title: 'PeopleFlow Admin API',
        description: `
# PeopleFlow Admin API

Backend REST API for user profile management, authentication, and role-based access control (RBAC).

## Features

- **Authentication**: Firebase-based sign-up, sign-in, and session management
- **User Profiles**: MongoDB-backed user profile storage with CRUD operations
- **RBAC**: Role-based access control with entity-operation permission model
- **Session Management**: httpOnly session cookies with Firebase Admin SDK validation
- **Logging**: Structured logging with GCP Cloud Logging (production) and Console (development)

## Authentication

All protected endpoints require a valid Firebase session cookie. The session cookie is automatically
set after successful sign-in and must be included in subsequent requests.

**Cookie Name**: \`session\`
**Duration**: 7 days (default)
**Type**: httpOnly, secure, SameSite=Lax

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- **Authentication endpoints**: 10 requests/minute per IP
- **User endpoints**: 60 requests/minute per user
- **RBAC endpoints**: 30 requests/minute per admin

## Error Handling

All error responses follow a consistent format with:
- HTTP status code
- Error message
- Error code (machine-readable)
- Request ID for tracing
- Timestamp

See the Error schema in components for details.
        `,
        version: '1.0.0',
        contact: {
          name: 'PeopleFlow API Support',
          email: 'api-support@peopleflow.com',
          url: 'https://support.peopleflow.com',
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
          description: `
**Authentication endpoints for user registration and session management**

Includes sign-up, sign-in, sign-out, and session validation operations.
All authentication operations use Firebase Authentication for identity management
and set httpOnly session cookies for subsequent requests.

**Public endpoints** (no authentication required):
- POST /api/auth/sign-up
- POST /api/auth/sign-in

**Protected endpoints** (session cookie required):
- POST /api/auth/sign-out
- GET /api/auth/session
          `,
        },
        {
          name: 'users',
          description: `
**User profile management endpoints**

CRUD operations for user profiles stored in MongoDB. Users can view and update
their own profiles. Admin users can manage all user profiles.

**Permission Requirements**:
- GET /api/users/me: Authenticated user (any role)
- PATCH /api/users/me: Authenticated user (any role)
- GET /api/users: Admin with 'users:list' permission
- GET /api/users/{id}: Admin with 'users:read' permission
- PATCH /api/users/{id}: Admin with 'users:write' permission
- DELETE /api/users/{id}: Admin with 'users:delete' permission
          `,
        },
        {
          name: 'rbac',
          description: `
**Role-Based Access Control (RBAC) management**

Endpoints for managing roles and permissions. All RBAC endpoints require admin
privileges with specific RBAC permissions.

**Permission Model**:
- **Roles**: Named groups of permissions (admin, user, guest)
- **Permissions**: Entity-operation pairs (e.g., users:read, rbac:write)
- **Operations**: read, write, list, delete

**Permission Requirements**:
- All RBAC endpoints require admin role with 'rbac:*' permissions
- Role modifications check for admin protection (prevent lockout)
          `,
        },
        {
          name: 'health',
          description: `
**System health and status endpoints**

Public endpoints for monitoring API health, database connectivity, and service status.
Useful for load balancers, monitoring systems, and uptime checks.

**No authentication required**
          `,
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
              firebaseUID: {
                type: 'string',
                description: 'Unique Firebase user identifier',
                example: 'abc123xyz789',
              },
              email: {
                type: 'string',
                format: 'email',
                description: 'User email address (normalized to lowercase)',
                example: 'user@example.com',
              },
              firstName: {
                type: 'string',
                minLength: 1,
                maxLength: 50,
                description: 'User first name',
                example: 'John',
              },
              lastName: {
                type: 'string',
                minLength: 1,
                maxLength: 50,
                description: 'User last name',
                example: 'Doe',
              },
              displayName: {
                type: 'string',
                minLength: 1,
                maxLength: 100,
                description: 'Full display name (firstName + lastName)',
                example: 'John Doe',
              },
              avatarURL: {
                type: 'string',
                format: 'uri',
                description: 'URL to user avatar image',
                example: 'https://cdn.example.com/avatars/abc123.jpg',
              },
              role: {
                type: 'string',
                description: 'User role (admin, user, guest)',
                example: 'user',
                enum: ['admin', 'user', 'guest'],
              },
              status: {
                type: 'string',
                enum: ['active', 'suspended', 'deleted'],
                description: 'Account status',
                example: 'active',
              },
              metadata: {
                type: 'object',
                description: 'Additional user metadata',
                example: { lastLogin: '2026-01-18T10:30:00Z' },
              },
              createdAt: {
                type: 'string',
                format: 'date-time',
                description: 'Profile creation timestamp (ISO 8601)',
                example: '2026-01-15T14:30:00Z',
              },
              updatedAt: {
                type: 'string',
                format: 'date-time',
                description: 'Last profile update timestamp (ISO 8601)',
                example: '2026-01-18T10:30:00Z',
              },
            },
            example: {
              firebaseUID: 'abc123xyz789',
              email: 'john.doe@example.com',
              firstName: 'John',
              lastName: 'Doe',
              displayName: 'John Doe',
              avatarURL: 'https://cdn.example.com/avatars/abc123.jpg',
              role: 'user',
              status: 'active',
              metadata: { lastLogin: '2026-01-18T10:30:00Z' },
              createdAt: '2026-01-15T14:30:00Z',
              updatedAt: '2026-01-18T10:30:00Z',
            },
          },
          // RBAC schemas
          Permission: {
            type: 'object',
            required: ['entity', 'operations'],
            properties: {
              entity: {
                type: 'string',
                description:
                  'Resource entity type (users, profiles, rbac, jobs, people)',
                example: 'users',
              },
              operations: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['read', 'write', 'list', 'delete'],
                },
                description: 'Allowed operations on the entity',
                example: ['read', 'list'],
              },
              conditions: {
                type: 'object',
                description:
                  'Optional conditions for permission (e.g., ownProfile: true)',
                example: { ownProfile: true },
              },
            },
            example: {
              entity: 'profiles',
              operations: ['read', 'write'],
              conditions: { ownProfile: true },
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
                description:
                  'Unique role identifier (lowercase alphanumeric with underscores)',
                example: 'content_editor',
              },
              displayName: {
                type: 'string',
                minLength: 3,
                maxLength: 100,
                description: 'Human-readable role name',
                example: 'Content Editor',
              },
              description: {
                type: 'string',
                maxLength: 500,
                description: 'Role description explaining its purpose',
                example: 'Can create and edit content but not delete',
              },
              permissions: {
                type: 'array',
                items: { $ref: '#/components/schemas/Permission' },
                description: 'Array of permissions granted to this role',
              },
              createdAt: {
                type: 'string',
                format: 'date-time',
                description: 'Role creation timestamp (ISO 8601)',
                example: '2026-01-15T14:30:00Z',
              },
              updatedAt: {
                type: 'string',
                format: 'date-time',
                description: 'Last role update timestamp (ISO 8601)',
                example: '2026-01-18T10:30:00Z',
              },
            },
            example: {
              roleName: 'content_editor',
              displayName: 'Content Editor',
              description: 'Can create and edit content but not delete',
              permissions: [
                {
                  entity: 'posts',
                  operations: ['read', 'write', 'list'],
                },
                {
                  entity: 'comments',
                  operations: ['read', 'list'],
                },
              ],
              createdAt: '2026-01-15T14:30:00Z',
              updatedAt: '2026-01-18T10:30:00Z',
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
