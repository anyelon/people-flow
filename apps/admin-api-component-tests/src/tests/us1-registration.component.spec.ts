/**
 * Component tests for User Story 1 - New User Registration
 *
 * Tests the admin-api sign-up endpoint against real MongoDB container and Firebase Emulator
 * Verifies all 5 acceptance scenarios from the feature specification:
 * 1. Valid registration creates Firebase account + MongoDB profile with all core fields
 * 2. Duplicate email returns 409 conflict error
 * 3. Invalid password validation returns 400 error
 * 4. Profile initialization in MongoDB has all required fields and timestamps
 * 5. Invalid name validation returns 400 error
 */

// CRITICAL: Set Firebase emulator env vars BEFORE any imports
// Firebase Admin SDK is a singleton and reads env vars on first import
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

describe('US1: New User Registration - Component Tests', () => {
  let mongoContainer: MongoDBTestContainer;
  let testServer: TestServer;
  let mongoUri: string;
  const databaseName = 'test_us1_registration';

  // Setup: Start MongoDB container and test server before all tests
  beforeAll(async () => {
    // Start MongoDB testcontainer
    mongoContainer = new MongoDBTestContainer(databaseName);
    await mongoContainer.start();
    mongoUri = mongoContainer.getConnectionString();

    // Initialize Firebase Admin with emulator
    console.log(
      '[TEST] FIREBASE_AUTH_EMULATOR_HOST:',
      process.env.FIREBASE_AUTH_EMULATOR_HOST,
    );
    initializeFirebaseAdmin({
      projectId: 'demo-test-project',
      clientEmail: '', // Not needed for emulator
      privateKey: '', // Not needed for emulator
      emulatorHost: 'localhost:9099',
    });
    console.log('[TEST] Firebase Admin initialized for emulator');

    // Create and initialize test server (without listening yet)
    testServer = new TestServer({
      mongodbUri: mongoUri,
      mongodbDatabase: databaseName,
      logLevel: 'error',
      enableLogging: true,
    });
    await testServer.initialize();

    // Register auth routes BEFORE starting to listen
    const fastifyInstance = testServer.getInstance();
    await registerAuthRoutes(fastifyInstance);

    // Start listening for requests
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

  describe('Acceptance Scenario 1: Valid Registration', () => {
    test('creates Firebase account, MongoDB profile with all core fields, and returns 201', async () => {
      // Arrange: Valid registration data
      const signUpData = {
        firstName: 'John',
        lastName: 'Doe',
        email: `john.doe.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act: POST to /api/auth/sign-up
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert 1: HTTP 201 Created
      if (response.statusCode !== 201) {
        console.error('Signup failed with status:', response.statusCode);
        console.error('Response body:', response.body);
      }
      expect(response.statusCode).toBe(201);

      // Assert 2: Response contains user profile
      const profile = JSON.parse(response.body);
      expect(profile).toBeDefined();
      expect(profile.id).toBeDefined();
      expect(typeof profile.id).toBe('string');

      // Assert 3: firebaseUid from Firebase
      expect(profile.firebaseUid).toBeDefined();
      expect(typeof profile.firebaseUid).toBe('string');
      expect(profile.firebaseUid.length).toBeGreaterThan(0);

      // Assert 4: email from request
      expect(profile.email).toBe(signUpData.email);

      // Assert 5: firstName from request
      expect(profile.firstName).toBe(signUpData.firstName);

      // Assert 6: lastName from request
      expect(profile.lastName).toBe(signUpData.lastName);

      // Assert 7: role defaults to 'user'
      expect(profile.role).toBe('user');

      // Assert 8: status is 'active'
      expect(profile.status).toBe('active');

      // Assert 9: timestamps are present and recent
      expect(profile.createdAt).toBeDefined();
      expect(profile.updatedAt).toBeDefined();

      const now = Date.now();
      const createdAtTime = new Date(profile.createdAt).getTime();
      const updatedAtTime = new Date(profile.updatedAt).getTime();
      expect(now - createdAtTime).toBeLessThan(5000); // within 5 seconds
      expect(now - updatedAtTime).toBeLessThan(5000);

      // Assert 10: MongoDB document exists with all fields
      const db = mongoContainer.getDatabase();
      const userDoc = await db.collection('users').findOne({
        email: signUpData.email,
      });

      expect(userDoc).toBeDefined();
      if (!userDoc) {
        throw new Error('User document not found in MongoDB');
      }

      // MongoDB uses firebaseUID (capital UID), DTO uses firebaseUid (lowercase uid)
      expect(userDoc.firebaseUID).toBe(profile.firebaseUid);
      expect(userDoc.email).toBe(signUpData.email);
      expect(userDoc.firstName).toBe(signUpData.firstName);
      expect(userDoc.lastName).toBe(signUpData.lastName);
      expect(userDoc.role).toBe('user');
      expect(userDoc.status).toBe('active');

      // Assert 11: Timestamps in MongoDB match response
      expect(new Date(userDoc.createdAt).toISOString()).toBe(profile.createdAt);
      expect(new Date(userDoc.updatedAt).toISOString()).toBe(profile.updatedAt);

      // Assert 12: Metadata field exists (for extensibility)
      expect(userDoc.metadata).toBeDefined();
      expect(typeof userDoc.metadata).toBe('object');
    });

    test('normalizes email to lowercase during registration', async () => {
      // Arrange: Email with uppercase letters
      const signUpData = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: `Jane.Smith.${Date.now()}@EXAMPLE.COM`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert: Email is normalized to lowercase
      expect(response.statusCode).toBe(201);
      const profile = JSON.parse(response.body);
      expect(profile.email).toBe(signUpData.email.toLowerCase());

      // Verify in MongoDB
      const db = mongoContainer.getDatabase();
      const userDoc = await db.collection('users').findOne({
        email: signUpData.email.toLowerCase(),
      });
      expect(userDoc).toBeDefined();
      if (!userDoc) {
        throw new Error('User document not found in MongoDB');
      }
      expect(userDoc.email).toBe(signUpData.email.toLowerCase());
    });
  });

  describe('Acceptance Scenario 2: Duplicate Email Prevention', () => {
    test('returns 409 Conflict when email already exists', async () => {
      // Arrange: Create first user
      const signUpData = {
        firstName: 'First',
        lastName: 'User',
        email: `duplicate.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      const firstResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(firstResponse.statusCode).toBe(201);

      // Act: Try to register with same email
      const duplicateData = {
        firstName: 'Second',
        lastName: 'User',
        email: signUpData.email, // Same email
        password: 'DifferentPass456!',
      };

      const response = await testServer.post('/api/auth/sign-up', {
        body: duplicateData,
      });

      // Assert 1: HTTP 409 Conflict
      expect(response.statusCode).toBe(409);

      // Assert 2: Error response structure
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.error.code).toBe('EMAIL_ALREADY_EXISTS');
      expect(errorResponse.error.message).toMatch(/email.*already/i);
      expect(errorResponse.error.statusCode).toBe(409);

      // Assert 3: Response includes timestamp and path
      expect(errorResponse.timestamp).toBeDefined();
      expect(errorResponse.path).toBe('/api/auth/sign-up');

      // Assert 4: Only one user document exists in MongoDB
      const db = mongoContainer.getDatabase();
      const userCount = await db.collection('users').countDocuments({
        email: signUpData.email,
      });
      expect(userCount).toBe(1);

      // Assert 5: Existing user data unchanged
      const userDoc = await db.collection('users').findOne({
        email: signUpData.email,
      });
      if (!userDoc) {
        throw new Error('User document not found in MongoDB');
      }
      expect(userDoc.firstName).toBe(signUpData.firstName); // Original first name
      expect(userDoc.lastName).toBe(signUpData.lastName); // Original last name
    });

    test('returns 409 for duplicate email regardless of case', async () => {
      // Arrange: Create user with lowercase email
      const signUpData = {
        firstName: 'Original',
        lastName: 'User',
        email: `original.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      const firstResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(firstResponse.statusCode).toBe(201);

      // Act: Try with uppercase email
      const duplicateData = {
        firstName: 'Duplicate',
        lastName: 'User',
        email: signUpData.email.toUpperCase(),
        password: 'DifferentPass456!',
      };

      const response = await testServer.post('/api/auth/sign-up', {
        body: duplicateData,
      });

      // Assert: Still returns 409 because emails are normalized
      expect(response.statusCode).toBe(409);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });
  });

  describe('Acceptance Scenario 3: Password Requirements Validation', () => {
    test('returns 400 for password shorter than 8 characters', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'Short1!', // Only 7 characters
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      // Fastify validation error format: "body/password must NOT have fewer than 8 characters"
      expect(errorResponse.error.message).toMatch(
        /password.*fewer.*8.*character/i,
      );
    });

    test('returns 400 for password without uppercase letter', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'lowercase123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches password complexity requirements
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/password.*uppercase/i);
    });

    test('returns 400 for password without lowercase letter', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'UPPERCASE123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches password complexity requirements
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/password.*lowercase/i);
    });

    test('returns 400 for password without number', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'NoNumbers!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches password complexity requirements
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/password.*number/i);
    });

    test('returns 400 for password without special character', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'NoSpecial123',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches password complexity requirements
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(
        /password.*special.*character/i,
      );
    });

    test('accepts password meeting all requirements', async () => {
      // Arrange: Valid password with all requirements
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!', // 8+ chars, upper, lower, number, special
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert: Success
      expect(response.statusCode).toBe(201);
      const profile = JSON.parse(response.body);
      expect(profile.email).toBe(signUpData.email);
    });
  });

  describe('Acceptance Scenario 4: Profile Field Initialization', () => {
    test('initializes all core profile fields correctly in MongoDB', async () => {
      // Arrange
      const signUpData = {
        firstName: 'ProfileTest',
        lastName: 'UserTest',
        email: `profile.test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert HTTP 201
      expect(response.statusCode).toBe(201);

      // Get MongoDB document directly
      const db = mongoContainer.getDatabase();
      const userDoc = await db.collection('users').findOne({
        email: signUpData.email,
      });

      // Assert: Document exists
      expect(userDoc).toBeDefined();
      if (!userDoc) {
        throw new Error('User document not found in MongoDB');
      }

      // Assert: Core fields from spec (FR-006, FR-025)
      // MongoDB uses firebaseUID (capital UID)
      expect(userDoc.firebaseUID).toBeDefined();
      expect(typeof userDoc.firebaseUID).toBe('string');

      expect(userDoc.email).toBe(signUpData.email);
      expect(userDoc.firstName).toBe(signUpData.firstName);
      expect(userDoc.lastName).toBe(signUpData.lastName);

      // displayName not explicitly set during registration in current implementation
      // but can be derived or set later

      expect(userDoc.role).toBe('user'); // Default role
      expect(userDoc.status).toBe('active'); // Default status

      // Assert: Timestamps
      expect(userDoc.createdAt).toBeInstanceOf(Date);
      expect(userDoc.updatedAt).toBeInstanceOf(Date);

      const now = Date.now();
      expect(now - userDoc.createdAt.getTime()).toBeLessThan(5000);
      expect(now - userDoc.updatedAt.getTime()).toBeLessThan(5000);

      // Assert: Metadata object for extensibility
      expect(userDoc.metadata).toBeDefined();
      expect(typeof userDoc.metadata).toBe('object');

      // Assert: MongoDB indexes exist (performance requirement FR-024, FR-025)
      const indexes = await db.collection('users').indexes();
      const indexNames = indexes.map((idx) => idx.name);

      // Should have index on firebaseUID (unique)
      expect(indexNames).toContain('firebaseUID_1');

      // Should have index on email
      expect(indexNames).toContain('email_1');
    });

    test('sets createdAt and updatedAt to same value during registration', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Timestamp',
        lastName: 'Test',
        email: `timestamp.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      expect(response.statusCode).toBe(201);

      // Assert: createdAt and updatedAt are same at creation time
      const db = mongoContainer.getDatabase();
      const userDoc = await db.collection('users').findOne({
        email: signUpData.email,
      });

      if (!userDoc) {
        throw new Error('User document not found in MongoDB');
      }
      expect(userDoc.createdAt.getTime()).toBe(userDoc.updatedAt.getTime());
    });
  });

  describe('Acceptance Scenario 5: Name Validation', () => {
    test('returns 400 for empty firstName', async () => {
      // Arrange
      const signUpData = {
        firstName: '',
        lastName: 'ValidLast',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      // Fastify validation error format: "body/firstName must NOT have fewer than 1 characters"
      expect(errorResponse.error.message).toMatch(
        /firstName.*fewer.*1.*character/i,
      );
    });

    test('returns 400 for firstName with numbers', async () => {
      // Arrange
      const signUpData = {
        firstName: 'John123',
        lastName: 'Doe',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches regex pattern violations
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/name.*alphabetic/i);
    });

    test('returns 400 for firstName with invalid special characters', async () => {
      // Arrange
      const signUpData = {
        firstName: 'John@Test',
        lastName: 'Doe',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches regex pattern violations
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/name.*alphabetic/i);
    });

    test('returns 400 for firstName longer than 50 characters', async () => {
      // Arrange
      const signUpData = {
        firstName: 'A'.repeat(51),
        lastName: 'Doe',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      // Fastify validation error format: "body/firstName must NOT have more than 50 characters"
      expect(errorResponse.error.message).toMatch(
        /firstName.*more.*50.*character/i,
      );
    });

    test('accepts firstName with allowed special characters (space, hyphen, apostrophe)', async () => {
      // Arrange
      const signUpData = {
        firstName: "Mary-Jane O'Connor",
        lastName: 'Smith',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert: Success
      expect(response.statusCode).toBe(201);
      const profile = JSON.parse(response.body);
      expect(profile.firstName).toBe(signUpData.firstName);
    });

    test('returns 400 for empty lastName', async () => {
      // Arrange
      const signUpData = {
        firstName: 'John',
        lastName: '',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      // Fastify validation error format: "body/lastName must NOT have fewer than 1 characters"
      expect(errorResponse.error.message).toMatch(
        /lastName.*fewer.*1.*character/i,
      );
    });

    test('returns 400 for lastName with numbers', async () => {
      // Arrange
      const signUpData = {
        firstName: 'John',
        lastName: 'Doe123',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      // Zod validation catches regex pattern violations
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.message).toMatch(/name.*alphabetic/i);
    });

    test('returns 400 for lastName longer than 50 characters', async () => {
      // Arrange
      const signUpData = {
        firstName: 'John',
        lastName: 'B'.repeat(51),
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      // Fastify validation error format: "body/lastName must NOT have more than 50 characters"
      expect(errorResponse.error.message).toMatch(
        /lastName.*more.*50.*character/i,
      );
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('returns 400 for invalid email format', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Test',
        lastName: 'User',
        email: 'invalid-email-format',
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
      expect(errorResponse.error.message).toMatch(/email/i);
    });

    test('returns 400 for missing required fields', async () => {
      // Arrange: Missing firstName
      const signUpData = {
        lastName: 'User',
        email: `test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act
      const response = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });

      // Assert
      expect(response.statusCode).toBe(400);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error.code).toBe('FST_ERR_VALIDATION');
    });

    test('handles concurrent registration attempts for same email gracefully', async () => {
      // Arrange
      const signUpData = {
        firstName: 'Concurrent',
        lastName: 'Test',
        email: `concurrent.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      // Act: Make two concurrent requests
      const [response1, response2] = await Promise.all([
        testServer.post('/api/auth/sign-up', { body: signUpData }),
        testServer.post('/api/auth/sign-up', { body: signUpData }),
      ]);

      // Assert: One succeeds with 201, one fails with 409
      const responses = [response1, response2];
      const successCount = responses.filter((r) => r.statusCode === 201).length;
      const conflictCount = responses.filter(
        (r) => r.statusCode === 409,
      ).length;

      expect(successCount).toBe(1);
      expect(conflictCount).toBe(1);

      // Assert: Only one user exists in database
      const db = mongoContainer.getDatabase();
      const userCount = await db.collection('users').countDocuments({
        email: signUpData.email,
      });
      expect(userCount).toBe(1);
    });
  });

  describe('Session Validation (T079N)', () => {
    test('GET /api/auth/session returns 401 when session cookie is missing', async () => {
      // Act: Request without session cookie
      const response = await testServer.get('/api/auth/session');

      // Assert
      expect(response.statusCode).toBe(401);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.error.code).toBe('NOT_AUTHENTICATED');
    });

    test('GET /api/auth/session returns user profile when valid session cookie present', async () => {
      // Arrange: Create user first
      const signUpData = {
        firstName: 'SessionTest',
        lastName: 'User',
        email: `session.test.${Date.now()}@example.com`,
        password: 'ValidPass123!',
      };

      const signUpResponse = await testServer.post('/api/auth/sign-up', {
        body: signUpData,
      });
      expect(signUpResponse.statusCode).toBe(201);

      // Sign in to get session cookie (sign-up doesn't auto-login)
      const signInResponse = await testServer.post('/api/auth/sign-in', {
        body: {
          email: signUpData.email,
          password: signUpData.password,
        },
      });
      expect(signInResponse.statusCode).toBe(200);

      // Extract session cookie from sign-in response
      const cookies = signInResponse.headers['set-cookie'];
      if (!cookies) {
        throw new Error('No session cookie returned from sign-in');
      }
      const sessionCookie = Array.isArray(cookies) ? cookies[0] : cookies;

      // Act: Request with session cookie
      const response = await testServer.get('/api/auth/session', {
        headers: {
          cookie: sessionCookie,
        },
      });

      // Assert: Returns 200 with user profile
      expect(response.statusCode).toBe(200);
      const profile = JSON.parse(response.body);
      expect(profile.email).toBe(signUpData.email);
      expect(profile.firstName).toBe(signUpData.firstName);
      expect(profile.lastName).toBe(signUpData.lastName);
      expect(profile.firebaseUid).toBeDefined();
      expect(profile.role).toBe('user');
      expect(profile.status).toBe('active');
    });

    test('GET /api/auth/session returns 401 when session cookie is invalid', async () => {
      // Act: Request with fake session cookie
      const response = await testServer.get('/api/auth/session', {
        headers: {
          cookie: 'session=invalid-token-value',
        },
      });

      // Assert
      expect(response.statusCode).toBe(401);
      const errorResponse = JSON.parse(response.body);
      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.error.code).toBe('SESSION_INVALID');
    });
  });
});
