import {
  emailSchema,
  passwordSchema,
  firstNameSchema,
  lastNameSchema,
  signUpFormSchema,
  signInFormSchema,
} from './auth.schemas';

describe('Auth Schemas', () => {
  describe('emailSchema', () => {
    it('should accept valid email address', () => {
      const result = emailSchema.safeParse('user@example.com');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('user@example.com');
      }
    });

    it('should accept email with subdomain', () => {
      const result = emailSchema.safeParse('user@mail.example.com');

      expect(result.success).toBe(true);
    });

    it('should accept email with plus addressing', () => {
      const result = emailSchema.safeParse('user+tag@example.com');

      expect(result.success).toBe(true);
    });

    it('should convert to lowercase', () => {
      const result = emailSchema.safeParse('USER@EXAMPLE.COM');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('user@example.com');
      }
    });

    it('should trim whitespace', () => {
      const result = emailSchema.safeParse('  user@example.com  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('user@example.com');
      }
    });

    it('should reject empty email', () => {
      const result = emailSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('required');
      }
    });

    it('should reject email without @ symbol', () => {
      const result = emailSchema.safeParse('userexample.com');

      expect(result.success).toBe(false);
    });

    it('should reject email without domain', () => {
      const result = emailSchema.safeParse('user@');

      expect(result.success).toBe(false);
    });

    it('should reject whitespace-only email', () => {
      const result = emailSchema.safeParse('   ');

      expect(result.success).toBe(false);
    });
  });

  describe('passwordSchema', () => {
    it('should accept valid password with all requirements', () => {
      const result = passwordSchema.safeParse('Password123!');

      expect(result.success).toBe(true);
    });

    it('should accept password with minimum 8 characters and complexity', () => {
      const result = passwordSchema.safeParse('Abcd123!');

      expect(result.success).toBe(true);
    });

    it('should reject password shorter than 8 characters', () => {
      const result = passwordSchema.safeParse('Abc12!');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('8 characters');
      }
    });

    it('should reject password without uppercase letter', () => {
      const result = passwordSchema.safeParse('password123!');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('uppercase');
      }
    });

    it('should reject password without lowercase letter', () => {
      const result = passwordSchema.safeParse('PASSWORD123!');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('lowercase');
      }
    });

    it('should reject password without number', () => {
      const result = passwordSchema.safeParse('Password!');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('number');
      }
    });

    it('should reject password without special character', () => {
      const result = passwordSchema.safeParse('Password123');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('special character');
      }
    });

    it('should accept password with various special characters', () => {
      const passwords = [
        'Password1!',
        'Password1@',
        'Password1#',
        'Password1$',
        'Password1%',
      ];

      passwords.forEach((pwd) => {
        const result = passwordSchema.safeParse(pwd);
        expect(result.success).toBe(true);
      });
    });
  });

  describe('firstNameSchema', () => {
    it('should accept valid first name', () => {
      const result = firstNameSchema.safeParse('John');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('John');
      }
    });

    it('should accept name with spaces', () => {
      const result = firstNameSchema.safeParse('Mary Jane');

      expect(result.success).toBe(true);
    });

    it('should accept name with hyphen', () => {
      const result = firstNameSchema.safeParse('Mary-Jane');

      expect(result.success).toBe(true);
    });

    it('should accept name with apostrophe', () => {
      const result = firstNameSchema.safeParse("O'Brien");

      expect(result.success).toBe(true);
    });

    it('should trim whitespace', () => {
      const result = firstNameSchema.safeParse('  John  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('John');
      }
    });

    it('should reject empty name', () => {
      const result = firstNameSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('required');
      }
    });

    it('should reject name with numbers', () => {
      const result = firstNameSchema.safeParse('John123');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('alphabetic');
      }
    });

    it('should reject name exceeding 50 characters', () => {
      const result = firstNameSchema.safeParse('a'.repeat(51));

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('50 characters');
      }
    });

    it('should accept name with exactly 50 characters', () => {
      const result = firstNameSchema.safeParse('a'.repeat(50));

      expect(result.success).toBe(true);
    });

    it('should reject whitespace-only name', () => {
      const result = firstNameSchema.safeParse('   ');

      expect(result.success).toBe(false);
    });
  });

  describe('lastNameSchema', () => {
    it('should accept valid last name', () => {
      const result = lastNameSchema.safeParse('Doe');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Doe');
      }
    });

    it('should accept name with spaces', () => {
      const result = lastNameSchema.safeParse('Van Der Berg');

      expect(result.success).toBe(true);
    });

    it('should accept name with hyphen', () => {
      const result = lastNameSchema.safeParse('Smith-Jones');

      expect(result.success).toBe(true);
    });

    it('should trim whitespace', () => {
      const result = lastNameSchema.safeParse('  Doe  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Doe');
      }
    });

    it('should reject empty name', () => {
      const result = lastNameSchema.safeParse('');

      expect(result.success).toBe(false);
    });

    it('should reject name with numbers', () => {
      const result = lastNameSchema.safeParse('Doe123');

      expect(result.success).toBe(false);
    });

    it('should reject name exceeding 50 characters', () => {
      const result = lastNameSchema.safeParse('a'.repeat(51));

      expect(result.success).toBe(false);
    });
  });

  describe('signUpFormSchema', () => {
    it('should accept valid sign-up form data', () => {
      const result = signUpFormSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should normalize email and trim names', () => {
      const result = signUpFormSchema.safeParse({
        email: '  USER@EXAMPLE.COM  ',
        password: 'Password123!',
        firstName: '  John  ',
        lastName: '  Doe  ',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should reject form with invalid email', () => {
      const result = signUpFormSchema.safeParse({
        email: 'invalid-email',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
    });

    it('should reject form with weak password', () => {
      const result = signUpFormSchema.safeParse({
        email: 'user@example.com',
        password: 'weak',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
    });

    it('should reject form with empty first name', () => {
      const result = signUpFormSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123!',
        firstName: '',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('signInFormSchema', () => {
    it('should accept valid sign-in form data', () => {
      const result = signInFormSchema.safeParse({
        email: 'user@example.com',
        password: 'any-password',
      });

      expect(result.success).toBe(true);
    });

    it('should not enforce password complexity for sign-in', () => {
      const result = signInFormSchema.safeParse({
        email: 'user@example.com',
        password: 'weak',
      });

      expect(result.success).toBe(true);
    });

    it('should reject empty password', () => {
      const result = signInFormSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });

      expect(result.success).toBe(false);
    });
  });
});
