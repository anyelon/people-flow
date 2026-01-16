import { Password } from './password.vo';

describe('Password Value Object', () => {
  describe('create', () => {
    it('should create Password with valid password meeting all requirements', () => {
      // Arrange
      const validPassword = 'SecureP@ss123';

      // Act
      const result = Password.create(validPassword);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject empty password', () => {
      // Act
      const result = Password.create('');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('at least 8 characters');
      }
    });

    it('should reject password shorter than 8 characters', () => {
      // Act
      const result = Password.create('Short1!');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('at least 8 characters');
      }
    });

    it('should reject password without uppercase letter', () => {
      // Act
      const result = Password.create('password123!');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('uppercase letter');
      }
    });

    it('should reject password without lowercase letter', () => {
      // Act
      const result = Password.create('PASSWORD123!');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('lowercase letter');
      }
    });

    it('should reject password without number', () => {
      // Act
      const result = Password.create('PasswordAbc!');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('number');
      }
    });

    it('should reject password without special character', () => {
      // Act
      const result = Password.create('Password123');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('special character');
      }
    });

    it('should accept password with all requirements met', () => {
      // Arrange
      const passwords = [
        'MyP@ssw0rd',
        'Secure!Pass123',
        'C0mpl3x#Pass',
        'Valid$Pass1',
      ];

      // Act & Assert
      passwords.forEach((password) => {
        const result = Password.create(password);
        expect(result.success).toBe(true);
      });
    });
  });

  describe('validate', () => {
    it('should return true for password matching all requirements', () => {
      // Arrange
      const password = 'ValidP@ss123';

      // Act
      const isValid = Password.validate(password);

      // Assert
      expect(isValid).toBe(true);
    });

    it('should return false for invalid password', () => {
      // Arrange
      const invalidPasswords = [
        'short',
        'nouppercase123!',
        'NOLOWERCASE123!',
        'NoNumber!',
        'NoSpecial123',
      ];

      // Act & Assert
      invalidPasswords.forEach((password) => {
        expect(Password.validate(password)).toBe(false);
      });
    });
  });
});
