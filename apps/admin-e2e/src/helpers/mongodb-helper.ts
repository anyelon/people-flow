/**
 * MongoDB Test Helper
 *
 * Database management utilities for E2E tests.
 * Handles user profiles, RBAC roles, and test data cleanup.
 */
import { MongoClient, Db } from 'mongodb';
import { getConfig } from '@my-workspace/config';

let mongoClient: MongoClient | null = null;

/**
 * Get MongoDB URI from centralized configuration
 */
export function getMongoUri(): string {
  const config = getConfig();
  return `${config.mongodb.uri}/${config.mongodb.database}`;
}

/**
 * Get connected MongoDB client (singleton pattern)
 */
export async function getMongoClient(): Promise<MongoClient> {
  if (!mongoClient) {
    mongoClient = new MongoClient(getMongoUri());
    await mongoClient.connect();
  }
  return mongoClient;
}

/**
 * Get database instance
 */
export async function getDatabase(): Promise<Db> {
  const client = await getMongoClient();
  const config = getConfig();
  return client.db(config.mongodb.database);
}

/**
 * Close MongoDB connection
 */
export async function closeMongoConnection(): Promise<void> {
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
  }
}

/**
 * User profile data structure for MongoDB
 */
export interface UserProfile {
  firebaseUID: string;
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
}

/**
 * Create user profile in MongoDB
 */
export async function createUserProfile(profile: UserProfile): Promise<void> {
  const db = await getDatabase();
  const usersCollection = db.collection('users');

  const existing = await usersCollection.findOne({
    firebaseUID: profile.firebaseUID,
  });
  if (existing) {
    console.log(`⚠ Profile exists: ${profile.email}`);
    return;
  }

  await usersCollection.insertOne({
    firebaseUID: profile.firebaseUID,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
    displayName: `${profile.firstName} ${profile.lastName}`,
    avatarURL: '',
    role: profile.role || 'user',
    status: 'active',
    metadata: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  console.log(
    `✓ Created profile: ${profile.email} (${profile.role || 'user'})`,
  );
}

/**
 * Set user role by email
 */
export async function setUserRole(email: string, role: string): Promise<void> {
  const db = await getDatabase();
  const result = await db
    .collection('users')
    .updateOne(
      { email: email.toLowerCase() },
      { $set: { role, updatedAt: new Date() } },
    );
  if (result.matchedCount === 0) {
    throw new Error(`User not found: ${email}`);
  }
  console.log(`✓ Set role '${role}' for: ${email}`);
}

/**
 * Get user by email
 */
export async function getUserByEmail(
  email: string,
): Promise<{ firebaseUID: string; role: string } | null> {
  const db = await getDatabase();
  const user = await db
    .collection('users')
    .findOne({ email: email.toLowerCase() });
  if (!user) {
    return null;
  }
  return {
    firebaseUID: user.firebaseUID,
    role: user.role,
  };
}

/**
 * Delete all user profiles
 */
export async function deleteAllUsers(): Promise<number> {
  const db = await getDatabase();
  const result = await db.collection('users').deleteMany({});
  return result.deletedCount;
}

/**
 * Delete all RBAC roles
 */
export async function deleteAllRoles(): Promise<number> {
  const db = await getDatabase();
  const result = await db.collection('rbac_roles').deleteMany({});
  return result.deletedCount;
}

/**
 * Seed default RBAC roles
 */
export async function seedRBACRoles(): Promise<void> {
  const db = await getDatabase();
  const rolesCollection = db.collection('rbac_roles');

  const existingCount = await rolesCollection.countDocuments();
  if (existingCount > 0) {
    console.log(`⚠ RBAC roles exist (${existingCount})`);
    return;
  }

  await rolesCollection.insertMany(DEFAULT_RBAC_ROLES);
  console.log(`✓ Seeded ${DEFAULT_RBAC_ROLES.length} RBAC roles`);
}

/**
 * Verify MongoDB is accessible
 */
export async function verifyMongoReady(): Promise<void> {
  const client = new MongoClient(getMongoUri());
  try {
    await client.connect();
  } finally {
    await client.close();
  }
}

/**
 * Default RBAC roles with permissions
 */
const DEFAULT_RBAC_ROLES = [
  {
    roleName: 'admin',
    displayName: 'Administrator',
    description: 'Full system access',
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
    description: 'View-only access',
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
