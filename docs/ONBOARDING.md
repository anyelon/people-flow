# Developer Onboarding Guide

Welcome to the PeopleFlow development team! This guide will help you set up your development environment and get you up to speed with our codebase.

## Prerequisites

Before you begin, ensure you have the following installed:

### Required Software

1. **Node.js 18+**
   ```bash
   # Check version
   node --version

   # Recommended: Install via nvm for version management
   nvm install 18
   nvm use 18
   ```

2. **npm or yarn**
   ```bash
   # npm comes with Node.js
   npm --version

   # Or install yarn
   npm install -g yarn
   ```

3. **Docker Desktop**
   - Download from: https://www.docker.com/products/docker-desktop
   - Required for MongoDB and Firebase Emulator
   - Ensure Docker daemon is running after installation

4. **Git**
   ```bash
   # Check version
   git --version

   # Install if needed (macOS)
   xcode-select --install
   ```

### Optional but Recommended

- **VSCode** with recommended extensions:
  - ESLint
  - Prettier
  - TypeScript and JavaScript Language Features
  - Tailwind CSS IntelliSense
  - Docker
  - MongoDB for VS Code

- **Firebase CLI** (optional, for Firebase operations)
  ```bash
  npm install -g firebase-tools
  firebase login
  ```

## Initial Setup

### 1. Clone the Repository

```bash
# Clone the repository
git clone <repository-url>
cd nx-nextjs-react-shadcn-mongodb

# Verify you're on the main branch
git branch
```

### 2. Install Dependencies

```bash
# Install all dependencies for the monorepo
npm install

# This will install dependencies for all apps and libraries
```

### 3. Set Up Environment Variables

Each application requires environment configuration:

```bash
# Copy environment templates
cp apps/web/.env.sample apps/web/.env.local
cp apps/admin/.env.sample apps/admin/.env.local
cp apps/admin-api/.env.sample apps/admin-api/.env.local
```

### 4. Configure Environment Files

#### apps/web/.env.local

```bash
# Firebase Configuration (Client SDK)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# API URL
NEXT_PUBLIC_API_URL=http://localhost:3001
```

#### apps/admin/.env.local

```bash
# Firebase Configuration (Client SDK) - Same as web
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# API URL
NEXT_PUBLIC_API_URL=http://localhost:3001
```

#### apps/admin-api/.env.local

```bash
# Server Configuration
PORT=3001
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/auth-dev

# Firebase Admin SDK Configuration
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Logging Configuration
LOG_LEVEL=debug

# Session Configuration
SESSION_COOKIE_DOMAIN=localhost
SESSION_COOKIE_MAX_AGE=604800000  # 7 days in milliseconds
```

**Note:** For local development with Firebase Emulator, you can use dummy values for Firebase configuration. The emulator doesn't require real credentials.

### 5. Start Docker Services

```bash
# Start MongoDB and Mongo Express
npm run docker:up

# Verify MongoDB is running
docker ps

# Access Mongo Express web UI (optional)
# Navigate to: http://localhost:8081
```

### 6. Initialize the Database

```bash
# Run RBAC seed script to create initial roles and permissions
npm run seed:rbac
```

### 7. Start Development Servers

**Option 1: Start All Apps (Recommended)**

```bash
# Starts MongoDB + all apps in parallel
npm run dev

# This runs ./start-dev.sh which:
# - Starts Docker MongoDB
# - Waits for health check
# - Starts web (3000), admin (3002), admin-api (3001)
```

**Option 2: Start Individual Apps**

```bash
# Terminal 1: Start web app
npm run dev:web

# Terminal 2: Start admin app
npm run dev:admin

# Terminal 3: Start admin-api
npm run dev:api
```

### 8. Verify Setup

Once all services are running, verify access to:

- **Web App:** http://localhost:3000
- **Admin App:** http://localhost:3002
- **Admin API:** http://localhost:3001
- **API Docs:** http://localhost:3001/docs
- **Mongo Express:** http://localhost:8081

## Development Workflow

### Daily Development

```bash
# Start of day
npm run dev              # Starts everything

# During development
npm run lint             # Check code quality
npm test                 # Run unit tests
npm run test:component   # Run component tests

# End of day / Before commit
npm run lint             # Verify no linting errors
npm test                 # Verify all tests pass
git add .
git commit -m "feat: your changes"
git push
```

### Working with Docker

