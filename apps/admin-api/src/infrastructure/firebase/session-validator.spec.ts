import { validateSession } from './session-validator';
import * as firebaseAdmin from './firebase-admin';

// Mock Firebase Admin functions
jest.mock('./firebase-admin');

const mockVerifySessionCookie = firebaseAdmin.verifySessionCookie as jest.MockedFunction<
  typeof firebaseAdmin.verifySessionCookie
>;

describe('SessionValidator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validateSession', () => {
    it('should return success result with uid when session cookie is valid', async () => {
      // Arrange
      const mockSessionCookie = 'valid-session-cookie';
      const mockUid = 'user123';
      const mockEmail = 'user@example.com';

      mockVerifySessionCookie.mockResolvedValue({
        uid: mockUid,
        email: mockEmail,
      });

      // Act
      const result = await validateSession(mockSessionCookie);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.uid).toBe(mockUid);
        expect(result.data.email).toBe(mockEmail);
      }
      expect(mockVerifySessionCookie).toHaveBeenCalledWith(
        mockSessionCookie,
        true
      );
    });

    it('should return failure result when session cookie is expired', async () => {
      // Arrange
      const mockSessionCookie = 'expired-session-cookie';
      const mockError = new Error('Firebase: session cookie expired');
      mockError.name = 'FirebaseAuthError';

      mockVerifySessionCookie.mockRejectedValue(mockError);

      // Act
      const result = await validateSession(mockSessionCookie);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid or expired session');
      }
    });

    it('should return failure result when session cookie is invalid', async () => {
      // Arrange
      const mockSessionCookie = 'invalid-session-cookie';
      const mockError = new Error('Firebase: invalid session cookie');
      mockError.name = 'FirebaseAuthError';

      mockVerifySessionCookie.mockRejectedValue(mockError);

      // Act
      const result = await validateSession(mockSessionCookie);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid or expired session');
      }
    });

    it('should return failure result when session cookie is revoked', async () => {
      // Arrange
      const mockSessionCookie = 'revoked-session-cookie';
      const mockError = new Error('Firebase: session cookie revoked');
      mockError.name = 'FirebaseAuthError';

      mockVerifySessionCookie.mockRejectedValue(mockError);

      // Act
      const result = await validateSession(mockSessionCookie);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid or expired session');
      }
    });

    it('should return failure result when unexpected error occurs', async () => {
      // Arrange
      const mockSessionCookie = 'problematic-session-cookie';
      const mockError = new Error('Unexpected network error');

      mockVerifySessionCookie.mockRejectedValue(mockError);

      // Act
      const result = await validateSession(mockSessionCookie);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Unexpected network error');
      }
    });
  });
});
