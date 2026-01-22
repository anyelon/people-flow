/**
 * Component tests for RBAC API routes (US7)
 *
 * Tests RBAC role management endpoints with real MongoDB and Firebase Emulator.
 *
 * These tests verify:
 * - T176: GET /api/rbac/roles returns all roles with permissions
 * - T177: GET /api/rbac/roles/{roleName} returns specific role
 * - T178: PATCH /api/rbac/roles/{roleName} updates role successfully
 * - T179: Admin protection - PATCH fails when removing last admin's permissions
 */

// CRITICAL: Set Firebase emulator env vars BEFORE any imports
// Firebase Admin SDK is a singleton and reads env vars on first import
process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
process.env.FIREBASE_PROJECT_ID = 'demo-test-project';
process.env.GCLOUD_PROJECT = 'demo-test-project';
// Firebase API key is required for REST API calls (used for emulator sign-up)
process.env.FIREBASE_API_KEY = 'fake-api-key-for-testing';

import { TestServer } from '../helpers/test-server';
import { MongoDBHelper, createMongoDBHelper } from '../helpers/mongodb-helper';
import { adminRole, userRole, guestRole } from '../fixtures/roles.fixture';

// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerAuthRoutes } from '../../../admin-api/src/infrastructure/http/routes/auth.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { registerRBACRoutes } from '../../../admin-api/src/infrastructure/http/routes/rbac.routes';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { initializeFirebaseAdmin } from '../../../admin-api/src/infrastructure/firebase/firebase-admin';

