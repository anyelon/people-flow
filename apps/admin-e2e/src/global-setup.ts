/**
 * Playwright Global Setup
 *
 * Runs once before all tests to seed test data in Firebase emulator.
 * This ensures authenticated page tests have consistent test users available.
 *
 * @see https://playwright.dev/docs/test-global-setup-teardown
 */

import {
  initializeFirebaseAdmin,
  createTestUser,
  cleanupTestUsers,
  TEST_USERS,
  verifyServicesReady,
  seedRBACRoles,
  closeMongoConnection,
} from './helpers';

export default async function globalSetup() {
  console.log('\n🔧 Running global setup...\n');

  try {
    // Initialize Firebase Admin SDK for emulator
    initializeFirebaseAdmin();

    // Verify that required services are running and accessible
    console.log('Verifying required services...');
    await verifyServicesReady();

    // Clean up any previous test users from the emulator
    console.log('🧹 Cleaning up previous test data...');
    await cleanupTestUsers();

    // Seed RBAC roles (must be done before creating test users)
    console.log('🔐 Seeding RBAC roles and permissions...');
    await seedRBACRoles();

    // Create standard test users
    console.log('👥 Creating test users in Firebase emulator...');
    await createTestUser(TEST_USERS.ADMIN);
    await createTestUser(TEST_USERS.REGULAR);

    // Close MongoDB connection (important for clean teardown)
    await closeMongoConnection();

    console.log('\n✅ Global setup complete\n');
  } catch (error) {
    console.error('\n❌ Global setup failed:');
    console.error(error instanceof Error ? error.message : String(error));
    // Ensure connection is closed even on error
    await closeMongoConnection().catch(() => {
      // Ignore errors during cleanup - connection may already be closed
    });
    throw error;
  }
}
