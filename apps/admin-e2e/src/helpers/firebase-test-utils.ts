/**
 * Firebase Test Utilities
 *
 * Helper functions for managing Firebase test users in the emulator.
 * Used by global setup to seed test data before E2E tests run.
 */

import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps } from 'firebase-admin/app';
import { MongoClient } from 'mongodb';

/**
 * Test user data structure
 */
export interface TestUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: string;
}

/**
 * Initialize Firebase Admin SDK for emulator
 */
export function initializeFirebaseAdmin() {
  // Only initialize if not already initialized
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const app = initializeApp({
    projectId: 'demo-test-project',
  });

  // Connect to emulator
  process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';

  return app;
}

/**
 * Create a test user in Firebase Auth emulator using REST API and MongoDB
 *
 * Uses Firebase REST API instead of Admin SDK because the Admin SDK createUser
 * doesn't set up password authentication properly for REST API sign-in in the emulator.
 * This matches the approach used in admin-api auth-service.ts
 */
export async function createTestUser(
  userData: TestUser,
): Promise<{ uid: string; email: string }> {
  const auth = getAuth();

  // MongoDB connection
  const mongoUri =
    process.env.MONGODB_URI || 'mongodb://localhost:27017/peopleflow-dev';
  const mongoClient = new MongoClient(mongoUri);

  // Firebase API key for REST API (use dummy key for emulator)
  const firebaseApiKey = process.env.FIREBASE_API_KEY || 'test-api-key';
  const emulatorHost =
    process.env.FIREBASE_AUTH_EMULATOR_HOST || 'localhost:9099';

  try {
    // Connect to MongoDB
    await mongoClient.connect();
    const db = mongoClient.db();
    const usersCollection = db.collection('users');

    let userUID: string;
    let userEmail: string;
    let isNewUser = false;

    // Try to create user in Firebase Auth using REST API (for emulator compatibility)
    try {
      const baseUrl = `http://${emulatorHost}/identitytoolkit.googleapis.com/v1`;
      const url = `${baseUrl}/accounts:signUp?key=${firebaseApiKey}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userData.email,
          password: userData.password,
          returnSecureToken: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();

        // Check if user already exists
        if (errorData.error?.message?.includes('EMAIL_EXISTS')) {
          // User exists in Firebase, get existing user
          const existingUser = await auth.getUserByEmail(userData.email);
          userUID = existingUser.uid;
          userEmail = existingUser.email || userData.email;
        } else {
          throw new Error(
            `Firebase REST API error: ${errorData.error?.message || 'Unknown error'}`,
          );
        }
      } else {
        const data = await response.json();
        userUID = data.localId;
        userEmail = data.email;
        isNewUser = true;
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('EMAIL_EXISTS')) {
        const existingUser = await auth.getUserByEmail(userData.email);
        userUID = existingUser.uid;
        userEmail = existingUser.email || userData.email;
      } else {
        throw error;
      }
    }

    // Ensure user profile exists in MongoDB
    const existingProfile = await usersCollection.findOne({
      firebaseUid: userUID,
    });

    if (!existingProfile) {
      // Create user profile in MongoDB (matching admin-api schema)
      await usersCollection.insertOne({
        firebaseUid: userUID,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role || 'user',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log(
        `✓ Created MongoDB profile for: ${userData.email} (${userData.role || 'user'})`,
      );
    }

    if (isNewUser) {
      console.log(
        `✓ Created Firebase user: ${userData.email} (${userData.role || 'user'})`,
      );
    } else {
      console.log(`⚠ User already exists: ${userData.email}`);
    }

    return {
      uid: userUID,
      email: userEmail,
    };
  } finally {
    await mongoClient.close();
  }
}

/**
 * Delete all test users from Firebase Auth emulator
 */
export async function cleanupTestUsers() {
  const auth = getAuth();

  try {
    const listUsersResult = await auth.listUsers();
    const deletePromises = listUsersResult.users.map((user) =>
      auth.deleteUser(user.uid),
    );
    await Promise.all(deletePromises);
    console.log(`✓ Deleted ${listUsersResult.users.length} test users`);
  } catch (error) {
    console.error('Failed to cleanup test users:', error);
  }
}

/**
 * Standard test users for E2E tests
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
