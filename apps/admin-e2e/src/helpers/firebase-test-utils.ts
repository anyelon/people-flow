/**
 * Firebase Test Utilities
 *
 * Helper functions for managing Firebase test users in the emulator.
 * Used by global setup to seed test data before E2E tests run.
 */

import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps } from 'firebase-admin/app';
import { MongoClient } from 'mongodb';
import { createConnection } from 'net';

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

  // Set emulator env vars BEFORE initialization - SDK reads these during init
  process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';

  const app = initializeApp({
    projectId: 'demo-test-project',
  });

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
  // MongoDB connection
  // Use MONGODB_URI from environment, with database name appended if needed
  let mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    // Default local development database
    mongoUri = 'mongodb://localhost:27017/peopleflow-dev';
  } else if (!mongoUri.includes('mongodb://')) {
    // Handle case where only host:port is provided
    mongoUri = `mongodb://${mongoUri}`;
  }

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
        // User exists in Firebase, use sign-in REST API to get the UID
        const signInUrl = `${baseUrl}/accounts:signInWithPassword?key=${firebaseApiKey}`;
        const signInResponse = await fetch(signInUrl, {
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

        if (signInResponse.ok) {
          const signInData = await signInResponse.json();
          userUID = signInData.localId;
          userEmail = signInData.email;
        } else {
          const signInError = await signInResponse.json();
          throw new Error(
            `User exists but sign-in failed: ${signInError.error?.message || 'Unknown error'}`,
          );
        }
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

    // Ensure user profile exists in MongoDB
    const existingProfile = await usersCollection.findOne({
      firebaseUID: userUID,
    });

    if (!existingProfile) {
      // Create user profile in MongoDB (matching admin-api schema)
      const profile = {
        firebaseUID: userUID,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        displayName: `${userData.firstName} ${userData.lastName}`,
        avatarURL: '',
        role: userData.role || 'user',
        status: 'active',
        metadata: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await usersCollection.insertOne(profile);
      console.log(
        `✓ Created MongoDB profile for: ${userData.email} (${userData.role || 'user'}) with firebaseUID: ${userUID}`,
      );
    } else {
      console.log(
        `⚠ MongoDB profile already exists for: ${userData.email} with firebaseUID: ${userUID}`,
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
 * Delete all test users from Firebase Auth emulator and MongoDB
 */
export async function cleanupTestUsers() {
  const auth = getAuth();
  let mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    mongoUri = 'mongodb://localhost:27017/peopleflow-dev';
  } else if (!mongoUri.includes('mongodb://')) {
    mongoUri = `mongodb://${mongoUri}`;
  }

  const mongoClient = new MongoClient(mongoUri);

  try {
    // Clean up Firebase Auth
    const listUsersResult = await auth.listUsers();
    const deletePromises = listUsersResult.users.map((user) =>
      auth.deleteUser(user.uid),
    );
    await Promise.all(deletePromises);
    console.log(
      `✓ Deleted ${listUsersResult.users.length} test users from Firebase`,
    );

    // Clean up MongoDB user profiles
    await mongoClient.connect();
    const db = mongoClient.db();
    const usersCollection = db.collection('users');
    const deleteResult = await usersCollection.deleteMany({});
    console.log(
      `✓ Deleted ${deleteResult.deletedCount} user profiles from MongoDB`,
    );
  } catch (error) {
    console.error('Failed to cleanup test users:', error);
  } finally {
    await mongoClient.close();
  }
}

/**
 * Default RBAC roles with permissions
 */
const DEFAULT_RBAC_ROLES = [
  {
    roleName: 'admin',
    displayName: 'Administrator',
    description:
      'Full system access, can modify all entities and manage permissions',
    permissions: [
      { entity: 'users', operations: ['read', 'write', 'list', 'delete'] },
      { entity: 'profiles', operations: ['read', 'write', 'list', 'delete'] },
      { entity: 'rbac', operations: ['read', 'write', 'list', 'delete'] },
      { entity: 'jobs', operations: ['read', 'write', 'list', 'delete'] },
      { entity: 'people', operations: ['read', 'write', 'list', 'delete'] },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    roleName: 'user',
    displayName: 'Standard User',
    description: 'Can view all data and modify own profile',
    permissions: [
      { entity: 'users', operations: ['read', 'list'] },
      {
        entity: 'profiles',
        operations: ['read', 'list', 'write'],
        conditions: { ownProfile: true },
      },
      { entity: 'jobs', operations: ['read', 'list'] },
      { entity: 'people', operations: ['read', 'list'] },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    roleName: 'guest',
    displayName: 'Guest',
    description: 'View-only access to public data',
    permissions: [
      { entity: 'users', operations: ['read', 'list'] },
      { entity: 'profiles', operations: ['read', 'list'] },
      { entity: 'jobs', operations: ['read', 'list'] },
      { entity: 'people', operations: ['read', 'list'] },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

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

/**
 * Seed RBAC roles into MongoDB
 */
export async function seedRBACRoles(): Promise<void> {
  let mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    mongoUri = 'mongodb://localhost:27017/peopleflow-dev';
  } else if (!mongoUri.includes('mongodb://')) {
    mongoUri = `mongodb://${mongoUri}`;
  }

  const mongoClient = new MongoClient(mongoUri);

  try {
    await mongoClient.connect();
    const db = mongoClient.db();
    const rolesCollection = db.collection('rbac_roles');

    // Check for existing roles
    const existingCount = await rolesCollection.countDocuments();

    if (existingCount === 0) {
      // Seed default roles
      await rolesCollection.insertMany(DEFAULT_RBAC_ROLES);
      console.log(
        `✓ Seeded ${DEFAULT_RBAC_ROLES.length} RBAC roles to MongoDB`,
      );
    } else {
      console.log(`⚠ RBAC roles already exist (${existingCount} roles)`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('ECONNREFUSED')) {
      throw new Error(
        'Failed to connect to MongoDB. Make sure MongoDB is running.',
      );
    }
    throw error;
  } finally {
    await mongoClient.close();
  }
}

/**
 * Verify that required services are ready and accessible
 * Retries with exponential backoff to handle startup timing
 */
export async function verifyServicesReady(): Promise<void> {
  const services = {
    'Firebase Auth Emulator': {
      port: 9099,
      name: 'firebase',
    },
    MongoDB: {
      uri: 'mongodb://localhost:27017/admin',
      port: 27017,
      name: 'mongodb',
    },
  };

  console.log('\n🏥 Verifying service health...\n');

  for (const [displayName, config] of Object.entries(services)) {
    await verifyServiceReady(displayName, config);
  }

  console.log('✅ All services are ready\n');
}

async function verifyServiceReady(
  displayName: string,
  config: { uri?: string; port: number; name: string },
): Promise<void> {
  const maxRetries = 30; // 30 seconds @ 1s intervals
  const retryInterval = 1000;
  let lastError: Error | null = null;

  process.stdout.write(`⏳ Waiting for ${displayName}...`);

  for (let i = 0; i < maxRetries; i++) {
    try {
      if (config.name === 'mongodb' && config.uri) {
        const mongoClient = new MongoClient(config.uri);
        await mongoClient.connect();
        await mongoClient.close();
      } else if (config.name === 'firebase') {
        // For Firebase, just check if port is open using TCP connection
        await checkPortOpen('localhost', config.port);
      }

      console.log(` ✓ Ready (${i > 0 ? i + 1 : 'immediate'})`);
      return;
    } catch (error) {
      lastError = error as Error;

      if (i < maxRetries - 1) {
        process.stdout.write('.');
        await new Promise((resolve) => setTimeout(resolve, retryInterval));
      }
    }
  }

  const errorMsg = lastError?.message || 'Unknown error';
  const serviceLocation =
    config.name === 'firebase' ? `localhost:${config.port}` : config.uri;
  throw new Error(
    `Failed to connect to ${displayName} at ${serviceLocation}\n` +
      `Error: ${errorMsg}\n\n` +
      `Make sure the following services are running:\n` +
      `  - Firebase Emulator: firebase emulators:start --only auth --project demo-test-project\n` +
      `  - MongoDB: docker-compose up -d mongodb\n`,
  );
}

/**
 * Check if a port is open and accepting connections
 */
function checkPortOpen(host: string, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ port, host });
    const timeoutId = setTimeout(() => {
      socket.destroy();
      reject(new Error(`Connection timeout on port ${port}`));
    }, 5000);

    socket.on('connect', () => {
      clearTimeout(timeoutId);
      socket.destroy();
      resolve();
    });

    socket.on('error', (err) => {
      clearTimeout(timeoutId);
      reject(err);
    });
  });
}
