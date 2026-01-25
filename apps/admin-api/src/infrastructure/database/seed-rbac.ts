/**
 * RBAC role seeding script
 * Seeds the database with initial admin, user, and guest roles
 *
 * Usage:
 *   ts-node src/infrastructure/database/seed-rbac.ts
 *
 * Or via npm script:
 *   npm run seed:rbac
 */

import { MongoClient } from 'mongodb';
import { Permission } from '../../domain/entities/rbac-role.entity';

/**
 * RBAC role document structure for MongoDB
 */
interface RBACRoleDocument {
  roleName: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Default RBAC roles to seed
 * Based on data-model.md specifications
 */
const DEFAULT_ROLES: RBACRoleDocument[] = [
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
 * Seed RBAC roles into MongoDB
 */
async function seedRBACRoles(
  mongoUri: string,
  databaseName: string,
): Promise<void> {
  const client = new MongoClient(mongoUri);

  try {
    console.log('Connecting to MongoDB...');
    await client.connect();

    const db = client.db(databaseName);
    const rolesCollection = db.collection<RBACRoleDocument>('rbac_roles');

    console.log('Checking existing roles...');
    const existingRoles = await rolesCollection
      .find({})
      .project({ roleName: 1 })
      .toArray();

    const existingRoleNames = new Set(
      existingRoles.map((role) => role.roleName),
    );

    // Filter out roles that already exist
    const rolesToInsert = DEFAULT_ROLES.filter(
      (role) => !existingRoleNames.has(role.roleName),
    );

    if (rolesToInsert.length === 0) {
      console.log('All default roles already exist. No seeding needed.');
      return;
    }

    console.log(`Seeding ${rolesToInsert.length} roles...`);

    // Insert new roles
    const result = await rolesCollection.insertMany(rolesToInsert);

    console.log(`Successfully seeded ${result.insertedCount} roles:`);
    rolesToInsert.forEach((role) => {
      console.log(`  - ${role.roleName} (${role.displayName})`);
    });

    // Create unique index on roleName if it doesn't exist
    console.log('Ensuring indexes exist...');
    await rolesCollection.createIndex({ roleName: 1 }, { unique: true });

    console.log('RBAC seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding RBAC roles:', error);
    throw error;
  } finally {
    await client.close();
  }
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
  const databaseName = process.env.MONGODB_DATABASE || 'peopleflow';

  console.log(`MongoDB URI: ${mongoUri}`);
  console.log(`Database: ${databaseName}`);
  console.log('---');

  try {
    await seedRBACRoles(mongoUri, databaseName);
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

// Run if this file is executed directly AND RBAC_SEED_STANDALONE is set
// This prevents auto-execution when imported as a module during application startup
if (require.main === module && process.env.RBAC_SEED_STANDALONE === 'true') {
  main();
}

// Export for use in tests or other scripts
export { seedRBACRoles, DEFAULT_ROLES };
