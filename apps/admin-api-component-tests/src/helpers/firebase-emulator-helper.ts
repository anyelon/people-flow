/**
 * Firebase Emulator helper for component tests
 * Provides utilities for managing Firebase Authentication emulator
 */

import { initializeApp, deleteApp, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { waitFor } from './docker-helper';

/**
 * Firebase emulator configuration
 */
export interface FirebaseEmulatorConfig {
  projectId: string;
  authEmulatorHost?: string;
  authEmulatorPort?: number;
}

/**
 * Firebase test user data
 */
export interface TestUser {
  uid: string;
  email: string;
  password: string;
  displayName?: string;
  emailVerified?: boolean;
  disabled?: boolean;
}

/**
 * Firebase Emulator manager for component tests
 * Manages Firebase Admin SDK connection to emulator
 */
export class FirebaseEmulatorHelper {
  private app: App | null = null;
  private auth: Auth | null = null;
  private config: FirebaseEmulatorConfig;

  constructor(config?: Partial<FirebaseEmulatorConfig>) {
    this.config = {
      projectId: config?.projectId || 'demo-test-project',
      authEmulatorHost: config?.authEmulatorHost || 'localhost',
      authEmulatorPort: config?.authEmulatorPort || 9099,
    };
  }

  /**
   * Initialize Firebase Admin SDK for emulator
   * Sets environment variables to connect to emulator
   */
  async initialize(): Promise<void> {
    // Set emulator environment variables
    process.env.FIREBASE_AUTH_EMULATOR_HOST = `${this.config.authEmulatorHost}:${this.config.authEmulatorPort}`;
    process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080'; // Default Firestore emulator port

    // Initialize Firebase Admin with demo project
    this.app = initializeApp({
      projectId: this.config.projectId,
    });

    this.auth = getAuth(this.app);

    // Wait for emulator to be ready
    await waitFor(async () => {
      try {
        // Try to list users to verify connection
        await this.auth!.listUsers(1);
        return true;
      } catch (error) {
        return false;
      }
    }, 30000);
  }

  /**
   * Cleanup Firebase Admin SDK
   */
  async cleanup(): Promise<void> {
    if (this.app) {
      await deleteApp(this.app);
      this.app = null;
      this.auth = null;
    }

    // Clean up environment variables
    delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    delete process.env.FIRESTORE_EMULATOR_HOST;
  }

  /**
   * Get Firebase Auth instance
   */
  getAuth(): Auth {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }
    return this.auth;
  }

  /**
   * Create a test user in the emulator
   */
  async createTestUser(userData: Partial<TestUser>): Promise<TestUser> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    const user = await this.auth.createUser({
      uid: userData.uid,
      email: userData.email,
      password: userData.password || 'TestPassword123!',
      displayName: userData.displayName,
      emailVerified: userData.emailVerified ?? true,
      disabled: userData.disabled ?? false,
    });

    return {
      uid: user.uid,
      email: user.email!,
      password: userData.password || 'TestPassword123!',
      displayName: user.displayName,
      emailVerified: user.emailVerified,
      disabled: user.disabled,
    };
  }

  /**
   * Create multiple test users
   */
  async createTestUsers(users: Partial<TestUser>[]): Promise<TestUser[]> {
    const createdUsers: TestUser[] = [];

    for (const userData of users) {
      const user = await this.createTestUser(userData);
      createdUsers.push(user);
    }

    return createdUsers;
  }

  /**
   * Delete a test user
   */
  async deleteTestUser(uid: string): Promise<void> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    await this.auth.deleteUser(uid);
  }

  /**
   * Delete all users from the emulator
   * Useful for cleanup between tests
   */
  async deleteAllUsers(): Promise<void> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    const listUsersResult = await this.auth.listUsers();
    const uids = listUsersResult.users.map((user) => user.uid);

    if (uids.length > 0) {
      await this.auth.deleteUsers(uids);
    }
  }

  /**
   * Create a custom token for a user
   * Used for testing authenticated requests
   */
  async createCustomToken(uid: string): Promise<string> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    return this.auth.createCustomToken(uid);
  }

  /**
   * Create a session cookie for a user
   * Used for testing session-based authentication
   */
  async createSessionCookie(
    idToken: string,
    expiresIn: number = 60 * 60 * 24 * 5 * 1000 // 5 days in milliseconds
  ): Promise<string> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    return this.auth.createSessionCookie(idToken, { expiresIn });
  }

  /**
   * Verify a session cookie
   * Used for testing session validation
   */
  async verifySessionCookie(sessionCookie: string): Promise<{
    uid: string;
    email?: string;
  }> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    const decodedClaims = await this.auth.verifySessionCookie(sessionCookie);

    return {
      uid: decodedClaims.uid,
      email: decodedClaims.email,
    };
  }

  /**
   * Get user by UID
   */
  async getUser(uid: string): Promise<{
    uid: string;
    email?: string;
    displayName?: string;
    emailVerified: boolean;
    disabled: boolean;
  }> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    const user = await this.auth.getUser(uid);

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      emailVerified: user.emailVerified,
      disabled: user.disabled,
    };
  }

  /**
   * Set custom user claims
   * Used for testing RBAC with custom claims
   */
  async setCustomUserClaims(
    uid: string,
    claims: Record<string, unknown>
  ): Promise<void> {
    if (!this.auth) {
      throw new Error('Firebase Admin not initialized');
    }

    await this.auth.setCustomUserClaims(uid, claims);
  }

  /**
   * Get emulator URL for Auth
   */
  getEmulatorUrl(): string {
    return `http://${this.config.authEmulatorHost}:${this.config.authEmulatorPort}`;
  }
}

/**
 * Create and initialize a Firebase emulator helper
 * Convenience function for single-line setup
 */
export async function createFirebaseEmulatorHelper(
  config?: Partial<FirebaseEmulatorConfig>
): Promise<FirebaseEmulatorHelper> {
  const helper = new FirebaseEmulatorHelper(config);
  await helper.initialize();
  return helper;
}
