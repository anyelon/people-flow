import { type Gender, type Address } from '@my-workspace/validation';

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

  // Extended profile fields
  /**
   * User's gender identity (optional)
   * One of: 'male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe'
   */
  gender?: Gender;

  /**
   * User's custom gender description (optional)
   * Required when gender is 'prefer-to-describe', otherwise ignored
   * Max 100 characters
   */
  genderDescription?: string;

  /**
   * User's date of birth (optional)
   * ISO 8601 date format (YYYY-MM-DD)
   * Must be in the past and user must be 13-130 years old
   */
  dateOfBirth?: string;

  /**
   * User's phone number (optional)
   * E.164 format (e.g., +14155552671)
   * Internationally valid phone number
   */
  phoneNumber?: string;

  /**
   * User's address (optional)
   * Country-specific validation with "all or nothing" constraint
   * All address fields required if address is provided
   */
  address?: Address;
}

/**
 * Update profile request DTO
 *
 * Represents the data that can be updated by a user on their profile.
 * All fields are optional - allows partial updates.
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

  // Extended profile fields
  /**
   * User's gender identity (optional)
   * One of: 'male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe'
   */
  gender?: Gender;

  /**
   * User's custom gender description (optional)
   * Required when gender is 'prefer-to-describe', otherwise ignored
   * Max 100 characters
   */
  genderDescription?: string;

  /**
   * User's date of birth (optional)
   * ISO 8601 date format (YYYY-MM-DD)
   * Must be in the past and user must be 13-130 years old
   */
  dateOfBirth?: string;

  /**
   * User's phone number (optional)
   * E.164 format (e.g., +14155552671)
   * Internationally valid phone number
   */
  phoneNumber?: string;

  /**
   * User's address (optional)
   * Country-specific validation with "all or nothing" constraint
   * All address fields required if address is provided
   */
  address?: Address;
}
