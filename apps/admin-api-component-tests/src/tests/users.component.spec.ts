/**
 * Component tests for Users API Endpoint Protection (US5)
 *
 * Tests that users endpoints are properly protected with
 * authentication and RBAC authorization.
 *
 * These tests verify:
 * - T105: POST /api/users without auth returns 401
 * - T106: DELETE /api/users with user role returns 403
 * - T107: DELETE /api/users with admin role returns 200
 */

import { TestServer } from '../helpers/test-server';
import {
  FirebaseEmulatorHelper,
  createFirebaseEmulatorHelper,
} from '../helpers/firebase-emulator-helper';
import { MongoDBHelper, createMongoDBHelper } from '../helpers/mongodb-helper';
import { adminUser, regularUser } from '../fixtures/users.fixture';
import { adminRole, userRole } from '../fixtures/roles.fixture';

// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerAuthRoutes } from '../../../admin-api/src/infrastructure/http/routes/auth.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerUsersRoutes } from '../../../admin-api/src/infrastructure/http/routes/users.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { initializeFirebaseAdmin } from '../../../admin-api/src/infrastructure/firebase/firebase-admin';

// Polyfill for it.skipIf (not available in all Jest versions)
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace jest {
    interface It {
      skipIf: (condition: boolean) => typeof it;
    }
  }
}

if (!it.skipIf) {
  it.skipIf = (condition: boolean) => (condition ? it.skip : it);
}

