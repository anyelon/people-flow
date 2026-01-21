/**
 * Firebase Test Helper
 *
 * Firebase Authentication utilities for E2E tests.
 * Handles Firebase Admin SDK and Auth Emulator operations.
 */
import { getAuth, Auth } from 'firebase-admin/auth';
import { initializeApp, getApps, App } from 'firebase-admin/app';
import { createConnection } from 'net';
import { getConfig } from '@my-workspace/config';

/**
 * Initialize Firebase Admin SDK for emulator
 */
export function initializeFirebaseAdmin(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const config = getConfig();

  // Set emulator environment variables
  if (config.firebase.useEmulator) {
    process.env.FIRESTORE_EMULATOR_HOST = `localhost:${config.ports.firestoreEmulator}`;
    process.env.FIREBASE_AUTH_EMULATOR_HOST = `localhost:${config.ports.firebaseAuthEmulator}`;
  }

  const app = initializeApp({ projectId: config.firebase.projectId });
  return app;
}

/**
 * Get Firebase Auth instance
 */
export function getFirebaseAuth(): Auth {
  if (getApps().length === 0) {
    initializeFirebaseAdmin();
  }
  return getAuth();
}

/**
 * Create user in Firebase Auth using Admin SDK
 *
 * Creates user with password in Firebase Auth emulator.
 * Admin SDK respects the project ID from initializeApp().
 */
export async function createFirebaseUser(
  email: string,
  password: string,
): Promise<{ uid: string; email: string; isNew: boolean }> {
  const auth = getFirebaseAuth();

  try {
    // Try to get existing user
    const existingUser = await auth.getUserByEmail(email);
    return {
      uid: existingUser.uid,
      email: existingUser.email || email,
      isNew: false,
    };
  } catch (error: unknown) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'auth/user-not-found'
    ) {
      // User doesn't exist, create new one
      const newUser = await auth.createUser({
        email,
        password,
        emailVerified: false,
      });
      return { uid: newUser.uid, email: newUser.email || email, isNew: true };
    }
    throw error;
  }
}

/**
 * Delete all Firebase users
 */
export async function deleteAllFirebaseUsers(): Promise<number> {
  const auth = getFirebaseAuth();
  const listResult = await auth.listUsers();
  await Promise.all(listResult.users.map((user) => auth.deleteUser(user.uid)));
  return listResult.users.length;
}

/**
 * Verify Firebase Auth Emulator is running
 */
export async function verifyFirebaseReady(): Promise<void> {
  const config = getConfig();
  await checkPortOpen('localhost', config.ports.firebaseAuthEmulator);
}

/**
 * Check if a port is open and accepting connections
 */
function checkPortOpen(host: string, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ port, host });
    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new Error(`Timeout on port ${port}`));
    }, 5000);

    socket.on('connect', () => {
      clearTimeout(timeout);
      socket.destroy();
      resolve();
    });
    socket.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

/**
 * Standard test users for E2E tests
 *
 * These users are seeded in global-setup.ts and available for all tests.
 * Use these for login tests instead of signing up fresh users.
 */
export const TEST_USERS = {
  ADMIN: {
    email: 'admin@example.com',
    password: 'Admin@1234',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
  },
  REGULAR: {
    email: 'user@example.com',
    password: 'User@1234',
    firstName: 'Regular',
    lastName: 'User',
    role: 'user',
  },
} as const;

/**
 * Test user type
 */
export type TestUserType = (typeof TEST_USERS)[keyof typeof TEST_USERS];
