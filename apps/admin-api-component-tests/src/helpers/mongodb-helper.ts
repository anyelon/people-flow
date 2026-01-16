/**
 * MongoDB helper for managing MongoDB testcontainers
 * Provides utilities for starting/stopping MongoDB containers and managing test databases
 */

import { MongoClient, Db, Document, WithId } from 'mongodb';
import { MongoDBContainer, StartedMongoDBContainer } from '@testcontainers/mongodb';
import { generateTestDatabaseName, waitFor, retryWithBackoff } from './docker-helper';

/**
 * MongoDB test container manager
 * Handles lifecycle of MongoDB container for component tests
 */
export class MongoDBTestContainer {
  private container: StartedMongoDBContainer | null = null;
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private databaseName: string;

  constructor(databaseName?: string) {
    this.databaseName = databaseName || generateTestDatabaseName('test_admin_api');
  }

  /**
   * Start MongoDB container and connect client
   */
  async start(): Promise<void> {
    // Start MongoDB container
    this.container = await new MongoDBContainer('mongo:7.0')
      .withExposedPorts(27017)
      .start();

    const connectionString = this.container.getConnectionString();

    // Connect MongoDB client with retry
    this.client = await retryWithBackoff(
      async () => {
        const client = new MongoClient(connectionString);
        await client.connect();
        return client;
      },
      3,
      1000
    );

    // Get database reference
    this.db = this.client.db(this.databaseName);

    // Wait for MongoDB to be ready
    await waitFor(async () => {
      try {
        await this.db!.admin().ping();
        return true;
      } catch {
        return false;
      }
    }, 10000);
  }

  /**
   * Stop MongoDB container and close connections
   */
  async stop(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }

    if (this.container) {
      await this.container.stop();
      this.container = null;
    }

    this.db = null;
  }

  /**
   * Get MongoDB connection URI
   */
  getConnectionString(): string {
    if (!this.container) {
      throw new Error('Container not started');
    }
    return this.container.getConnectionString();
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
    schema: Record<string, unknown>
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
    documents: T[]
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
  async findAll<T extends Document>(collectionName: string): Promise<WithId<T>[]> {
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
    filter: Record<string, unknown> = {}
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
  databaseName?: string
): Promise<MongoDBTestContainer> {
  const container = new MongoDBTestContainer(databaseName);
  await container.start();
  return container;
}
