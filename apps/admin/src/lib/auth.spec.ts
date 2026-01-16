import { login, signup, logout, getCurrentUser, isAuthenticated } from './auth';

describe('Authentication', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('login', () => {
    describe('Zod validation', () => {
      it('should reject empty email', () => {
        const result = login({ email: '', password: 'Password123!' });

        expect(result.success).toBe(false);
        expect(result.error).toContain('Email is required');
      });

      it('should reject invalid email format', () => {
        const result = login({ email: 'notanemail', password: 'Password123!' });

        expect(result.success).toBe(false);
        expect(result.error).toContain('valid email');
      });

      it('should normalize email to lowercase', () => {
        const result = login({
          email: 'ADMIN@PEOPLEFLOW.COM',
          password: 'admin123',
        });

        expect(result.success).toBe(true);
        expect(result.user?.email).toBe('admin@peopleflow.com');
      });

      it('should trim whitespace from email', () => {
        const result = login({
          email: '  admin@peopleflow.com  ',
          password: 'admin123',
        });

        expect(result.success).toBe(true);
        expect(result.user?.email).toBe('admin@peopleflow.com');
      });

      it('should reject empty password', () => {
        const result = login({
          email: 'admin@peopleflow.com',
          password: '',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('required');
      });

      it('should accept any password for sign-in (no complexity check)', () => {
        // Sign-in schema only requires non-empty password
        const result = login({
          email: 'admin@peopleflow.com',
          password: 'simple',
        });

        // Should fail on authentication, not validation
        expect(result.success).toBe(false);
        expect(result.error).toBe('Invalid email or password');
      });
    });

    describe('Authentication', () => {
      it('should successfully login with sample admin account', () => {
        const result = login({
          email: 'admin@peopleflow.com',
          password: 'admin123',
        });

        expect(result.success).toBe(true);
        expect(result.user).toBeDefined();
        expect(result.user?.email).toBe('admin@peopleflow.com');
        expect(result.user?.role).toBe('admin');
      });

      it('should reject invalid credentials', () => {
        const result = login({
          email: 'admin@peopleflow.com',
          password: 'wrongpassword',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Invalid email or password');
      });

      it('should set current user in localStorage on success', () => {
        login({
          email: 'admin@peopleflow.com',
          password: 'admin123',
        });

        const currentUser = getCurrentUser();
        expect(currentUser).not.toBeNull();
        expect(currentUser?.email).toBe('admin@peopleflow.com');
      });
    });
  });

  describe('signup', () => {
    describe('Zod validation (FR-004 compliant)', () => {
      it('should reject empty email', () => {
        const result = signup({
          email: '',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('Email is required');
      });

      it('should reject invalid email format', () => {
        const result = signup({
          email: 'notanemail',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('valid email');
      });

      it('should normalize email to lowercase', () => {
        const result = signup({
          email: 'USER@EXAMPLE.COM',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(true);
        expect(result.user?.email).toBe('user@example.com');
      });

      it('should reject password shorter than 8 characters (FR-004)', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Pass1!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('at least 8 characters');
      });

      it('should reject password without uppercase letter (FR-004)', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('uppercase');
      });

      it('should reject password without lowercase letter (FR-004)', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'PASSWORD123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('lowercase');
      });

      it('should reject password without number (FR-004)', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('number');
      });

      it('should reject password without special character (FR-004)', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('special character');
      });

      it('should accept valid password meeting all FR-004 requirements', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(true);
      });

      it('should reject empty firstName', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: '',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('First name is required');
      });

      it('should reject empty lastName', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: '',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('Last name is required');
      });

      it('should trim whitespace from names', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: '  John  ',
          lastName: '  Doe  ',
        });

        expect(result.success).toBe(true);
        expect(result.user?.firstName).toBe('John');
        expect(result.user?.lastName).toBe('Doe');
      });

      it('should reject firstName exceeding 50 characters', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: 'a'.repeat(51),
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('50 characters');
      });

      it('should reject lastName exceeding 50 characters', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'a'.repeat(51),
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('50 characters');
      });

      it('should reject firstName with numbers', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: 'John123',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toContain('alphabetic');
      });

      it('should accept firstName with hyphens and apostrophes', () => {
        const result = signup({
          email: 'user@example.com',
          password: 'Password123!',
          firstName: "Mary-Jane O'Brien",
          lastName: 'Doe',
        });

        expect(result.success).toBe(true);
        expect(result.user?.firstName).toBe("Mary-Jane O'Brien");
      });
    });

    describe('User creation', () => {
      it('should successfully create new user with valid data', () => {
        const result = signup({
          email: 'newuser@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(true);
        expect(result.user).toBeDefined();
        expect(result.user?.email).toBe('newuser@example.com');
        expect(result.user?.firstName).toBe('John');
        expect(result.user?.lastName).toBe('Doe');
        expect(result.user?.role).toBe('user');
      });

      it('should reject duplicate email', () => {
        signup({
          email: 'duplicate@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        const result = signup({
          email: 'duplicate@example.com',
          password: 'Password123!',
          firstName: 'Jane',
          lastName: 'Smith',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Email already registered');
      });

      it('should reject admin email', () => {
        const result = signup({
          email: 'admin@peopleflow.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Email already registered');
      });

      it('should auto-login user after successful signup', () => {
        signup({
          email: 'autologin@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
        });

        const currentUser = getCurrentUser();
        expect(currentUser).not.toBeNull();
        expect(currentUser?.email).toBe('autologin@example.com');
      });
    });
  });

  describe('logout', () => {
    it('should clear current user from localStorage', () => {
      login({
        email: 'admin@peopleflow.com',
        password: 'admin123',
      });

      expect(getCurrentUser()).not.toBeNull();

      logout();

      expect(getCurrentUser()).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    it('should return false when no user is logged in', () => {
      expect(isAuthenticated()).toBe(false);
    });

    it('should return true when user is logged in', () => {
      login({
        email: 'admin@peopleflow.com',
        password: 'admin123',
      });

      expect(isAuthenticated()).toBe(true);
    });

    it('should return false after logout', () => {
      login({
        email: 'admin@peopleflow.com',
        password: 'admin123',
      });
      logout();

      expect(isAuthenticated()).toBe(false);
    });
  });
});
