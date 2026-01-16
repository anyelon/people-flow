/**
 * Sign-up request DTO
 *
 * Represents the data required to create a new user account.
 * Used as input for the AuthService.signUp method.
 *
 * @see FR-003 (Functional Requirements - User Registration)
 */
export interface SignUpRequest {
  /**
   * User's email address (required, valid email format)
   * Will be normalized to lowercase during validation
   */
  email: string;

  /**
   * User's password (required, minimum 6 characters per Firebase requirement)
   */
  password: string;

  /**
   * User's first name (required, 1-50 characters, alphabetic only)
   */
  firstName: string;

  /**
   * User's last name (required, 1-50 characters, alphabetic only)
   */
  lastName: string;
}
