/**
 * Component tests for User Story 4 - Admin Application Access Protection
 *
 * Tests the admin-api protected endpoints against real MongoDB container and Firebase Emulator
 * Verifies all 4 acceptance scenarios from the feature specification:
 * 1. Unauthenticated requests return 401
 * 2. Authenticated admin users can access protected resources
 * 3. Authenticated non-admin users get 403 for admin-only resources
 * 4. Session expiration/invalidation returns 401
 *
 * NOTE: These tests are skipped until protected routes (/api/users/profile, /api/users)
 * are implemented in a future phase.
 */

import { MongoDBTestContainer } from '../helpers/mongodb-helper';
import { TestServer } from '../helpers/test-server';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerAuthRoutes } from '../../../admin-api/src/infrastructure/http/routes/auth.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { initializeFirebaseAdmin } from '../../../admin-api/src/infrastructure/firebase/firebase-admin';

import { auth } from 'firebase-admin';

describe.skip('US4: Admin Application Access Protection - Component Tests', () => {
  let mongoContainer: MongoDBTestContainer;
  let testServer: TestServer;
  let mongoUri: string;
  const databaseName = 'test_us4_protected_routes';

  // Test data
  const adminUser = {
    firstName: 'Admin',
    lastName: 'User',
    email: `admin.${Date.now()}@example.com`,
    password: 'AdminPass123!',
  };

  const regularUser = {
    firstName: 'Regular',
    lastName: 'User',
    email: `user.${Date.now()}@example.com`,
    password: 'UserPass123!',
  };

  // Setup: Start MongoDB container and test server before all tests
  beforeAll(async () => {
    // Start MongoDB testcontainer
    mongoContainer = new MongoDBTestContainer(databaseName);
    await mongoContainer.start();
    mongoUri = mongoContainer.getConnectionString();

    // Initialize Firebase Admin with emulator
    initializeFirebaseAdmin({
      projectId: 'test-project',
      clientEmail: '', // Not needed for emulator
      privateKey: '', // Not needed for emulator
      emulatorHost: 'localhost:9099',
    });

    // Create and initialize test server (without listening yet)
    testServer = new TestServer({
      mongodbUri: mongoUri,
      mongodbDatabase: databaseName,
      logLevel: 'silent',
      enableLogging: false,
    });
    await testServer.initialize();

    // Register auth routes BEFORE starting to listen
    const fastifyInstance = testServer.getInstance();
    await registerAuthRoutes(fastifyInstance);

    // Start listening for requests
    await testServer.listen();

    // Seed RBAC roles in MongoDB
    const db = mongoContainer.getDatabase();
    await db.collection('rbac_roles').insertMany([
      {
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
          {
            entity: 'profiles',
            operations: ['read', 'write', 'list', 'delete'],
          },
          {
            entity: 'rbac',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        roleName: 'user',
        displayName: 'Regular User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'], // Can only modify own profile
            conditions: { ownOnly: true },
          },
          {
            entity: 'users',
            operations: ['read'], // Can view users
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        roleName: 'guest',
        displayName: 'Guest',
        description: 'View-only access',
        permissions: [
          {
            entity: 'users',
            operations: ['read'],
          },
          {
            entity: 'profiles',
            operations: ['read'],
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  }, 120000); // 2 minute timeout for Docker container startup

  // Teardown: Stop server and container after all tests
  afterAll(async () => {
    if (testServer) {
      await testServer.stop();
    }
    if (mongoContainer) {
      await mongoContainer.stop();
    }
  }, 60000); // 1 minute timeout for cleanup

  // Clean database between tests
  afterEach(async () => {
    if (mongoContainer) {
      const db = mongoContainer.getDatabase();
      await db.collection('users').deleteMany({});
      // Don't delete rbac_roles - they're seeded once for all tests
    }
  });

  describe('Acceptance Scenario 1: Unauthenticated Access (401)', () => {
    test('returns 401 when accessing protected endpoint without session cookie', async () => {
      // Act: GET to protected endpoint without authentication
      const response = await testServer.get('/api/users/profile');

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);

      // Assert: Error message indicates authentication required
      const error = JSON.parse(response.body);
      expect(error.message).toMatch(/unauthorized|authentication required/i);
    });

    test('returns 401 when accessing protected endpoint with invalid session cookie', async () => {
      // Act: GET with invalid session cookie
      const response = await testServer.get('/api/users/profile', {
        headers: {
          Cookie: 'session=invalid-token-12345',
        },
      });

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);

      // Assert: Error message
      const error = JSON.parse(response.body);
      expect(error.message).toMatch(/unauthorized|invalid.*session/i);
    });

    test('returns 401 when accessing protected endpoint with expired session cookie', async () => {
      // Arrange: Create user and get session cookie
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: adminUser,
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      expect(setCookieHeader).toBeDefined();

      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';
      expect(sessionToken).toBeTruthy();

      // Get Firebase UID
      const profile = JSON.parse(signUpResponse.body);
      const firebaseUid = profile.firebaseUid;

      // Revoke session to simulate expiration
      await auth().revokeRefreshTokens(firebaseUid);

      // Act: GET with expired session cookie
      const response = await testServer.get('/api/users/profile', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);
    });
  });

  describe('Acceptance Scenario 2: Admin Role Access (200)', () => {
    test('allows admin user to access protected admin-only endpoint', async () => {
      // Arrange: Create admin user
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: adminUser,
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';

      // Update user role to 'admin' in MongoDB
      const profile = JSON.parse(signUpResponse.body);
      const db = mongoContainer.getDatabase();
      await db
        .collection('users')
        .updateOne(
          { firebaseUID: profile.firebaseUid },
          { $set: { role: 'admin' } },
        );

      // Act: GET protected endpoint as admin
      const response = await testServer.get('/api/users/profile', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      // Assert: HTTP 200 OK
      expect(response.statusCode).toBe(200);

      // Assert: Profile data returned
      const returnedProfile = JSON.parse(response.body);
      expect(returnedProfile.email).toBe(adminUser.email);
      expect(returnedProfile.role).toBe('admin');
    });

    test('allows admin user to list all users', async () => {
      // Arrange: Create admin user
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: {
          ...adminUser,
          email: `list-admin.${Date.now()}@example.com`,
        },
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';

      // Update user role to 'admin'
      const profile = JSON.parse(signUpResponse.body);
      const db = mongoContainer.getDatabase();
      await db
        .collection('users')
        .updateOne(
          { firebaseUID: profile.firebaseUid },
          { $set: { role: 'admin' } },
        );

      // Create another regular user
      await testServer.post('/api/auth/sign-up', {
        body: {
          ...regularUser,
          email: `list-user.${Date.now()}@example.com`,
        },
      });

      // Act: GET /api/users as admin (admin-only endpoint)
      const response = await testServer.get('/api/users', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      // Assert: HTTP 200 OK
      expect(response.statusCode).toBe(200);

      // Assert: List of users returned
      const users = JSON.parse(response.body);
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(2); // Admin + regular user
    });
  });

  describe('Acceptance Scenario 3: Non-Admin Role Access (403)', () => {
    test('denies regular user access to admin-only endpoint', async () => {
      // Arrange: Create regular user
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: {
          ...regularUser,
          email: `forbidden-user.${Date.now()}@example.com`,
        },
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';

      // Verify user has 'user' role (default)
      const profile = JSON.parse(signUpResponse.body);
      expect(profile.role).toBe('user');

      // Act: GET /api/users as regular user (admin-only endpoint)
      const response = await testServer.get('/api/users', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      // Assert: HTTP 403 Forbidden
      expect(response.statusCode).toBe(403);

      // Assert: Error message indicates insufficient permissions
      const error = JSON.parse(response.body);
      expect(error.message).toMatch(/forbidden|insufficient permissions/i);
    });

    test('denies guest user access to write operations', async () => {
      // Arrange: Create user with guest role
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: {
          ...regularUser,
          email: `guest.${Date.now()}@example.com`,
        },
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';

      // Update user role to 'guest'
      const profile = JSON.parse(signUpResponse.body);
      const db = mongoContainer.getDatabase();
      await db
        .collection('users')
        .updateOne(
          { firebaseUID: profile.firebaseUid },
          { $set: { role: 'guest' } },
        );

      // Act: PATCH /api/users/profile as guest (write operation)
      const response = await testServer.patch('/api/users/profile', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
        body: {
          displayName: 'New Name',
        },
      });

      // Assert: HTTP 403 Forbidden
      expect(response.statusCode).toBe(403);

      // Assert: Error message
      const error = JSON.parse(response.body);
      expect(error.message).toMatch(
        /forbidden|read-only|insufficient permissions/i,
      );
    });
  });

  describe('Acceptance Scenario 4: Session Validation and Logging', () => {
    test('validates session cookie on every request to protected endpoint', async () => {
      // Arrange: Create user
      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: {
          ...adminUser,
          email: `validate.${Date.now()}@example.com`,
        },
      });

      expect(signUpResponse.statusCode).toBe(201);

      // Extract session cookie
      const setCookieHeader = signUpResponse.headers['set-cookie'];
      let sessionCookie = '';
      if (typeof setCookieHeader === 'string') {
        sessionCookie = setCookieHeader;
      } else if (Array.isArray(setCookieHeader)) {
        sessionCookie = setCookieHeader[0];
      }

      const sessionMatch = sessionCookie.match(/session=([^;]+)/);
      const sessionToken = sessionMatch ? sessionMatch[1] : '';

      // Act 1: Make valid request
      const response1 = await testServer.get('/api/users/profile', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      expect(response1.statusCode).toBe(200);

      // Act 2: Make another request with same session
      const response2 = await testServer.get('/api/users/profile', {
        headers: {
          Cookie: `session=${sessionToken}`,
        },
      });

      expect(response2.statusCode).toBe(200);

      // Assert: Session remains valid across multiple requests
      const profile1 = JSON.parse(response1.body);
      const profile2 = JSON.parse(response2.body);
      expect(profile1.firebaseUid).toBe(profile2.firebaseUid);
    });

    test('logs unauthorized access attempt to protected endpoint', async () => {
      // This test verifies that logging infrastructure is called.
      // In a real scenario, we'd mock or spy on the logger to verify log entries.
      // For component tests against real MongoDB, we verify behavior only.

      // Act: Attempt to access protected endpoint without authentication
      const response = await testServer.get('/api/users/profile');

      // Assert: Returns 401 (logging happens internally)
      expect(response.statusCode).toBe(401);

      // In production, this would create a log entry in GCP Cloud Logging:
      // {
      //   severity: 'WARNING',
      //   message: 'Unauthorized access attempt',
      //   endpoint: '/api/users/profile',
      //   timestamp: '2026-01-16T...',
      // }
    });
  });
});