```bash
# Start all services
npm run docker:up

# Stop all services
npm run docker:down

# View logs
npm run docker:logs

# Restart services
npm run docker:restart

# Clean up (removes volumes/data)
npm run docker:clean

# MongoDB specific
npm run db:up           # Start MongoDB only
npm run db:down         # Stop MongoDB only
npm run db:logs         # View MongoDB logs
npm run db:shell        # Open MongoDB shell
npm run db:reset        # Reset MongoDB (deletes all data!)
```

### Working with MongoDB

```bash
# Connect via MongoDB shell
npm run db:shell

# Once in the shell:
use auth-dev
db.users.find()
db.rbac_roles.find()
db.rbac_permissions.find()

# Exit shell
exit
```

### Running Tests

```bash
# Unit tests for all projects
npm test

# Unit tests for specific project
npx nx test web
npx nx test admin
npx nx test admin-api

# Component tests (testcontainers)
npm run test:component

# E2E tests
npx nx e2e web-e2e
npx nx e2e admin-e2e

# Run tests in watch mode (for TDD)
npx nx test admin-api --watch
```

### Building for Production

```bash
# Build all apps
npm run build

# Build specific app
npx nx build web
npx nx build admin
npx nx build admin-api

# Build output locations:
# - apps/web/.next
# - apps/admin/.next
# - apps/admin-api/dist
```

## Nx Workspace Commands

### Project Management

```bash
# List all projects
npx nx list

# Show project details
npx nx show project web
npx nx show project admin-api

# Visualize project graph
npx nx graph

# View affected projects (based on git changes)
npx nx affected:apps
npx nx affected:libs
```

### Code Generation

```bash
# Generate new Next.js app
npx nx g @nx/next:app my-new-app

# Generate new React library
npx nx g @nx/react:lib my-new-lib

# Generate new Fastify app
npx nx g @nx/node:app my-api --framework=fastify

# Generate new component in library
npx nx g @nx/react:component MyComponent --project=ui
```

### Running Tasks

```bash
# Run task for all projects
npx nx run-many --target=test --all

# Run task for specific projects
npx nx run-many --target=lint --projects=web,admin

# Run affected tests (only changed projects)
npx nx affected:test
```

## Firebase Configuration

### Using Firebase Emulator (Recommended for Local Development)

**No cloud credentials needed!**

