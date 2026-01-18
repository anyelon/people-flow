/**
 * User profile response DTO
 *
 * Represents the user profile data returned from the API.
 * Excludes sensitive information and internal implementation details.
 *
 * @see Domain User entity (apps/admin-api/src/domain/entities/user.entity.ts)
 */
export interface UserProfileResponse {
  /**
   * MongoDB document ID (string representation of ObjectId)
   */
  id: string;

  /**
   * Firebase Authentication UID
   * Links to the user's Firebase account
   */
  firebaseUid: string;

  /**
   * User's email address (normalized to lowercase)
   */
  email: string;

  /**
   * User's first name
   */
  firstName: string;

  /**
   * User's last name
   */
  lastName: string;

  /**
   * User's assigned role
   * Determines permissions via RBAC system
   *
   * @see Domain RoleId enum
   */
  role: string;

  /**
   * User account status
   * active: Can sign in and use the system
   * suspended: Account temporarily disabled
   * deleted: Account soft deleted
   *
   * @see Domain UserStatus enum
   */
  status: 'active' | 'suspended' | 'deleted';

  /**
   * ISO 8601 timestamp of user creation
   */
  createdAt: string;

  /**
   * ISO 8601 timestamp of last profile update
   */
  updatedAt: string;
}

/**
 * Update profile request DTO
 *
 * Represents the data that can be updated by a user on their profile.
 * Only firstName and lastName are currently updateable by users.
 *
 * Role and status changes require admin permissions and use separate endpoints.
 */
export interface UpdateProfileRequest {
  /**
   * User's first name (optional)
   * Must match validation rules: 1-50 characters, alphabetic + spaces/hyphens/apostrophes
   */
  firstName?: string;

  /**
   * User's last name (optional)
   * Must match validation rules: 1-50 characters, alphabetic + spaces/hyphens/apostrophes
   */
  lastName?: string;
}
