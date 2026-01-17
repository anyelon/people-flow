import { z } from 'zod';

/**
 * Operation validation schema
 *
 * Defines valid RBAC operations.
 * - read: View a single resource
 * - write: Create or update a resource
 * - list: View multiple resources
 * - delete: Remove a resource
 */
export const operationSchema = z.enum(['read', 'write', 'list', 'delete'], {
  errorMap: () => ({ message: 'Invalid operation' }),
});

/**
 * Permission validation schema
 *
 * Defines a permission for an entity with allowed operations.
 * Optionally includes conditions for fine-grained access control.
 */
export const permissionSchema = z.object({
  entity: z
    .string()
    .trim()
    .min(1, 'Permission entity is required and cannot be empty'),
  operations: z
    .array(operationSchema)
    .min(1, 'Permission must have at least one operation'),
  conditions: z.record(z.unknown()).optional(),
});

/**
 * Role name validation schema
 *
 * Requirements:
 * - 3-50 characters
 * - Lowercase alphanumeric and underscores only
 * - No spaces or special characters
 */
export const roleNameSchema = z
  .string()
  .min(1, 'Role name is required')
  .min(3, 'Role name must be at least 3 characters')
  .max(50, 'Role name must not exceed 50 characters')
  .regex(
    /^[a-z0-9_]+$/,
    'Role name must be lowercase and contain only alphanumeric characters and underscores',
  );

/**
 * Role display name validation schema
 *
 * Requirements:
 * - 3-100 characters
 * - Human-readable name for the role
 */
export const roleDisplayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required')
  .min(3, 'Display name must be at least 3 characters')
  .max(100, 'Display name must not exceed 100 characters');

/**
 * Role description validation schema
 *
 * Requirements:
 * - Optional (can be empty string)
 * - Max 500 characters
 */
export const roleDescriptionSchema = z
  .string()
  .trim()
  .max(500, 'Description must not exceed 500 characters');

/**
 * RBAC Role entity schema
 *
 * Complete validation schema for RBAC role entities stored in MongoDB.
 */
export const rbacRoleSchema = z.object({
  roleName: roleNameSchema,
  displayName: roleDisplayNameSchema,
  description: roleDescriptionSchema,
  permissions: z.array(permissionSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * TypeScript types inferred from Zod schemas
 */
export type Operation = z.infer<typeof operationSchema>;
export type Permission = z.infer<typeof permissionSchema>;
export type RBACRole = z.infer<typeof rbacRoleSchema>;
