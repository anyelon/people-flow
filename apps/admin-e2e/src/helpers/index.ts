/**
 * Test Helpers Index
 *
 * Re-exports all helper functions for convenient importing.
 * Provides combined utilities that use both Firebase and MongoDB.
 */

// Re-export Firebase helpers
export {
  initializeFirebaseAdmin,
  getFirebaseAuth,
  createFirebaseUser,
  deleteAllFirebaseUsers,
  verifyFirebaseReady,
  TEST_USERS,
  type TestUserType,
} from './firebase-helper';

// Re-export MongoDB helpers
export {
  getMongoUri,
  getMongoClient,
  getDatabase,
  closeMongoConnection,
  createUserProfile,
  setUserRole,
  getUserByEmail,
  deleteAllUsers,
  deleteAllRoles,
  seedRBACRoles,
  verifyMongoReady,
  type UserProfile,
} from './mongodb-helper';

// Import for combined functions
import { createFirebaseUser } from './firebase-helper';
import {
  createUserProfile,
  deleteAllUsers,
  verifyMongoReady,
} from './mongodb-helper';
import { deleteAllFirebaseUsers, verifyFirebaseReady } from './firebase-helper';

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
 * Create complete test user (Firebase Auth + MongoDB Profile)
 *
 * This is the main function to use when seeding test users.
 * It creates the user in Firebase and their profile in MongoDB.
 */
export async function createTestUser(
  userData: TestUser,
): Promise<{ uid: string; email: string }> {
  const { uid, email, isNew } = await createFirebaseUser(
    userData.email,
    userData.password,
  );

  await createUserProfile({
    firebaseUID: uid,
    email: userData.email,
    firstName: userData.firstName,
    lastName: userData.lastName,
    role: userData.role,
  });

  if (isNew) {
    console.log(
      `✓ Created test user: ${userData.email} (${userData.role || 'user'})`,
    );
  }

  return { uid, email };
}

/**
 * Verify all services are ready
 *
 * Checks that both Firebase Auth Emulator and MongoDB are accessible.
 * Should be called at the start of global-setup.
 */
export async function verifyServicesReady(): Promise<void> {
  console.log('\n🏥 Verifying service health...\n');

  process.stdout.write('⏳ Firebase Auth Emulator...');
  await verifyFirebaseReady();
  console.log(' ✓ Ready');

  process.stdout.write('⏳ MongoDB...');
  await verifyMongoReady();
  console.log(' ✓ Ready');

  console.log('✅ All services ready\n');
}

/**
 * Cleanup all test data
 *
 * Deletes all users from Firebase and MongoDB.
 * Should be called at the start of global-setup to ensure clean state.
 */
export async function cleanupTestUsers(): Promise<void> {
  const firebaseCount = await deleteAllFirebaseUsers();
  console.log(`✓ Deleted ${firebaseCount} Firebase users`);

  const mongoCount = await deleteAllUsers();
  console.log(`✓ Deleted ${mongoCount} MongoDB profiles`);
}

/**
 * Generate unique test user data
 *
 * Creates user data with unique email to prevent conflicts in parallel tests.
 * Use this when tests need to create fresh users (e.g., signup tests).
 */
export function generateTestUser(prefix = 'test'): TestUser {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return {
    email: `${prefix}.${timestamp}.${random}@example.com`,
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User',
  };
}

// Re-export TEST_USERS for convenience
export { TEST_USERS as SEEDED_USERS } from './firebase-helper';
