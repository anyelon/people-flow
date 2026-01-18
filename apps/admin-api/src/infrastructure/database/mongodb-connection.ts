import { MongoClient, Db, Collection } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

export interface MongoDBConfig {
  uri: string;
  database: string;
  maxPoolSize?: number;
  minPoolSize?: number;
  serverSelectionTimeoutMS?: number;
}

/**
 * Connects to MongoDB with connection pooling
 * Implements singleton pattern to reuse connections
 */
export async function connectToMongoDB(
  config: MongoDBConfig
): Promise<Db> {
  if (db) {
    return db;
  }

  const {
    uri,
    database,
    maxPoolSize = 10,
    minPoolSize = 2,
    serverSelectionTimeoutMS = 5000,
  } = config;

  client = new MongoClient(uri, {
    maxPoolSize,
    minPoolSize,
    serverSelectionTimeoutMS,
  });

  await client.connect();
  db = client.db(database);

  // Create schema validation for users collection
  await createUsersCollectionValidation(db);

  // Create schema validation for rbac_roles collection
  await createRBACRolesCollectionValidation(db);

  // Create indexes
  await createIndexes(db);

  return db;
}

/**
 * Disconnects from MongoDB and cleans up resources
 */
export async function disconnectFromMongoDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

/**
 * Gets the current database connection
 * Throws error if not connected
 */
export function getDatabase(): Db {
  if (!db) {
    throw new Error('Database not connected. Call connectToMongoDB() first.');
  }
  return db;
}

/**
 * Creates schema validation for users collection
 */
async function createUsersCollectionValidation(db: Db): Promise<void> {
  const collections = await db.listCollections({ name: 'users' }).toArray();

  if (collections.length === 0) {
    await db.createCollection('users', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: [
            'firebaseUID',
            'email',
            'firstName',
            'lastName',
            'displayName',
            'role',
            'createdAt',
            'updatedAt',
            'metadata',
            'status',
          ],
          properties: {
            firebaseUID: {
              bsonType: 'string',
              minLength: 1,
              description: 'Firebase user ID (unique)',
            },
            email: {
              bsonType: 'string',
              pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
              description: 'User email address (RFC 5322 format)',
            },
            firstName: {
              bsonType: 'string',
              minLength: 1,
              maxLength: 50,
              description: 'User first name (1-50 characters)',
            },
            lastName: {
              bsonType: 'string',
              minLength: 1,
              maxLength: 50,
              description: 'User last name (1-50 characters)',
            },
            displayName: {
              bsonType: 'string',
              minLength: 1,
              maxLength: 100,
              description: 'User display name (1-100 characters)',
            },
            avatarURL: {
              bsonType: 'string',
              description: 'URL to user avatar image',
            },
            role: {
              bsonType: 'string',
              minLength: 1,
              description: 'User RBAC role (references rbac_roles.roleName)',
            },
            createdAt: {
              bsonType: 'date',
              description: 'Profile creation timestamp',
            },
            updatedAt: {
              bsonType: 'date',
              description: 'Last profile update timestamp',
            },
            metadata: {
              bsonType: 'object',
              description: 'Extensible user metadata',
            },
            status: {
              enum: ['active', 'suspended', 'deleted'],
              description: 'Account status',
            },
          },
        },
      },
    });
  }
}

/**
 * Creates schema validation for rbac_roles collection
 */
async function createRBACRolesCollectionValidation(db: Db): Promise<void> {
  const collections = await db
    .listCollections({ name: 'rbac_roles' })
    .toArray();

  if (collections.length === 0) {
    await db.createCollection('rbac_roles', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: [
            'roleName',
            'displayName',
            'permissions',
            'createdAt',
            'updatedAt',
          ],
          properties: {
            roleName: {
              bsonType: 'string',
              minLength: 3,
              maxLength: 50,
              pattern: '^[a-z0-9_]+$',
              description:
                'Role identifier (lowercase, alphanumeric + underscore)',
            },
            displayName: {
              bsonType: 'string',
              minLength: 3,
              maxLength: 100,
              description: 'Human-readable role name',
            },
            description: {
              bsonType: 'string',
              maxLength: 500,
              description: 'Role description (optional)',
            },
            permissions: {
              bsonType: 'array',
              description: 'Permissions granted to this role',
              items: {
                bsonType: 'object',
                required: ['entity', 'operations'],
                properties: {
                  entity: {
                    bsonType: 'string',
                    minLength: 1,
                    description: 'Entity this permission applies to',
                  },
                  operations: {
                    bsonType: 'array',
                    minItems: 1,
                    items: {
                      enum: ['read', 'write', 'list', 'delete'],
                    },
                    description: 'Allowed operations on the entity',
                  },
                  conditions: {
                    bsonType: 'object',
                    description:
                      'Attribute-based access control conditions (optional)',
                  },
                },
              },
            },
            createdAt: {
              bsonType: 'date',
              description: 'Role creation timestamp',
            },
            updatedAt: {
              bsonType: 'date',
              description: 'Last role update timestamp',
            },
          },
        },
      },
    });
  }
}

/**
 * Creates indexes for users and rbac_roles collections
 */
async function createIndexes(db: Db): Promise<void> {
  const usersCollection: Collection = db.collection('users');
  const rbacRolesCollection: Collection = db.collection('rbac_roles');

  // Users indexes
  await usersCollection.createIndex({ firebaseUID: 1 }, { unique: true });
  await usersCollection.createIndex({ email: 1 }, { unique: true });
  await usersCollection.createIndex({ role: 1 });

  // RBAC roles indexes
  await rbacRolesCollection.createIndex({ roleName: 1 }, { unique: true });
}
