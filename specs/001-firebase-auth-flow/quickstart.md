# Quick Start Guide: Firebase Authentication Flow

**Feature**: 001-firebase-auth-flow | **Branch**: `001-firebase-auth-flow`

This guide helps developers quickly set up and run the Firebase Authentication system with MongoDB profile storage.

## Prerequisites

Before starting, ensure you have:

- **Node.js 18+** and **npm 9+** installed
- **Docker Desktop** installed and running (for MongoDB and component tests)
- **Firebase Account** with billing enabled (required for Firebase Authentication)
- **GCP Project** with Cloud Logging API enabled
- **Git** for version control

## 1. Initial Setup

### Clone and Install Dependencies

```bash
# Navigate to project root
cd /Users/angelm1/Documents/Projects/nx-nextjs-react-shadcn-mongodb

# Install dependencies
npm install

# Verify Nx installation
npx nx --version
```

## 2. Firebase Configuration

### Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name (e.g., "peopleflow-dev")
4. Enable Google Analytics (optional)
5. Click "Create project"

### Enable Firebase Authentication

1. In Firebase Console, navigate to **Authentication**
2. Click "Get started"
3. Enable **Email/Password** sign-in method
4. Click "Save"

### Generate Firebase Admin SDK Credentials

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Navigate to **Service Accounts** tab
3. Click "Generate new private key"
4. Save the JSON file as `firebase-admin-credentials.json`
5. **CRITICAL**: Add this file to `.gitignore` (never commit credentials)

### Register Firebase Apps

Register web and admin applications in Firebase:

1. In Firebase Console, go to **Project Settings**
2. Scroll to "Your apps" section
3. Click web icon (`</>`) to add web app
4. Register app with nickname "PeopleFlow Web"
5. Copy the Firebase config object (needed for environment variables)
6. Repeat for "PeopleFlow Admin"

## 3. MongoDB Setup

### Local Development (Docker)

```bash
# Start MongoDB container
docker run -d \
  --name mongodb-dev \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password123 \
  mongo:7

# Verify container is running
docker ps | grep mongodb-dev
```

### MongoDB Atlas (Production)

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create free cluster
3. Create database user
4. Whitelist IP addresses
5. Get connection string

## 4. Environment Variables

### admin-api Environment Variables

Create `apps/admin-api/.env.local`:

```bash
# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# MongoDB
MONGODB_URI=mongodb://admin:password123@localhost:27017/peopleflow?authSource=admin

# GCP Cloud Logging
GCP_PROJECT_ID=your-project-id
GCP_LOG_NAME=peopleflow-admin-api

# Server Configuration
PORT=3001
NODE_ENV=development

# Session Configuration
SESSION_COOKIE_MAX_AGE=86400000  # 24 hours in milliseconds
```

**Tip**: Extract credentials from `firebase-admin-credentials.json`:
```bash
cat firebase-admin-credentials.json | jq -r '.project_id'  # FIREBASE_PROJECT_ID
cat firebase-admin-credentials.json | jq -r '.client_email'  # FIREBASE_CLIENT_EMAIL
cat firebase-admin-credentials.json | jq -r '.private_key'  # FIREBASE_PRIVATE_KEY
```

### web Environment Variables

Create `apps/web/.env.local`:

```bash
# Firebase Client SDK Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef123456

# Admin API URL
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### admin Environment Variables

Create `apps/admin/.env.local`:

```bash
# Firebase Client SDK Configuration (same as web)
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef123456

# Admin API URL
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

## 5. Initialize Database

### Seed RBAC Roles

Run the database seeding script to create initial roles:

```bash
# Start admin-api (creates MongoDB collections and indexes)
npx nx dev admin-api

# Wait for server to start, then run seed script
npx nx run admin-api:seed-rbac

# Verify roles were created
docker exec -it mongodb-dev mongosh -u admin -p password123 --authenticationDatabase admin
> use peopleflow
> db.rbac_roles.find().pretty()
```

Expected roles:
- **admin**: Full system access
- **user**: Read/write own profile, read public data
- **guest**: Read-only access to public data

## 6. Running Applications

### Start All Applications (Parallel)

```bash
# Start web, admin, and admin-api simultaneously
npx nx run-many --target=dev --projects=web,admin,admin-api --parallel
```

### Start Individual Applications

```bash
# Landing page (Next.js)
npx nx dev web
# Access at http://localhost:3000

# Admin panel (Next.js)
npx nx dev admin
# Access at http://localhost:3002

# Backend API (Fastify)
npx nx dev admin-api
# Access at http://localhost:3001
# API docs at http://localhost:3001/docs (Scalar)
```

## 7. Testing

### Unit Tests

```bash
# Run all unit tests
npx nx run-many --target=test --all

# Run tests for specific app
npx nx test admin-api
npx nx test web
npx nx test admin

# Run tests in watch mode
npx nx test admin-api --watch

# Run tests with coverage
npx nx test admin-api --coverage
```

