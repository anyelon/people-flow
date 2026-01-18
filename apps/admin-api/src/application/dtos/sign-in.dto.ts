/**
 * Sign-in request DTO
 *
 * Represents the data required to authenticate an existing user.
 * Used as input for the AuthService.signIn method.
 *
 * @see FR-007 (Functional Requirements - User Sign In)
 */
export interface SignInRequest {
  /**
   * User's email address (required, valid email format)
   * Will be normalized to lowercase during validation
   */
  email: string;

  /**
   * User's password (required)
   */
  password: string;
}

/**
 * Sign-in response DTO
 *
 * Returned after successful authentication.
 * Contains session cookie for subsequent requests.
 */
export interface SignInResponse {
  /**
   * Session cookie to be stored by client
   * Should be sent with subsequent requests for authentication
   */
  sessionCookie: string;

  /**
   * Session cookie expiration time in milliseconds
   */
  expiresIn: number;

  /**
   * User profile data
   */
  user: {
    id: string;
    firebaseUid: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    status: string;
  };
}