describe('RBAC API Routes (US7)', () => {
  let testServer: TestServer;
  let mongoHelper: MongoDBHelper;

  beforeAll(async () => {
    // Initialize MongoDB helper with test database
    mongoHelper = await createMongoDBHelper({
      uri: 'mongodb://localhost:27017',
      database: 'test_us7_rbac',
    });

    // Initialize Firebase Admin SDK for the test server
    initializeFirebaseAdmin({
      projectId: 'demo-test-project',
      clientEmail: '',
      privateKey: '',
      emulatorHost: 'localhost:9099',
    });

    // Create test server
    testServer = new TestServer({
      mongodbUri: 'mongodb://localhost:27017',
      mongodbDatabase: 'test_us7_rbac',
      enableLogging: false,
    });

    await testServer.initialize();

    // Register routes
    const fastify = testServer.getInstance();
    await registerAuthRoutes(fastify);
    await registerRBACRoutes(fastify);

    // Start listening
    await testServer.listen();

    // Seed RBAC roles
    await seedRoles();
  }, 60000);

  afterAll(async () => {
    await testServer?.stop();
    await mongoHelper?.disconnect();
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

    // Insert guest role with minimal permissions
    await rolesCollection.insertOne({
      roleName: guestRole.roleName,
      displayName: guestRole.displayName,
      description: guestRole.description,
      permissions: guestRole.permissions,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Helper function to sign up a user and then sign in to get session cookie
   */
  async function signUpAndSignIn(
    userData: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    },
    role?: string,
  ): Promise<{ sessionToken: string; firebaseUid: string }> {
    // Step 1: Sign up
    const signUpResponse = await testServer.post('/api/auth/sign-up', {
      body: userData,
    });
    expect(signUpResponse.statusCode).toBe(201);
    const profile = JSON.parse(signUpResponse.body);

    // Step 2: Update role if specified (before sign-in so profile is correct)
    if (role && role !== 'user') {
      const db = mongoHelper.getDb();
      await db
        .collection('users')
        .updateOne({ firebaseUID: profile.firebaseUid }, { $set: { role } });
    }

    // Step 3: Sign in to get session cookie
    const signInResponse = await testServer.post('/api/auth/sign-in', {
      body: {
        email: userData.email,
        password: userData.password,
      },
    });

    if (signInResponse.statusCode !== 200) {
      console.error('[TEST] Sign-in failed:', signInResponse.body);
    }
    expect(signInResponse.statusCode).toBe(200);

    // Extract session cookie from Set-Cookie header
    const setCookieHeader = signInResponse.headers['set-cookie'];
    let sessionToken = '';

    if (typeof setCookieHeader === 'string') {
      const match = setCookieHeader.match(/session=([^;]+)/);
      sessionToken = match ? match[1] : '';
    } else if (Array.isArray(setCookieHeader)) {
      for (const cookie of setCookieHeader) {
        const match = cookie.match(/session=([^;]+)/);
        if (match) {
          sessionToken = match[1];
          break;
        }
      }
    }

    expect(sessionToken).toBeTruthy();

    return { sessionToken, firebaseUid: profile.firebaseUid };
  }

  describe('T176: GET /api/rbac/roles - List all roles', () => {
    test('returns all roles with permissions for admin user', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-list-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: List all roles
      const response = await testServer.get('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const roles = JSON.parse(response.body);

      // Should return 3 roles: admin, user, guest
      expect(Array.isArray(roles)).toBe(true);
      expect(roles.length).toBe(3);

      // Verify admin role structure
      const adminRoleResponse = roles.find(
        (r: { roleName: string }) => r.roleName === 'admin',
      );
      expect(adminRoleResponse).toBeDefined();
      expect(adminRoleResponse.displayName).toBe('Administrator');
      expect(adminRoleResponse.permissions).toBeDefined();
      expect(Array.isArray(adminRoleResponse.permissions)).toBe(true);
      expect(adminRoleResponse.createdAt).toBeDefined();
      expect(adminRoleResponse.updatedAt).toBeDefined();

      // Verify admin has RBAC permissions
      const rbacPermission = adminRoleResponse.permissions.find(
        (p: { entity: string }) => p.entity === 'rbac',
      );
      expect(rbacPermission).toBeDefined();
      expect(rbacPermission.operations).toContain('read');
      expect(rbacPermission.operations).toContain('write');
    });

    test('returns 403 for non-admin user', async () => {
      // Arrange: Sign up regular user
      const user = await signUpAndSignIn(
        {
          firstName: 'Regular',
          lastName: 'User',
          email: `user-list-${Date.now()}@test.com`,
          password: 'UserPass123!',
        },
        'user',
      );

      // Act: Attempt to list roles
      const response = await testServer.get('/api/rbac/roles', {
        headers: {
          Cookie: `session=${user.sessionToken}`,
        },
      });

      // Assert: Should be forbidden
      expect(response.statusCode).toBe(403);
      const errorBody = JSON.parse(response.body);
      expect(errorBody.error.code).toBe('FORBIDDEN');
    });

    test('returns 401 for unauthenticated request', async () => {
      // Act: Attempt to list roles without auth
      const response = await testServer.get('/api/rbac/roles');

      // Assert: Should be unauthorized
      expect(response.statusCode).toBe(401);
    });
  });

  describe('T177: GET /api/rbac/roles/{roleName} - Get specific role', () => {
    test('returns specific role by name for admin user', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-get-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Get admin role
      const response = await testServer.get('/api/rbac/roles/admin', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);

      expect(role.roleName).toBe('admin');
      expect(role.displayName).toBe('Administrator');
      expect(role.description).toBeDefined();
      expect(Array.isArray(role.permissions)).toBe(true);
      expect(role.permissions.length).toBeGreaterThan(0);
      expect(role.createdAt).toBeDefined();
      expect(role.updatedAt).toBeDefined();
    });

    test('handles case-insensitive role names', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-case-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Get role with uppercase name
      const response = await testServer.get('/api/rbac/roles/ADMIN', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });

      // Assert: Should still find the role
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.roleName).toBe('admin');
    });

    test('returns 404 for non-existent role', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-notfound-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Get non-existent role
      const response = await testServer.get('/api/rbac/roles/nonexistent', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });

      // Assert: Should return 404
      expect(response.statusCode).toBe(404);
      const errorBody = JSON.parse(response.body);
      expect(errorBody.error.message).toMatch(/not found/i);
    });

    test('returns 403 for non-admin user', async () => {
      // Arrange: Sign up regular user
      const user = await signUpAndSignIn(
        {
          firstName: 'Regular',
          lastName: 'User',
          email: `user-get-${Date.now()}@test.com`,
          password: 'UserPass123!',
        },
        'user',
      );

      // Act: Attempt to get role
      const response = await testServer.get('/api/rbac/roles/admin', {
        headers: {
          Cookie: `session=${user.sessionToken}`,
        },
      });

      // Assert: Should be forbidden
      expect(response.statusCode).toBe(403);
    });
  });

  describe('T178: PATCH /api/rbac/roles/{roleName} - Update role', () => {
    test('updates role displayName successfully', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-update-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Update user role displayName
      const response = await testServer.patch('/api/rbac/roles/user', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          displayName: 'Updated User Role',
        },
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.roleName).toBe('user');
      expect(role.displayName).toBe('Updated User Role');

      // Verify persistence
      const getResponse = await testServer.get('/api/rbac/roles/user', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });
      const fetchedRole = JSON.parse(getResponse.body);
      expect(fetchedRole.displayName).toBe('Updated User Role');
    });

    test('updates role description successfully', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-desc-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Update guest role description
      const response = await testServer.patch('/api/rbac/roles/guest', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          description: 'Updated guest description',
        },
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.description).toBe('Updated guest description');
    });

    test('updates role permissions successfully', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-perms-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Update guest role permissions
      const response = await testServer.patch('/api/rbac/roles/guest', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          permissions: [
            {
              entity: 'profiles',
              operations: ['read'],
            },
          ],
        },
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.permissions.length).toBe(1);
      expect(role.permissions[0].entity).toBe('profiles');
      expect(role.permissions[0].operations).toEqual(['read']);
    });

    test('returns 404 for non-existent role', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-update-404-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Update non-existent role
      const response = await testServer.patch('/api/rbac/roles/nonexistent', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          displayName: 'Should Fail',
        },
      });

      // Assert: Should return 404
      expect(response.statusCode).toBe(404);
    });

    test('returns 403 for non-admin user', async () => {
      // Arrange: Sign up regular user
      const user = await signUpAndSignIn(
        {
          firstName: 'Regular',
          lastName: 'User',
          email: `user-update-${Date.now()}@test.com`,
          password: 'UserPass123!',
        },
        'user',
      );

      // Act: Attempt to update role
      const response = await testServer.patch('/api/rbac/roles/user', {
        headers: {
          Cookie: `session=${user.sessionToken}`,
        },
        body: {
          displayName: 'Should Fail',
        },
      });

      // Assert: Should be forbidden
      expect(response.statusCode).toBe(403);
    });
  });

  describe('T179: Admin Protection - Prevent removing last admin permissions', () => {
    beforeEach(async () => {
      // Clean up users collection before each test in this suite
      const db = mongoHelper.getDb();
      await db.collection('users').deleteMany({});

      // Re-seed roles to ensure clean state
      await seedRoles();
    });

    test('prevents removing RBAC permissions from admin role when only 1 admin exists', async () => {
      // Arrange: Sign up ONE admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Single',
          lastName: 'Admin',
          email: `single-admin-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Attempt to remove RBAC permissions from admin role
      const response = await testServer.patch('/api/rbac/roles/admin', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          permissions: [
            {
              entity: 'users',
              operations: ['read', 'write', 'list', 'delete'],
            },
            {
              entity: 'profiles',
              operations: ['read', 'write', 'list', 'delete'],
            },
            // Intentionally omit 'rbac' entity permissions
          ],
        },
      });

      // Assert: Should be forbidden (403) with specific error message
      expect(response.statusCode).toBe(403);
      const errorBody = JSON.parse(response.body);
      expect(errorBody.error.code).toBe('FORBIDDEN');
      expect(errorBody.error.message).toMatch(/cannot remove.*admin.*rbac/i);
    });

    test('allows removing RBAC permissions when multiple admins exist', async () => {
      // Arrange: Sign up TWO admin users
      const admin1 = await signUpAndSignIn(
        {
          firstName: 'First',
          lastName: 'Admin',
          email: `admin1-multi-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      await signUpAndSignIn(
        {
          firstName: 'Second',
          lastName: 'Admin',
          email: `admin2-multi-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Remove RBAC permissions from admin role (now safe because 2 admins exist)
      const response = await testServer.patch('/api/rbac/roles/admin', {
        headers: {
          Cookie: `session=${admin1.sessionToken}`,
        },
        body: {
          permissions: [
            {
              entity: 'users',
              operations: ['read', 'write', 'list', 'delete'],
            },
            {
              entity: 'profiles',
              operations: ['read', 'write', 'list', 'delete'],
            },
            // Intentionally omit 'rbac' entity permissions - should be allowed
          ],
        },
      });

      // Assert: Should succeed (200) because multiple admins exist
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.roleName).toBe('admin');

      // Verify RBAC permissions were removed
      const rbacPermission = role.permissions.find(
        (p: { entity: string }) => p.entity === 'rbac',
      );
      expect(rbacPermission).toBeUndefined();
    });

    test('allows updating admin role displayName (non-permission changes)', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-displayname-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Update admin displayName (not permissions, so should always work)
      const response = await testServer.patch('/api/rbac/roles/admin', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          displayName: 'Super Administrator',
        },
      });

      // Assert: Should succeed because we're not touching permissions
      expect(response.statusCode).toBe(200);
      const role = JSON.parse(response.body);
      expect(role.displayName).toBe('Super Administrator');

      // Verify RBAC permissions still exist unchanged
      const rbacPermission = role.permissions.find(
        (p: { entity: string }) => p.entity === 'rbac',
      );
      expect(rbacPermission).toBeDefined();
      expect(rbacPermission.operations).toContain('write');
      expect(rbacPermission.operations).toContain('delete');
    });
  });

  describe('T196: POST /api/rbac/roles - Create new role', () => {
    test('creates a new role with valid data', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-create-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Create new role
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          roleName: 'moderator',
          displayName: 'Moderator',
          description: 'Can moderate content',
          permissions: [
            {
              entity: 'posts',
              operations: ['read', 'write', 'delete'],
            },
            {
              entity: 'comments',
              operations: ['read', 'delete'],
            },
          ],
        },
      });

      // Assert
      expect(response.statusCode).toBe(201);
      const role = JSON.parse(response.body);
      expect(role.roleName).toBe('moderator');
      expect(role.displayName).toBe('Moderator');
      expect(role.description).toBe('Can moderate content');
      expect(role.permissions.length).toBe(2);
      expect(role.createdAt).toBeDefined();
      expect(role.updatedAt).toBeDefined();

      // Verify persistence
      const getResponse = await testServer.get('/api/rbac/roles/moderator', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
      });
      expect(getResponse.statusCode).toBe(200);
      const fetchedRole = JSON.parse(getResponse.body);
      expect(fetchedRole.roleName).toBe('moderator');
    });

    test('normalizes role name to lowercase', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-lowercase-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Create role with uppercase name
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          roleName: 'EDITOR',
          displayName: 'Content Editor',
          description: 'Can edit content',
          permissions: [
            {
              entity: 'articles',
              operations: ['read', 'write'],
            },
          ],
        },
      });

      // Assert: Role name should be lowercase
      expect(response.statusCode).toBe(201);
      const role = JSON.parse(response.body);
      expect(role.roleName).toBe('editor');
    });

    test('returns 409 when role name already exists', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-duplicate-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Attempt to create role with existing name
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          roleName: 'admin',
          displayName: 'Another Admin',
          description: 'Duplicate',
          permissions: [
            {
              entity: 'users',
              operations: ['read'],
            },
          ],
        },
      });

      // Assert: Should return 409 Conflict
      expect(response.statusCode).toBe(409);
      const errorBody = JSON.parse(response.body);
      expect(errorBody.error.code).toBe('CONFLICT');
      expect(errorBody.error.message).toMatch(/already exists/i);
    });

    test('returns 400 when permissions array is empty', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-noperms-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Create role with no permissions
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          roleName: 'viewer',
          displayName: 'Viewer',
          description: 'View only',
          permissions: [],
        },
      });

      // Assert: Should return 400 Bad Request
      expect(response.statusCode).toBe(400);
      const errorBody = JSON.parse(response.body);
      expect(errorBody.error.code).toBe('VALIDATION_ERROR');
      expect(errorBody.error.message).toMatch(/at least one permission/i);
    });

    test('returns 400 for invalid role name format', async () => {
      // Arrange: Sign up admin user
      const admin = await signUpAndSignIn(
        {
          firstName: 'Admin',
          lastName: 'User',
          email: `admin-invalid-${Date.now()}@test.com`,
          password: 'AdminPass123!',
        },
        'admin',
      );

      // Act: Create role with invalid characters
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${admin.sessionToken}`,
        },
        body: {
          roleName: 'content-editor!',
          displayName: 'Content Editor',
          description: 'Invalid name',
          permissions: [
            {
              entity: 'posts',
              operations: ['read'],
            },
          ],
        },
      });

      // Assert: Should return 400 Bad Request
      expect(response.statusCode).toBe(400);
    });

    test('returns 403 for non-admin user', async () => {
      // Arrange: Sign up regular user
      const user = await signUpAndSignIn(
        {
          firstName: 'Regular',
          lastName: 'User',
          email: `user-create-${Date.now()}@test.com`,
          password: 'UserPass123!',
        },
        'user',
      );

      // Act: Attempt to create role
      const response = await testServer.post('/api/rbac/roles', {
        headers: {
          Cookie: `session=${user.sessionToken}`,
        },
        body: {
          roleName: 'newrole',
          displayName: 'New Role',
          description: 'Should fail',
          permissions: [
            {
              entity: 'posts',
              operations: ['read'],
            },
          ],
        },
      });

      // Assert: Should be forbidden
      expect(response.statusCode).toBe(403);
    });

    test('returns 401 for unauthenticated request', async () => {
      // Act: Attempt to create role without auth
      const response = await testServer.post('/api/rbac/roles', {
        body: {
          roleName: 'newrole',
          displayName: 'New Role',
          description: 'Should fail',
          permissions: [
            {
              entity: 'posts',
              operations: ['read'],
            },
          ],
        },
      });

      // Assert: Should be unauthorized
      expect(response.statusCode).toBe(401);
    });
  });
});
