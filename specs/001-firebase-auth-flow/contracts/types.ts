/**
 * Shared TypeScript types for PeopleFlow Admin API
 * Generated from OpenAPI 3.1 specification
 *
 * These types provide compile-time type safety for API requests and responses
 * across all applications (web, admin, admin-api).
 */

/**
 * Request payload for user registration
 *
 * Creates new user account in Firebase Authentication and corresponding
 * profile in MongoDB with default 'user' role.
 */
export interface SignUpRequest {
  /** User's email address (RFC 5322 format) */
  email: string;
  /** User's first name (alphabetic + spaces/hyphens/apostrophes, 1-50 chars) */
  firstName: string;
  /** User's last name (alphabetic + spaces/hyphens/apostrophes, 1-50 chars) */
  lastName: string;
  /** Password (min 8 chars, uppercase, lowercase, number, special char) */
  password: string;
}

/**
 * Request payload for user sign-in
 *
 * Authenticates user credentials and creates session cookie.
 */
export interface SignInRequest {
  /** User's email address */
  email: string;
  /** User's password */
  password: string;
}

/**
 * User profile response
 *
 * Complete user profile information returned from API endpoints.
 * Combines Firebase Authentication data with MongoDB profile data.
 */
export interface UserProfileResponse {
  /** Firebase user ID (UUID) */
  firebaseUID: string;
  /** User's email address */
  email: string;
  /** User's first name */
  firstName: string;
  /** User's last name */
  lastName: string;
  /** User's display name (derived from firstName + lastName) */
  displayName: string;
  /** URL to user's avatar image */
  avatarURL?: string;
  /** User's RBAC role */
  role: 'admin' | 'user' | 'guest';
  /** Profile creation timestamp (ISO 8601) */
  createdAt: string;
  /** Last profile update timestamp (ISO 8601) */
  updatedAt: string;
  /** Account status */
  status: 'active' | 'suspended' | 'deleted';
}

/**
 * Request payload for updating user profile
 *
 * All fields are optional. Only provided fields will be updated.
 */
export interface UpdateProfileRequest {
  /** Updated first name (alphabetic + spaces/hyphens/apostrophes, 1-50 chars) */
  firstName?: string;
  /** Updated last name (alphabetic + spaces/hyphens/apostrophes, 1-50 chars) */
  lastName?: string;
  /** Updated display name (1-100 chars) */
  displayName?: string;
  /** Updated avatar URL */
  avatarURL?: string;
}

/**
 * Permission definition for RBAC
 *
 * Defines what operations a role can perform on a specific entity.
 * Supports attribute-based access control (ABAC) via optional conditions.
 */
export interface Permission {
  /** Entity this permission applies to (e.g., 'users', 'profiles', 'jobs') */
  entity: string;
  /** Allowed operations on this entity */
  operations: Array<'read' | 'write' | 'list' | 'delete'>;
  /** Optional ABAC conditions (e.g., { ownProfile: true }) */
  conditions?: Record<string, unknown>;
}

/**
 * RBAC role configuration response
 *
 * Complete role definition with permissions and metadata.
 */
export interface RBACRoleResponse {
  /** Role identifier (e.g., 'admin', 'user', 'guest') */
  roleName: string;
  /** Human-readable role name */
  displayName: string;
  /** Role description */
  description: string;
  /** Permissions granted to this role */
  permissions: Permission[];
  /** Role creation timestamp (ISO 8601) */
  createdAt: string;
  /** Last role update timestamp (ISO 8601) */
  updatedAt: string;
}

/**
 * Request payload for updating RBAC role
 *
 * All fields are optional. Only provided fields will be updated.
 * Requires admin role to perform this operation.
 */
export interface UpdateRBACRoleRequest {
  /** Updated human-readable role name (3-100 chars) */
  displayName?: string;
  /** Updated role description (max 500 chars) */
  description?: string;
  /** Updated permissions for this role */
  permissions?: Permission[];
}

/**
 * API error response
 *
 * Standardized error format returned by all API endpoints.
 * Includes error code, human-readable message, and optional field-specific details.
 */
export interface ErrorResponse {
  /** Error code (e.g., 'VALIDATION_ERROR', 'UNAUTHORIZED', 'NOT_FOUND') */
  error: string;
  /** Human-readable error message */
  message: string;
  /** Additional error details (e.g., field-specific validation errors) */
  details?: Record<string, unknown>;
}

/**
 * Paginated list of users response
 *
 * Returned by GET /api/users endpoint.
 */
export interface UserListResponse {
  /** Array of user profiles */
  users: UserProfileResponse[];
  /** Pagination metadata */
  pagination: {
    /** Current page number */
    page: number;
    /** Number of users per page */
    limit: number;
    /** Total number of users matching query */
    total: number;
    /** Total number of pages */
    totalPages: number;
  };
}

/**
 * List of RBAC roles response
 *
 * Returned by GET /api/rbac/roles endpoint.
 */
export interface RoleListResponse {
  /** Array of RBAC roles */
  roles: RBACRoleResponse[];
}
