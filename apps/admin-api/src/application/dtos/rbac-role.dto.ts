/**
 * RBAC Role DTOs
 *
 * Data Transfer Objects for RBAC role management.
 * Separates internal domain entities from external API representations.
 *
 * @see Domain RBACRole entity (apps/admin-api/src/domain/entities/rbac-role.entity.ts)
 */

/**
 * Permission structure in API responses
 *
 * Defines what operations a role can perform on a specific entity
 */
export interface Permission {
  /**
   * Entity name (e.g., 'users', 'profiles', 'rbac')
   */
  entity: string;

  /**
   * Operations allowed on this entity
   * - read: View individual entity
   * - write: Create/update entity
   * - list: List all entities
   * - delete: Remove entity
   */
  operations: Array<'read' | 'write' | 'list' | 'delete'>;
}

/**
 * RBAC role response DTO
 *
 * Represents a complete RBAC role returned from the API.
 * Used for GET /api/rbac/roles and GET /api/rbac/roles/{roleName}
 */
export interface RBACRoleResponse {
  /**
   * Unique role identifier (lowercase, alphanumeric with underscores)
   * Examples: 'admin', 'user', 'guest'
   */
  roleName: string;

  /**
   * Human-readable role name for display
   * Examples: 'Administrator', 'Standard User', 'Guest'
   */
  displayName: string;

  /**
   * Optional role description explaining its purpose
   */
  description: string;

  /**
   * Array of permissions granted to this role
   * Each permission specifies entity and allowed operations
   */
  permissions: Permission[];

  /**
   * ISO 8601 timestamp of role creation
   */
  createdAt: string;

  /**
   * ISO 8601 timestamp of last role update
   */
  updatedAt: string;
}

/**
 * Create RBAC role request DTO
 *
 * Represents the data required to create a new RBAC role.
 * Used for POST /api/rbac/roles
 *
 * All fields are required for role creation
 */
export interface CreateRBACRoleRequest {
  /**
   * Unique role identifier (lowercase, alphanumeric with underscores)
   * Must be unique across all roles
   * Must match pattern: ^[a-z0-9_]+$
   * Examples: 'moderator', 'content_editor', 'viewer'
   */
  roleName: string;

  /**
   * Human-readable role name for display
   * Must be 1-100 characters
   * Examples: 'Moderator', 'Content Editor', 'Viewer'
   */
  displayName: string;

  /**
   * Role description explaining its purpose
   * Must be 1-500 characters
   */
  description: string;

  /**
   * Array of permissions granted to this role
   * Must have at least one permission
   * Each permission specifies entity and allowed operations
   * Must validate:
   * - Each entity name is non-empty string
   * - Each operations array is non-empty
   * - Operations are valid: 'read', 'write', 'list', 'delete'
   */
  permissions: Permission[];
}

/**
 * Update RBAC role request DTO
 *
 * Represents the data that can be updated for an RBAC role.
 * Used for PATCH /api/rbac/roles/{roleName}
 *
 * All fields are optional - only provided fields will be updated
 */
export interface UpdateRBACRoleRequest {
  /**
   * Human-readable role name for display (optional)
   * Must be 1-100 characters
   */
  displayName?: string;

  /**
   * Role description (optional)
   * Must be 0-500 characters
   */
  description?: string;

  /**
   * Updated permissions array (optional)
   * If provided, completely replaces existing permissions
   * Must validate:
   * - Each entity name is non-empty string
   * - Each operations array is non-empty
   * - Operations are valid: 'read', 'write', 'list', 'delete'
   */
  permissions?: Permission[];
}
