import { Email } from './email.vo';

describe('Email Value Object', () => {
  describe('create', () => {
    it('should create Email with valid email address', () => {
      // Arrange
      const validEmail = 'user@example.com';

      // Act
      const result = Email.create(validEmail);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe(validEmail.toLowerCase());
      }
    });

    it('should normalize email to lowercase', () => {
      // Arrange
      const mixedCaseEmail = 'User@Example.COM';

      // Act
      const result = Email.create(mixedCaseEmail);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user@example.com');
      }
    });

    it('should accept email with plus addressing', () => {
      // Arrange
      const emailWithPlus = 'user+tag@example.com';

      // Act
      const result = Email.create(emailWithPlus);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user+tag@example.com');
      }
    });

    it('should accept email with subdomain', () => {
      // Arrange
      const emailWithSubdomain = 'user@mail.example.com';

      // Act
      const result = Email.create(emailWithSubdomain);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe('user@mail.example.com');
      }
    });

    it('should reject empty email', () => {
      // Act
      const result = Email.create('');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Email address is required');
      }
    });

    it('should reject email without @ symbol', () => {
      // Act
      const result = Email.create('userexample.com');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });

    it('should reject email without domain', () => {
      // Act
      const result = Email.create('user@');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });

    it('should reject email without local part', () => {
      // Act
      const result = Email.create('@example.com');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });

    it('should reject email with spaces', () => {
      // Act
      const result = Email.create('user @example.com');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });

    it('should reject email without TLD', () => {
      // Act
      const result = Email.create('user@example');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email format');
      }
    });
  });

  describe('equals', () => {
    it('should return true for equal emails', () => {
      // Arrange
      const email1Result = Email.create('user@example.com');
      const email2Result = Email.create('user@example.com');

      // Assert
      expect(email1Result.success && email2Result.success).toBe(true);
      if (email1Result.success && email2Result.success) {
        expect(email1Result.data.equals(email2Result.data)).toBe(true);
      }
    });

    it('should return true for emails with different casing', () => {
      // Arrange
      const email1Result = Email.create('User@Example.com');
      const email2Result = Email.create('user@example.com');

      // Assert
      expect(email1Result.success && email2Result.success).toBe(true);
      if (email1Result.success && email2Result.success) {
        expect(email1Result.data.equals(email2Result.data)).toBe(true);
      }
    });

    it('should return false for different emails', () => {
      // Arrange
      const email1Result = Email.create('user1@example.com');
      const email2Result = Email.create('user2@example.com');

      // Assert
      expect(email1Result.success && email2Result.success).toBe(true);
      if (email1Result.success && email2Result.success) {
        expect(email1Result.data.equals(email2Result.data)).toBe(false);
      }
    });
  });
});
