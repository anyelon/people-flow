# Firebase Emulator Setup Guide

## Recommended: Using npm (firebase-tools)

Firebase Emulator is best run with npm for local development due to faster startup and better IDE integration.

## Installation

### 1. Install Firebase Tools

**Global (recommended for development):**
```bash
npm install -g firebase-tools
```

**Local (project-specific):**
```bash
npm install --save-dev firebase-tools
```

### 2. Login to Firebase (one-time)

```bash
firebase login
```

### 3. Initialize Firebase (if not done)

```bash
firebase init

# Select:
# - Emulators
# - Authentication
# - Functions (if needed)
# - Firestore (if needed)
```

## Running Emulators

### Start All Emulators
```bash
firebase emulators:start
```

### Start Specific Emulators
```bash
# Auth only
firebase emulators:start --only auth

# Auth + Firestore
firebase emulators:start --only auth,firestore

# With data import
firebase emulators:start --import=./firebase-data
```

### Background Mode
```bash
# Start in background
firebase emulators:start &

# Stop
firebase emulators:stop
```

## Configuration

### firebase.json

Create `firebase.json` in project root:

```json
{
  "emulators": {
    "auth": {
      "port": 9099,
      "host": "localhost"
    },
    "ui": {
      "enabled": true,
      "port": 4000
    },
    "singleProjectMode": true
  }
}
```

### Environment Variables

**apps/admin-api/.env.local:**
```bash
# Use Firebase Emulator for local development
FIREBASE_AUTH_EMULATOR_HOST=localhost:9099
FIREBASE_PROJECT_ID=demo-project
FIREBASE_CLIENT_EMAIL=test@demo-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

**apps/web/.env.local:**
```bash
NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://localhost:9099
```

## npm Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "firebase:start": "firebase emulators:start",
    "firebase:auth": "firebase emulators:start --only auth",
    "firebase:ui": "open http://localhost:4000",
    "firebase:export": "firebase emulators:export ./firebase-data",
    "firebase:import": "firebase emulators:start --import=./firebase-data"
  }
}
```

## Usage

### Start Development

```bash
# Terminal 1: Start Firebase Emulator
npm run firebase:auth

# Terminal 2: Start MongoDB
npm run db:up

# Terminal 3: Start apps
npm run dev
```

### Access Emulator UI

```bash
# Open browser to:
http://localhost:4000

# Features:
# - View created users
# - Manually create test users
# - Clear all data
# - View auth tokens
```

## Testing with Emulator

### Admin API Connection

```typescript
// apps/admin-api/src/infrastructure/firebase/firebase-admin.ts

export function initializeFirebaseAdmin(config: FirebaseAdminConfig): Auth {
  const app = initializeApp({
    credential: cert({
      projectId: config.projectId,
      clientEmail: config.clientEmail,
      privateKey: config.privateKey,
    }),
  });

  const auth = getAuth(app);

  // Use emulator if configured
  if (config.emulatorHost) {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = config.emulatorHost;
    console.log(`🔥 Using Firebase Auth Emulator: ${config.emulatorHost}`);
  }

  return auth;
}
```

### Frontend Connection

```typescript
// apps/web/src/lib/firebase/firebase-client.ts

import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Connect to emulator in development
if (process.env.NODE_ENV === 'development') {
  const emulatorUrl = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;
  if (emulatorUrl) {
    connectAuthEmulator(auth, emulatorUrl);
    console.log('🔥 Connected to Firebase Auth Emulator');
  }
}
```

## Data Persistence

### Export Data
```bash
# Export current emulator data
firebase emulators:export ./firebase-data

# Creates:
# firebase-data/
#   auth_export/
#     accounts.json
#     config.json
```

### Import Data
```bash
# Start with previously exported data
firebase emulators:start --import=./firebase-data

# Start and auto-export on shutdown
firebase emulators:start --import=./firebase-data --export-on-exit
```

## Troubleshooting

### Port Already in Use
```bash
# Error: Port 9099 is already in use

# Find and kill process
lsof -ti:9099 | xargs kill -9

# Or use different port
firebase emulators:start --only auth --port=9098
```

### Emulator Won't Start
```bash
# Clear cache
firebase emulators:clear

# Update Firebase tools
npm update -g firebase-tools

# Check Java version (required for some emulators)
java -version
```

### Connection Issues
```bash
# Verify emulator is running
curl http://localhost:9099

# Check environment variables
echo $FIREBASE_AUTH_EMULATOR_HOST

# Restart emulator
firebase emulators:stop
firebase emulators:start --only auth
```

## vs Docker Container

### Why npm is Better for Firebase Emulator

| Feature | npm | Docker |
|---------|-----|--------|
| Startup Speed | ⚡ 2-3s | 🐢 10-20s |
| Resource Usage | 100-200 MB | 300-500 MB |
| IDE Integration | ✅ Easy | ⚠️ Complex |
| Debugging | ✅ Native | ⚠️ Container |
| Updates | ✅ Simple | ⚠️ Rebuild |

**Recommendation:** Use npm for Firebase Emulator, Docker for MongoDB.

## CI/CD Usage

For CI/CD, you might want Docker for consistency:

```yaml
# .github/workflows/test.yml
- name: Start Firebase Emulator
  run: |
    npm install -g firebase-tools
    firebase emulators:start --only auth &
    sleep 10
```

Or use official GitHub Action:
```yaml
- uses: w9jds/firebase-action@master
  with:
    args: emulators:start --only auth
```

## Production vs Development

**Development (Emulator):**
- ✅ No billing
- ✅ Fast iteration
- ✅ Offline development
- ✅ Test data without affecting production

**Production (Real Firebase):**
- Environment variables point to real Firebase project
- Remove FIREBASE_AUTH_EMULATOR_HOST
- Use production credentials
- Firebase handles all auth infrastructure

## Quick Reference

```bash
# Start auth emulator
firebase emulators:start --only auth

# Access UI
open http://localhost:4000

# Export data
firebase emulators:export ./firebase-data

# Import data
firebase emulators:start --import=./firebase-data

# Clear all data
firebase emulators:clear

# Update tools
npm update -g firebase-tools
```

## Resources

- [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite)
- [Auth Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth)
- [firebase-tools npm](https://www.npmjs.com/package/firebase-tools)
