/**
 * Component tests for Authentication
 *
 * Tests sign-in endpoint against real MongoDB container and Firebase Emulator
 * Covers:
 * - T119: Successful sign-in
 * - T120: Invalid credentials (401)
 * - T079N: GET /api/auth/session endpoint
 */

// CRITICAL: Set Firebase emulator env vars BEFORE any imports
// Firebase Admin SDK is a singleton and reads env vars on first import
// These values MUST match docker-compose.test.yml and ciConfig
process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
process.env.FIREBASE_PROJECT_ID = 'demo-test-project';
process.env.GCLOUD_PROJECT = 'demo-test-project';
// Firebase API key is required for REST API calls (used for emulator sign-up)
// For the emulator, any non-empty value works
process.env.FIREBASE_API_KEY = 'fake-api-key-for-testing';

import { MongoDBTestContainer } from '../helpers/mongodb-helper';
import { TestServer } from '../helpers/test-server';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerAuthRoutes } from '../../../admin-api/src/infrastructure/http/routes/auth.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { initializeFirebaseAdmin } from '../../../admin-api/src/infrastructure/firebase/firebase-admin';

describe('Authentication - Component Tests', () => {
  let mongoContainer: MongoDBTestContainer;
  let testServer: TestServer;
  let mongoUri: string;
  const databaseName = 'test_auth';

  // Setup: Start MongoDB container and test server before all tests
  beforeAll(async () => {
    // Start MongoDB testcontainer
    mongoContainer = new MongoDBTestContainer(databaseName);
    await mongoContainer.start();
    mongoUri = mongoContainer.getConnectionString();

    // Initialize Firebase Admin with emulator
    initializeFirebaseAdmin({
      projectId: 'demo-test-project',
      clientEmail: '', // Not needed for emulator
      privateKey: '', // Not needed for emulator
      emulatorHost: 'localhost:9099',
    });

    // Create and initialize test server
    testServer = new TestServer({
      mongodbUri: mongoUri,
      mongodbDatabase: databaseName,
      logLevel: 'error',
      enableLogging: true,
    });
    await testServer.initialize();

    // Register auth routes
    const fastifyInstance = testServer.getInstance();
    await registerAuthRoutes(fastifyInstance);

    // Start listening
    await testServer.listen();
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
    }
  });

  describe('T119: POST /api/auth/sign-in - Successful sign-in', () => {
    test('signs in existing user and returns user profile', async () => {
      // Arrange: Create a user first via sign-up
      const signUpData = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: `jane.smith.${Date.now()}@example.com`,
        password: 'SecurePass123!',
      };

      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(signUpResponse.statusCode).toBe(201);

      // Act: Sign in with the same credentials
      const signInData = {
        email: signUpData.email,
        password: signUpData.password,
      };

      const response = await testServer.post('/api/auth/sign-in', {
        body: signInData,
      });

      // Assert 1: HTTP 200 OK
      if (response.statusCode !== 200) {
        console.error('Sign-in failed with status:', response.statusCode);
        console.error('Response body:', response.body);
      }
      expect(response.statusCode).toBe(200);

      // Assert 2: Response contains user profile (wrapped in 'user' property)
      const responseData = JSON.parse(response.body);
      expect(responseData).toBeDefined();
      expect(responseData.user).toBeDefined();
      expect(responseData.expiresIn).toBeDefined();

      const profile = responseData.user;
      expect(profile.firebaseUid).toBeDefined();
      expect(profile.email).toBe(signUpData.email);
      expect(profile.firstName).toBe(signUpData.firstName);
      expect(profile.lastName).toBe(signUpData.lastName);
      expect(profile.role).toBe('user');

      // Assert 3: Session cookie is set in response
      expect(response.headers['set-cookie']).toBeDefined();
      const cookieHeader = response.headers['set-cookie'] as string | string[];
      const cookies = Array.isArray(cookieHeader)
        ? cookieHeader
        : [cookieHeader];
      const sessionCookie = cookies.find((cookie) =>
        cookie.startsWith('session='),
      );
      expect(sessionCookie).toBeDefined();
    });
  });

  describe('T120: POST /api/auth/sign-in - Invalid credentials', () => {
    test('returns 401 for non-existent user', async () => {
      // Arrange: Credentials for user that doesn't exist
      const signInData = {
        email: `nonexistent.${Date.now()}@example.com`,
        password: 'WrongPassword123!',
      };

      // Act: Attempt to sign in
      const response = await testServer.post('/api/auth/sign-in', {
        body: signInData,
      });

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);

      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.error.message).toBeDefined();
      expect(errorResponse.error.code).toBeDefined();
    });

    test('returns 401 for wrong password', async () => {
      // Arrange: Create a user first
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.wrong.password.${Date.now()}@example.com`,
        password: 'CorrectPass123!',
      };

      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(signUpResponse.statusCode).toBe(201);

      // Act: Sign in with wrong password
      const signInData = {
        email: signUpData.email,
        password: 'WrongPass123!', // Different password
      };

      const response = await testServer.post('/api/auth/sign-in', {
        body: signInData,
      });

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);

      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.error.message).toBeDefined();
      expect(errorResponse.error.code).toBeDefined();
    });
  });

  describe('T079N: GET /api/auth/session - Session validation', () => {
    test('returns user profile for valid session', async () => {
      // Arrange: Create and sign in a user
      const signUpData = {
        firstName: 'Session',
        lastName: 'Test',
        email: `session.test.${Date.now()}@example.com`,
        password: 'SessionPass123!',
      };

      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(signUpResponse.statusCode).toBe(201);

      const signInResponse = await testServer.post('/api/auth/sign-in', {
        body: { email: signUpData.email, password: signUpData.password },
      });
      expect(signInResponse.statusCode).toBe(200);

      // Extract session cookie
      const cookieHeader = signInResponse.headers['set-cookie'] as
        | string
        | string[];
      const cookies = Array.isArray(cookieHeader)
        ? cookieHeader
        : [cookieHeader];
      const sessionCookie = cookies.find((cookie) =>
        cookie.startsWith('session='),
      );
      expect(sessionCookie).toBeDefined();

      // Act: Call GET /api/auth/session with session cookie
      const response = await testServer.get('/api/auth/session', {
        headers: {
          Cookie: sessionCookie!,
        },
      });

      // Assert 1: HTTP 200 OK
      expect(response.statusCode).toBe(200);

      // Assert 2: Response contains user profile
      const profile = JSON.parse(response.body);
      expect(profile).toBeDefined();
      expect(profile.email).toBe(signUpData.email);
      expect(profile.firstName).toBe(signUpData.firstName);
      expect(profile.lastName).toBe(signUpData.lastName);
    });

    test('returns 401 for missing session cookie', async () => {
      // Act: Call GET /api/auth/session without cookie
      const response = await testServer.get('/api/auth/session', {});

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);
    });

    test('returns 401 for invalid session cookie', async () => {
      // Act: Call GET /api/auth/session with invalid cookie
      const response = await testServer.get('/api/auth/session', {
        headers: {
          Cookie: 'session=invalid-session-token',
        },
      });

      // Assert: HTTP 401 Unauthorized
      expect(response.statusCode).toBe(401);
    });
  });

  describe('T192: POST /api/auth/sign-out - Sign out', () => {
    test('signs out user and clears session cookie', async () => {
      // Arrange: Create and sign in a user
      const signUpData = {
        firstName: 'SignOut',
        lastName: 'Test',
        email: `signout.test.${Date.now()}@example.com`,
        password: 'SignOutPass123!',
      };

      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(signUpResponse.statusCode).toBe(201);

      const signInResponse = await testServer.post('/api/auth/sign-in', {
        body: { email: signUpData.email, password: signUpData.password },
      });
      expect(signInResponse.statusCode).toBe(200);

      // Extract session cookie
      const cookieHeader = signInResponse.headers['set-cookie'] as
        | string
        | string[];
      const cookies = Array.isArray(cookieHeader)
        ? cookieHeader
        : [cookieHeader];
      const sessionCookie = cookies.find((cookie) =>
        cookie.startsWith('session='),
      );
      expect(sessionCookie).toBeDefined();

      // Act: Sign out
      const response = await testServer.post('/api/auth/sign-out', {
        headers: {
          Cookie: sessionCookie!,
        },
      });

      // Assert 1: HTTP 200 OK
      expect(response.statusCode).toBe(200);

      // Assert 2: Session cookie is cleared (Max-Age=0)
      const signOutCookieHeader = response.headers['set-cookie'] as
        | string
        | string[];
      const signOutCookies = Array.isArray(signOutCookieHeader)
        ? signOutCookieHeader
        : [signOutCookieHeader];
      const clearedCookie = signOutCookies.find((cookie) =>
        cookie.startsWith('session='),
      );
      expect(clearedCookie).toBeDefined();
      expect(clearedCookie).toContain('Max-Age=0');
    });

    test('returns 200 even without session cookie', async () => {
      // Act: Sign out without session cookie
      const response = await testServer.post('/api/auth/sign-out', {});

      // Assert: HTTP 200 OK (graceful handling)
      expect(response.statusCode).toBe(200);
    });

    test('returns 200 even with invalid session cookie', async () => {
      // Act: Sign out with invalid cookie
      const response = await testServer.post('/api/auth/sign-out', {
        headers: {
          Cookie: 'session=invalid-session-token',
        },
      });

      // Assert: HTTP 200 OK (graceful handling)
      expect(response.statusCode).toBe(200);
    });
  });
});