1. Install Firebase CLI (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```

2. Start Firebase Emulator:
   ```bash
   firebase emulators:start --only auth
   ```

3. Configure apps to use emulator:
   - Set `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` in `.env.local`
   - The apps will automatically connect to `localhost:9099`

### Using Real Firebase Project

1. Create Firebase project at https://console.firebase.google.com

2. Enable Email/Password authentication:
   - Go to Authentication → Sign-in method
   - Enable Email/Password provider

3. Get Firebase configuration:
   - Project Settings → General
   - Copy Web App configuration
   - Update `.env.local` files for web and admin apps

4. Create Service Account for Admin SDK:
   - Project Settings → Service Accounts
   - Click "Generate new private key"
   - Download JSON file
   - Extract values for admin-api `.env.local`:
     - `FIREBASE_PROJECT_ID`
     - `FIREBASE_CLIENT_EMAIL`
     - `FIREBASE_PRIVATE_KEY`

## Troubleshooting

### MongoDB Connection Issues

**Problem:** Cannot connect to MongoDB

**Solutions:**
```bash
# Check if Docker is running
docker ps

# Check if MongoDB container is running
docker ps | grep mongodb

# Restart MongoDB
npm run docker:restart

# Check MongoDB logs
npm run db:logs

# Reset MongoDB (last resort - deletes data!)
npm run db:reset
```

### Port Conflicts

**Problem:** Port already in use (3000, 3001, 3002, 27017)

**Solutions:**
```bash
# Find process using port (macOS/Linux)
lsof -i :3000
lsof -i :3001
lsof -i :27017

# Kill process
kill -9 <PID>

# Or change port in .env files
# For example, in apps/admin-api/.env.local:
PORT=3005
```

### Firebase Authentication Errors

**Problem:** Firebase authentication not working

**Solutions:**
1. Verify Firebase configuration in `.env.local` files
2. Check Firebase project is set up correctly
3. Ensure Firebase Authentication is enabled in Firebase Console
4. For emulator: Check `firebase emulators:start` is running
5. Clear browser cookies and try again

### TypeScript Errors

**Problem:** TypeScript compilation errors

**Solutions:**
```bash
# Clean and rebuild
npx nx reset
npm run build

# Check TypeScript version
npx tsc --version

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Test Failures

**Problem:** Tests failing unexpectedly

**Solutions:**
```bash
# Clear Jest cache
npx nx test <project> --clearCache

# For component tests, ensure Docker has resources
# Docker Desktop → Settings → Resources
# Increase memory to at least 4GB

# Check testcontainers can start Docker containers
docker ps

# Reset test database
npm run db:reset
```

### Build Issues

**Problem:** Build failing

**Solutions:**
```bash
# Clean build cache
npx nx reset

# Clear Next.js cache
rm -rf apps/web/.next
rm -rf apps/admin/.next

# Rebuild
npm run build
```

## Best Practices

### Commit Message Guidelines

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```bash
feat: add user profile editing
fix: correct email validation
refactor: extract validation logic
test: add edge cases for user creation
docs: update API documentation
chore: update dependencies
```

### Code Review Checklist

Before submitting a PR:

- [ ] All tests pass (`npm test`)
- [ ] Linting passes (`npm run lint`)
- [ ] Code follows TypeScript strict mode (no `any` types)
- [ ] New features have tests (TDD)
- [ ] Documentation updated (if applicable)
- [ ] Commit messages follow conventions
- [ ] No debug logs or commented code
- [ ] Environment variables documented

### TDD Workflow

**RED-GREEN-REFACTOR:**

1. **Red:** Write a failing test
   ```bash
   npx nx test admin-api --watch
   ```

2. **Green:** Write minimal code to pass
3. **Refactor:** Clean up code while tests stay green
4. Commit after each green state

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/user-profile-editing

# Make changes, commit frequently
git add .
git commit -m "feat: add user profile form"

# Push branch
git push origin feature/user-profile-editing

# Create PR via GitHub UI

# After PR approval
git checkout main
git pull origin main
```

## Resources

### Documentation

- **Architecture:** [docs/ARCHITECTURE.md](./ARCHITECTURE.md)
- **Testing:** [docs/TESTING.md](./TESTING.md)
- **Development Guidelines:** [CLAUDE.md](../CLAUDE.md)
- **API Docs:** http://localhost:3001/docs (when running)

### Technology Documentation

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [Fastify Documentation](https://www.fastify.io/docs/latest/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [MongoDB Documentation](https://docs.mongodb.com)
- [Nx Documentation](https://nx.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

### Internal Resources

- **Specifications:** `specs/` directory
- **Skill Files:** `.claude/skills/` directory
- **Claude Code Commands:** `.claude/commands/` directory

## Getting Help

### Common Issues

1. **Check documentation first:**
   - README.md
   - docs/ARCHITECTURE.md
   - docs/TESTING.md
   - CLAUDE.md

2. **Search existing issues:**
   - GitHub Issues
   - Slack channels

3. **Ask the team:**
   - Slack #development channel
   - Code review comments
   - Team meetings

### Useful Commands Reference

```bash
# Development
npm run dev                 # Start all apps
npm run dev:web             # Start web only
npm run dev:admin           # Start admin only
npm run dev:api             # Start admin-api only

# Docker
npm run docker:up           # Start all services
npm run docker:down         # Stop all services
npm run docker:logs         # View logs
npm run db:shell            # MongoDB shell

# Testing
npm test                    # Run all tests
npm run test:component      # Component tests
npx nx e2e web-e2e          # E2E tests

# Building
npm run build               # Build all apps
npm run lint                # Lint all code

# Nx
npx nx graph                # Visualize project graph
npx nx affected:test        # Test affected projects
npx nx list                 # List all plugins
```

## Next Steps

After completing this onboarding:

1. **Read the codebase:**
   - Start with `apps/admin-api/src/main.ts`
   - Explore domain value objects in `apps/admin-api/src/domain/`
   - Review route handlers in `apps/admin-api/src/routes/`

2. **Explore the admin app:**
   - Sign up at http://localhost:3002/signup
   - Browse the dashboard
   - Check user profile management

3. **Try the API:**
   - Open http://localhost:3001/docs
   - Use Scalar UI to test endpoints
   - Authenticate and try protected routes

4. **Run the test suites:**
   - `npm test` - See all unit tests
   - `npm run test:component` - See component tests
   - `npx nx e2e admin-e2e` - Watch E2E tests

5. **Pick up your first task:**
   - Check the project board
   - Start with a "good first issue"
   - Follow TDD workflow

**Welcome to the team! 🎉**

---

**Last Updated:** 2026-01-16
**Version:** 1.0
