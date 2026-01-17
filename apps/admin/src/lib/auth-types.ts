/**
 * Authentication types
 *
 * Types for user authentication in admin app.
 * Aligned with admin-api UserProfile response.
 */

export interface User {
  id: string;
  firebaseUid: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignupData extends AuthCredentials {
  firstName: string;
  lastName: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}
