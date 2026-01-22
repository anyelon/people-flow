#!/usr/bin/env ts-node

/**
 * Admin User Creation Script
 *
 * Creates or promotes a user to admin role.
 * Useful for:
 * - Creating the first admin user
 * - Promoting existing users to admin
 * - Recovering from accidental admin removal
 *
 * Usage:
 *   npm run create-admin -- --email=admin@example.com --password=SecurePass123!
 *   npm run create-admin -- --email=admin@example.com --promote
 *
 * Environment Variables Required:
 *   MONGODB_URI - MongoDB connection string
 */

import * as readline from 'readline';
import { MongoClient } from 'mongodb';

// Parse command line arguments
function parseArgs(): { email?: string; password?: string; promote?: boolean } {
  const args = process.argv.slice(2);
  const result: { email?: string; password?: string; promote?: boolean } = {};

  for (const arg of args) {
    if (arg.startsWith('--email=')) {
      result.email = arg.split('=')[1];
    } else if (arg.startsWith('--password=')) {
      result.password = arg.split('=')[1];
    } else if (arg === '--promote') {
      result.promote = true;
    }
  }

  return result;
}

// Read input from stdin
function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// Read password (hidden)
function promptPassword(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const stdin = process.stdin;
    if (stdin.setRawMode) {
      stdin.setRawMode(true);
    }
    stdin.resume();
    stdin.setEncoding('utf8');

    let password = '';
    process.stdout.write(question);

    stdin.on('data', (char) => {
      const charStr = char.toString();

      if (charStr === '\n' || charStr === '\r' || charStr === '\u0004') {
        if (stdin.setRawMode) {
          stdin.setRawMode(false);
        }
        stdin.pause();
        stdin.removeAllListeners('data');
        process.stdout.write('\n');
        rl.close();
        resolve(password);
      } else if (charStr === '\u0003') {
        // Ctrl+C
        process.exit(1);
      } else if (charStr === '\u007f' || charStr === '\b') {
        // Backspace
        if (password.length > 0) {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        }
      } else {
        password += charStr;
        process.stdout.write('*');
      }
    });
  });
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password strength
function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

async function main() {
  console.log('\n🔐 Admin User Creation Tool\n');

  // Get MongoDB URI from environment
  const mongoUri =
    process.env.MONGODB_URI || 'mongodb://localhost:27017/auth-dev';
  const dbName = mongoUri.split('/').pop() || 'auth-dev';

  console.log(`📦 Database: ${dbName}\n`);

  // Parse command line arguments
  const args = parseArgs();

  // Get email
  let email = args.email;
  if (!email) {
    email = await prompt('Email: ');
  }

  if (!isValidEmail(email)) {
    console.error('❌ Invalid email format');
    process.exit(1);
  }

  // Connect to MongoDB
  console.log('\n🔌 Connecting to MongoDB...');
  const client = new MongoClient(mongoUri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection('users');

    // Check if user exists
    const existingUser = await usersCollection.findOne({ email });

    if (existingUser) {
      // User exists - promote to admin
      if (existingUser.role === 'admin') {
        console.log(`\n✅ User ${email} is already an admin`);
        return;
      }

      console.log(`\n👤 User found with role: ${existingUser.role}`);
      const shouldPromote =
        args.promote ||
        (await prompt('Promote to admin? (yes/no): ')).toLowerCase() === 'yes';

      if (!shouldPromote) {
        console.log('❌ Operation cancelled');
        return;
      }

      await usersCollection.updateOne(
        { email },
        { $set: { role: 'admin', updatedAt: new Date() } },
      );

      console.log(`\n✅ User ${email} promoted to admin role`);
      console.log(
        '\n⚠️  User must sign out and sign in again to refresh their session',
      );
      return;
    }

    // User doesn't exist - create new admin
    console.log(`\n👤 User not found. Creating new admin user...\n`);

    // Get password
    let password = args.password;
    if (!password) {
      password = await promptPassword('Password: ');
      if (!password) {
        console.error('\n❌ Password is required');
        process.exit(1);
      }
    }

    if (!isValidPassword(password)) {
      console.error(
        '\n❌ Password must be at least 8 characters with uppercase, lowercase, number, and special character',
      );
      process.exit(1);
    }

    // Get names
    const firstName = await prompt('First Name: ');
    const lastName = await prompt('Last Name: ');

    // Create Firebase user first (in a real implementation)
    // For now, we'll create a MongoDB-only admin for CLI access
    console.log('📝 Creating admin user...');

    const now = new Date();
    const newAdmin = {
      email,
      firstName: firstName || 'Admin',
      lastName: lastName || 'User',
      role: 'admin',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      // Note: In production, you'd need to create Firebase user first
      // and get the firebaseUID
      firebaseUID: `cli-admin-${Date.now()}`, // Temporary - should use Firebase
    };

    await usersCollection.insertOne(newAdmin);

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📋 User Details:');
    console.log(`   Email: ${email}`);
    console.log(`   Name: ${firstName} ${lastName}`);
    console.log(`   Role: admin`);
    console.log(
      '\n⚠️  Note: This creates a MongoDB-only admin. For full functionality,',
    );
    console.log(
      '   create the user via sign-up UI first, then use --promote flag.',
    );
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

// Run the script
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