describe('Users API Endpoint Protection (US5)', () => {
  let testServer: TestServer;
  let firebaseHelper: FirebaseEmulatorHelper;
  let mongoHelper: MongoDBHelper;

  // Skip these tests if not in component test environment
  const isComponentTestEnv = process.env.COMPONENT_TEST === 'true';

  beforeAll(async () => {
    if (!isComponentTestEnv) {
      console.log('Skipping component tests - COMPONENT_TEST env var not set');
      return;
    }

    // Initialize MongoDB helper with test database
    mongoHelper = await createMongoDBHelper({
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
      database: process.env.MONGODB_DATABASE || 'test_db',
    });

    // Initialize Firebase emulator helper
    firebaseHelper = await createFirebaseEmulatorHelper({
      projectId: process.env.FIREBASE_PROJECT_ID || 'demo-test-project',
      authEmulatorHost: 'localhost',
      authEmulatorPort: 9099,
    });

    // Initialize Firebase Admin SDK for the test server
    initializeFirebaseAdmin({
      projectId: process.env.FIREBASE_PROJECT_ID || 'demo-test-project',
      clientEmail:
        'firebase-adminsdk@demo-test-project.iam.gserviceaccount.com',
      privateKey: 'fake-key-for-emulator',
      emulatorHost: 'localhost:9099',
    });

    // Create test server
    testServer = new TestServer({
      mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
      mongodbDatabase: process.env.MONGODB_DATABASE || 'test_db',
      enableLogging: false,
    });

    await testServer.initialize();

    // Register routes
    const fastify = testServer.getInstance();
    await registerAuthRoutes(fastify);
    await registerUsersRoutes(fastify);

    // Start listening
    await testServer.listen();

    // Seed RBAC roles
    await seedRoles();
  }, 60000);

  afterAll(async () => {
    if (!isComponentTestEnv) {
      return;
    }

    await testServer?.stop();
    await firebaseHelper?.cleanup();
  });

  /**
   * Seed RBAC roles into the database
   */
  async function seedRoles(): Promise<void> {
    const db = mongoHelper.getDb();
    const rolesCollection = db.collection('rbac_roles');

    // Clear existing roles
    await rolesCollection.deleteMany({});

    // Insert admin role with full permissions
    await rolesCollection.insertOne({
      roleName: adminRole.roleName,
      displayName: adminRole.displayName,
      description: adminRole.description,
      permissions: adminRole.permissions,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Insert user role with limited permissions
    await rolesCollection.insertOne({
      roleName: userRole.roleName,
      displayName: userRole.displayName,
      description: userRole.description,
      permissions: userRole.permissions,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Create a test user in Firebase and MongoDB
   * Returns the session cookie for authentication
   */
  async function createTestUserWithSession(
    email: string,
    password: string,
    role: string,
  ): Promise<{ token: string; firebaseUid: string; mongoUserId: string }> {
    // Create user in Firebase emulator
    const firebaseUser = await firebaseHelper.createTestUser({
      email,
      password,
      emailVerified: true,
    });

    // Create custom token and session
    const customToken = await firebaseHelper.createCustomToken(
      firebaseUser.uid,
    );

    // Create user profile in MongoDB
    const db = mongoHelper.getDb();
    const usersCollection = db.collection('users');

    const mongoResult = await usersCollection.insertOne({
      firebaseUID: firebaseUser.uid,
      email: email.toLowerCase(),
      firstName: 'Test',
      lastName: 'User',
      displayName: 'Test User',
      avatarURL: '',
      role,
      status: 'active',
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // For component tests, we'll use the custom token directly as Authorization bearer
    // In production, this would be exchanged for a session cookie
    return {
      token: customToken,
      firebaseUid: firebaseUser.uid,
      mongoUserId: mongoResult.insertedId.toString(),
    };
  }

  /**
   * Clean up test users between tests
   */
  async function cleanupTestUsers(): Promise<void> {
    await firebaseHelper.deleteAllUsers();
    const db = mongoHelper.getDb();
    await db.collection('users').deleteMany({});
  }

  describe('GET /api/users', () => {
    beforeEach(async () => {
      if (!isComponentTestEnv) {
        return;
      }
      await cleanupTestUsers();
    });

    describe('without authentication', () => {
      it.skipIf(!isComponentTestEnv)('returns 401 Unauthorized', async () => {
        // Act: Make request without auth headers
        const response = await testServer.getInstance().inject({
          method: 'GET',
          url: '/api/users',
        });

        // Assert
        expect(response.statusCode).toBe(401);
        const body = JSON.parse(response.body);
        expect(body.error.code).toBe('UNAUTHORIZED');
      });
    });

    describe('with authentication (user role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 403 Forbidden - user role cannot list users',
        async () => {
          // Arrange: Create authenticated user with "user" role
          const { token } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'GET',
            url: '/api/users',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(403);
          const body = JSON.parse(response.body);
          expect(body.error.code).toBe('FORBIDDEN');
        },
      );
    });

    describe('with authentication (admin role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 200 OK - admin role can list users',
        async () => {
          // Arrange: Create authenticated user with "admin" role
          const { token } = await createTestUserWithSession(
            adminUser.email,
            'TestPassword123!',
            adminUser.role,
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'GET',
            url: '/api/users',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(200);
          const body = JSON.parse(response.body);
          expect(body.data).toBeDefined();
          expect(Array.isArray(body.data)).toBe(true);
        },
      );
    });
  });

  describe('POST /api/users (T105)', () => {
    beforeEach(async () => {
      if (!isComponentTestEnv) {
        return;
      }
      await cleanupTestUsers();
    });

    describe('without authentication', () => {
      it.skipIf(!isComponentTestEnv)('returns 401 Unauthorized', async () => {
        // Act
        const response = await testServer.getInstance().inject({
          method: 'POST',
          url: '/api/users',
          payload: {
            email: 'newuser@example.com',
            firstName: 'New',
            lastName: 'User',
            role: 'user',
          },
        });

        // Assert
        expect(response.statusCode).toBe(401);
        const body = JSON.parse(response.body);
        expect(body.error.code).toBe('UNAUTHORIZED');
      });
    });

    describe('with authentication (user role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 403 Forbidden - user role cannot create users',
        async () => {
          // Arrange
          const { token } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'POST',
            url: '/api/users',
            headers: {
              Authorization: `Bearer ${token}`,
            },
            payload: {
              email: 'newuser@example.com',
              firstName: 'New',
              lastName: 'User',
              role: 'user',
            },
          });

          // Assert
          expect(response.statusCode).toBe(403);
          const body = JSON.parse(response.body);
          expect(body.error.code).toBe('FORBIDDEN');
        },
      );
    });
  });

  describe('GET /api/users/:id', () => {
    beforeEach(async () => {
      if (!isComponentTestEnv) {
        return;
      }
      await cleanupTestUsers();
    });

    describe('without authentication', () => {
      it.skipIf(!isComponentTestEnv)('returns 401 Unauthorized', async () => {
        // Act
        const response = await testServer.getInstance().inject({
          method: 'GET',
          url: '/api/users/some-user-id',
        });

        // Assert
        expect(response.statusCode).toBe(401);
        const body = JSON.parse(response.body);
        expect(body.error.code).toBe('UNAUTHORIZED');
      });
    });

    describe('with authentication (user role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 200 OK for reading own profile',
        async () => {
          // Arrange: Create authenticated user
          const { token, firebaseUid } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );

          // Act: Get own user by Firebase UID
          const response = await testServer.getInstance().inject({
            method: 'GET',
            url: `/api/users/${firebaseUid}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(200);
        },
      );

      it.skipIf(!isComponentTestEnv)(
        'returns 403 Forbidden for reading other user profile',
        async () => {
          // Arrange: Create two users
          const { token } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );
          const { firebaseUid: otherUserId } = await createTestUserWithSession(
            'other@example.com',
            'TestPassword123!',
            'user',
          );

          // Act: Try to get other user
          const response = await testServer.getInstance().inject({
            method: 'GET',
            url: `/api/users/${otherUserId}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(403);
        },
      );
    });

    describe('with authentication (admin role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 200 OK for reading any user profile',
        async () => {
          // Arrange: Create admin and regular user
          const { token } = await createTestUserWithSession(
            adminUser.email,
            'TestPassword123!',
            adminUser.role,
          );
          const { firebaseUid: regularUserId } =
            await createTestUserWithSession(
              regularUser.email,
              'TestPassword123!',
              regularUser.role,
            );

          // Act: Admin gets other user's profile
          const response = await testServer.getInstance().inject({
            method: 'GET',
            url: `/api/users/${regularUserId}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(200);
        },
      );
    });
  });

  describe('DELETE /api/users/:id (T106, T107)', () => {
    beforeEach(async () => {
      if (!isComponentTestEnv) {
        return;
      }
      await cleanupTestUsers();
    });

    describe('without authentication', () => {
      it.skipIf(!isComponentTestEnv)('returns 401 Unauthorized', async () => {
        // Act
        const response = await testServer.getInstance().inject({
          method: 'DELETE',
          url: '/api/users/some-user-id',
        });

        // Assert
        expect(response.statusCode).toBe(401);
        const body = JSON.parse(response.body);
        expect(body.error.code).toBe('UNAUTHORIZED');
      });
    });

    describe('with authentication (user role) - T106', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 403 Forbidden - user role cannot delete users',
        async () => {
          // Arrange
          const { token } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );
          const { firebaseUid: otherUserId } = await createTestUserWithSession(
            'todelete@example.com',
            'TestPassword123!',
            'user',
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'DELETE',
            url: `/api/users/${otherUserId}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(403);
          const body = JSON.parse(response.body);
          expect(body.error.code).toBe('FORBIDDEN');
        },
      );
    });

    describe('with authentication (admin role) - T107', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 200 OK - admin role can delete users',
        async () => {
          // Arrange
          const { token } = await createTestUserWithSession(
            adminUser.email,
            'TestPassword123!',
            adminUser.role,
          );
          const { firebaseUid } = await createTestUserWithSession(
            'todelete2@example.com',
            'TestPassword123!',
            'user',
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'DELETE',
            url: `/api/users/${firebaseUid}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          // Assert
          expect(response.statusCode).toBe(200);
        },
      );
    });
  });

  describe('PATCH /api/users/:id', () => {
    beforeEach(async () => {
      if (!isComponentTestEnv) {
        return;
      }
      await cleanupTestUsers();
    });

    describe('without authentication', () => {
      it.skipIf(!isComponentTestEnv)('returns 401 Unauthorized', async () => {
        // Act
        const response = await testServer.getInstance().inject({
          method: 'PATCH',
          url: '/api/users/some-user-id',
          payload: {
            firstName: 'Updated',
          },
        });

        // Assert
        expect(response.statusCode).toBe(401);
      });
    });

    describe('with authentication (user role)', () => {
      it.skipIf(!isComponentTestEnv)(
        'returns 200 OK for updating own profile',
        async () => {
          // Arrange
          const { token, firebaseUid } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );

          // Act: Update own profile
          const response = await testServer.getInstance().inject({
            method: 'PATCH',
            url: `/api/users/${firebaseUid}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
            payload: {
              firstName: 'UpdatedFirst',
            },
          });

          // Assert
          expect(response.statusCode).toBe(200);
        },
      );

      it.skipIf(!isComponentTestEnv)(
        'returns 403 Forbidden for updating other user profile',
        async () => {
          // Arrange
          const { token } = await createTestUserWithSession(
            regularUser.email,
            'TestPassword123!',
            regularUser.role,
          );
          const { firebaseUid: otherUserId } = await createTestUserWithSession(
            'other2@example.com',
            'TestPassword123!',
            'user',
          );

          // Act
          const response = await testServer.getInstance().inject({
            method: 'PATCH',
            url: `/api/users/${otherUserId}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
            payload: {
              firstName: 'Hacked',
            },
          });

          // Assert
          expect(response.statusCode).toBe(403);
        },
      );
    });
  });
});
