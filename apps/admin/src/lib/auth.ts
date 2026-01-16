import type { User, AuthCredentials, SignupData, AuthResult } from './auth-types';
import { signInFormSchema, signUpFormSchema } from '@my-workspace/validation';

const STORAGE_KEYS = {
  USERS: 'peopleflow_users',
  CURRENT_USER: 'peopleflow_current_user',
} as const;

/**
 * Sample hardcoded admin account for testing
 */
const SAMPLE_ADMIN: User = {
  id: 'admin-001',
  email: 'admin@peopleflow.com',
  firstName: 'Admin',
  lastName: 'User',
  role: 'admin',
  createdAt: new Date().toISOString(),
};

const SAMPLE_PASSWORD = 'admin123';

/**
 * Get all registered users from localStorage
 */
function getUsers(): Array<{ user: User; password: string }> {
  if (typeof window === 'undefined') {
    return [];
  }

  const stored = localStorage.getItem(STORAGE_KEYS.USERS);
  if (!stored) {
    return [];
  }

  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

/**
 * Save users to localStorage
 */
function saveUsers(users: Array<{ user: User; password: string }>): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

/**
 * Get current logged-in user from localStorage
 */
export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

/**
 * Save current user to localStorage
 */
function setCurrentUser(user: User): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
}

/**
 * Clear current user from localStorage
 */
export function clearCurrentUser(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

/**
 * Login with email and password
 * Checks against sample admin account and registered users
 */
export function login(credentials: AuthCredentials): AuthResult {
  // Validate credentials using Zod schema
  const validationResult = signInFormSchema.safeParse(credentials);

  if (!validationResult.success) {
    return {
      success: false,
      error: validationResult.error.issues[0].message,
    };
  }

  const { email, password } = validationResult.data;

  // Check against sample admin account
  if (email === SAMPLE_ADMIN.email && password === SAMPLE_PASSWORD) {
    setCurrentUser(SAMPLE_ADMIN);
    return {
      success: true,
      user: SAMPLE_ADMIN,
    };
  }

  // Check against registered users
  const users = getUsers();
  const found = users.find(
    (u) => u.user.email === email && u.password === password
  );

  if (found) {
    setCurrentUser(found.user);
    return {
      success: true,
      user: found.user,
    };
  }

  return {
    success: false,
    error: 'Invalid email or password',
  };
}

/**
 * Signup a new user
 * Stores user data in localStorage
 */
export function signup(data: SignupData): AuthResult {
  // Validate signup data using Zod schema
  const validationResult = signUpFormSchema.safeParse(data);

  if (!validationResult.success) {
    return {
      success: false,
      error: validationResult.error.issues[0].message,
    };
  }

  const { email, password, firstName, lastName } = validationResult.data;

  // Check if email already exists
  const users = getUsers();
  const exists = users.some((u) => u.user.email === email);

  if (exists || email === SAMPLE_ADMIN.email) {
    return {
      success: false,
      error: 'Email already registered',
    };
  }

  // Create new user
  const newUser: User = {
    id: `user-${Date.now()}`,
    email,
    firstName,
    lastName,
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  // Save user
  users.push({ user: newUser, password });
  saveUsers(users);

  // Auto-login
  setCurrentUser(newUser);

  return {
    success: true,
    user: newUser,
  };
}

/**
 * Logout current user
 */
export function logout(): void {
  clearCurrentUser();
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return getCurrentUser() !== null;
}
