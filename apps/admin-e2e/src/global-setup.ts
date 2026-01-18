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
  TEST_USERS,
} from './helpers/firebase-test-utils';

export default async function globalSetup() {
  console.log('\n🔧 Running global setup...\n');

  try {
    // Initialize Firebase Admin SDK for emulator
    initializeFirebaseAdmin();

    // Create standard test users
    console.log('Creating test users in Firebase emulator...');
    await createTestUser(TEST_USERS.ADMIN);
    await createTestUser(TEST_USERS.REGULAR);

    console.log('\n✅ Global setup complete\n');
  } catch (error) {
    console.error('\n❌ Global setup failed:', error);
    throw error;
  }
}