### Component Tests (admin-api)

Component tests run against real MongoDB Docker containers:

```bash
# Start Docker (if not running)
open -a Docker

# Run component tests
npx nx test admin-api-component-tests

# Component tests will:
# 1. Start MongoDB testcontainer
# 2. Run tests against real database
# 3. Clean up container after tests
```

### E2E Tests

```bash
# Run e2e tests for web app
npx nx e2e web-e2e

# Run e2e tests in UI mode (debugging)
npx nx e2e web-e2e --ui

# Run specific test file
npx nx e2e web-e2e --spec="src/auth/sign-in.spec.ts"
```

## 8. API Documentation

### Scalar Interactive Docs

Access interactive API documentation:

```bash
# Start admin-api
npx nx dev admin-api

# Open browser to http://localhost:3001/docs
```

Features:
- Interactive request/response examples
- Try API endpoints directly from browser
- View OpenAPI specification
- Test authentication flows

### OpenAPI Specification

View raw OpenAPI spec:
```bash
# JSON format
curl http://localhost:3001/docs/json

# YAML format
cat specs/001-firebase-auth-flow/contracts/openapi.yaml
```

## 9. Common Commands

### Build

```bash
# Build all apps
npx nx run-many --target=build --all

# Build specific app
npx nx build admin-api
```

### Lint

```bash
# Lint all apps
npx nx run-many --target=lint --all

# Lint specific app
npx nx lint admin-api --fix
```

### Type Check

```bash
# Type check all apps
npx nx run-many --target=typecheck --all

# Type check specific app
npx nx typecheck admin-api
```

### Format

```bash
# Format all files
npx nx format:write

# Check formatting
npx nx format:check
```

### Nx Graph

```bash
# Visualize project dependencies
npx nx graph
```

## 10. Troubleshooting

### MongoDB Connection Refused

**Problem**: `MongoServerError: connection refused`

**Solution**:
```bash
# Check Docker is running
docker ps

# Restart MongoDB container
docker restart mongodb-dev

# Check logs
docker logs mongodb-dev
```

### Firebase Admin SDK Initialization Error

**Problem**: `Error: Failed to parse private key`

**Solution**:
1. Verify `FIREBASE_PRIVATE_KEY` includes newline characters: `\n`
2. Ensure private key is wrapped in double quotes in `.env.local`
3. Re-download credentials from Firebase Console if corrupted

### Port Already in Use

**Problem**: `Error: listen EADDRINUSE: address already in use :::3001`

**Solution**:
```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>

# Or use different port
PORT=3002 npx nx dev admin-api
```

### Session Cookie Not Set

**Problem**: Sign-in succeeds but session cookie not set in browser

**Solution**:
1. Check `Set-Cookie` header in Network tab (should have `HttpOnly`, `Secure`, `SameSite=Strict`)
2. Verify admin-api and web/admin are on same domain in production
3. For local development, ensure both run on `localhost` (not `127.0.0.1`)

### Component Tests Fail to Start Container

**Problem**: `testcontainers: failed to start container`

**Solution**:
```bash
# Ensure Docker Desktop is running
open -a Docker

# Check Docker has sufficient resources
# Docker Desktop → Preferences → Resources → increase Memory to 4GB

# Clean up dangling containers
docker system prune -f
```

### RBAC Permission Denied

**Problem**: `403 Forbidden: Not authorized`

**Solution**:
1. Check user's role in MongoDB:
   ```bash
   db.users.findOne({ email: "user@example.com" })
   ```
2. Verify role has required permissions:
   ```bash
   db.rbac_roles.findOne({ roleName: "user" })
   ```
3. Re-seed RBAC roles if corrupted:
   ```bash
   npx nx run admin-api:seed-rbac --force
   ```

## 11. Next Steps

After completing quickstart:

1. **Review Architecture**: Read `specs/001-firebase-auth-flow/plan.md` for detailed architecture
2. **Understand Data Model**: Review `specs/001-firebase-auth-flow/data-model.md`
3. **API Contracts**: Familiarize with `specs/001-firebase-auth-flow/contracts/openapi.yaml`
4. **Start Development**: Follow TDD workflow from `CLAUDE.md`
5. **Run Tests**: Maintain 90% coverage target (80% minimum)

## 12. Useful Resources

- **Firebase Admin SDK**: https://firebase.google.com/docs/admin/setup
- **MongoDB Driver**: https://www.mongodb.com/docs/drivers/node/current/
- **Fastify**: https://fastify.dev/docs/latest/
- **Next.js 16**: https://nextjs.org/docs
- **Nx Monorepo**: https://nx.dev/getting-started/intro
- **testcontainers**: https://node.testcontainers.org/
- **Scalar API Docs**: https://github.com/scalar/scalar

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review `CLAUDE.md` for project conventions
3. Search existing GitHub issues
4. Create new issue with reproduction steps
