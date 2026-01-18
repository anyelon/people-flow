/**
 * MongoDB helper for managing MongoDB test connections
 * Connects to MongoDB instance started via docker-compose
 */

import { MongoClient, Db, Document, WithId } from 'mongodb';
import {
  generateTestDatabaseName,
  waitFor,
  retryWithBackoff,
} from './docker-helper';

/**
 * MongoDB test connection manager
 * Connects to MongoDB running in docker-compose
 */
export class MongoDBTestContainer {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private databaseName: string;
  private readonly host: string;
  private readonly port: number;

  constructor(databaseName?: string, host = 'localhost', port = 27017) {
    this.databaseName =
      databaseName || generateTestDatabaseName('test_admin_api');
    this.host = host;
    this.port = port;
  }

  /**
   * Connect to MongoDB instance (started via docker-compose)
   */
  async start(): Promise<void> {
    const connectionString = `mongodb://${this.host}:${this.port}/${this.databaseName}?directConnection=true`;

    console.log(`[MongoDB] Connecting to ${connectionString}...`);

    // Connect MongoDB client with retry
    this.client = await retryWithBackoff(
      async () => {
        const client = new MongoClient(connectionString);
        await client.connect();
        await client.db('admin').command({ ping: 1 }); // Verify connection works
        return client;
      },
      10, // Many retries since docker-compose services need time to start
      2000, // 2s initial delay, doubles with each retry
    );

    console.log('[MongoDB] Successfully connected');

    // Get database reference
    this.db = this.client.db(this.databaseName);

    // Wait for MongoDB to be ready
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await waitFor(async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        await this.db!.admin().ping();
        return true;
      } catch {
        return false;
      }
    }, 10000);
  }

  /**
   * Close MongoDB connection
   * Note: Container lifecycle is managed by docker-compose
   */
  async stop(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }

    this.db = null;
  }

  /**
   * Get MongoDB connection URI
   */
  getConnectionString(): string {
    return `mongodb://${this.host}:${this.port}/${this.databaseName}?directConnection=true`;
  }

  /**
   * Get MongoDB database instance
   */
  getDatabase(): Db {
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }

  /**
   * Get MongoDB client instance
   */
  getClient(): MongoClient {
    if (!this.client) {
      throw new Error('Client not initialized');
    }
    return this.client;
  }

  /**
   * Get database name
   */
  getDatabaseName(): string {
    return this.databaseName;
  }

  /**
   * Clear all collections in the test database
   * Useful for cleaning up between tests
   */
  async clearDatabase(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const collections = await this.db.listCollections().toArray();

    for (const collection of collections) {
      await this.db.collection(collection.name).deleteMany({});
    }
  }

  /**
   * Drop all collections in the test database
   * More thorough than clearDatabase, removes indexes too
   */
  async dropDatabase(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.dropDatabase();
  }

  /**
   * Create collection with validation schema
   * Used for setting up MongoDB collections with schema validation
   */
  async createCollection(
    name: string,
    schema: Record<string, unknown>,
  ): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.createCollection(name, {
      validator: { $jsonSchema: schema },
    });
  }

  /**
   * Insert test data into a collection
   * Returns the inserted documents with _id fields
   */
  async insertTestData<T extends Record<string, unknown>>(
    collectionName: string,
    documents: T[],
  ): Promise<T[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const collection = this.db.collection(collectionName);
    const result = await collection.insertMany(documents);

    return documents.map((doc, index) => ({
      ...doc,
      _id: result.insertedIds[index],
    }));
  }

  /**
   * Find all documents in a collection
   */
  async findAll<T extends Document>(
    collectionName: string,
  ): Promise<WithId<T>[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return this.db.collection<T>(collectionName).find({}).toArray();
  }

  /**
   * Count documents in a collection
   */
  async countDocuments(
    collectionName: string,
    filter: Record<string, unknown> = {},
  ): Promise<number> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return this.db.collection(collectionName).countDocuments(filter);
  }
}

/**
 * Create and start a MongoDB test container
 * Convenience function for single-line setup
 */
export async function createMongoDBTestContainer(
  databaseName?: string,
): Promise<MongoDBTestContainer> {
  const container = new MongoDBTestContainer(databaseName);
  await container.start();
  return container;
}

/**
 * MongoDBHelper configuration
 */
export interface MongoDBHelperConfig {
  uri: string;
  database: string;
}

/**
 * MongoDB helper for component tests
 * Simpler interface that connects to an existing MongoDB instance
 */
export class MongoDBHelper {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private config: MongoDBHelperConfig;

  constructor(config: MongoDBHelperConfig) {
    this.config = config;
  }

  /**
   * Connect to MongoDB
   */
  async connect(): Promise<void> {
    console.log(`[MongoDBHelper] Connecting to ${this.config.uri}...`);

    this.client = await retryWithBackoff(
      async () => {
        const client = new MongoClient(this.config.uri);
        await client.connect();
        await client.db('admin').command({ ping: 1 });
        return client;
      },
      10,
      2000,
    );

    this.db = this.client.db(this.config.database);
    console.log('[MongoDBHelper] Connected successfully');
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
    this.db = null;
  }

  /**
   * Get database instance
   */
  getDb(): Db {
    if (!this.db) {
      throw new Error('MongoDB not connected');
    }
    return this.db;
  }

  /**
   * Get connection URI
   */
  getUri(): string {
    return this.config.uri;
  }

  /**
   * Get database name
   */
  getDatabaseName(): string {
    return this.config.database;
  }
}

/**
 * Create and connect a MongoDB helper
 */
export async function createMongoDBHelper(
  config: MongoDBHelperConfig,
): Promise<MongoDBHelper> {
  const helper = new MongoDBHelper(config);
  await helper.connect();
  return helper;
}
