# Firebase Emulator Setup

## Quick Start

Start all services for local development:

```bash
# 1. Start MongoDB
npm run db:up

# 2. Start Firebase Auth Emulator (in separate terminal)
npx firebase emulators:start --only auth

# 3. Start admin-api (in separate terminal)
npx nx run @my-workspace/admin-api:dev
```

## Firebase Emulator

The Firebase Auth Emulator runs on:
- **Auth API**: http://localhost:9099
- **Emulator UI**: http://localhost:4000

### Configuration

The admin-api automatically detects the emulator when `FIREBASE_EMULATOR_HOST` is set in `.env`:

```env
FIREBASE_EMULATOR_HOST=localhost:9099
```

When using the emulator:
- ✅ No service account credentials needed
- ✅ No private key required
- ✅ Full Firebase Auth functionality
- ✅ UI for managing test users

### Production

For production deployment, provide real Firebase service account credentials:

```env
# Remove or comment out FIREBASE_EMULATOR_HOST
# FIREBASE_EMULATOR_HOST=localhost:9099

# Add real credentials
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

## Install Firebase Tools (if not installed)

```bash
npm install -D firebase-tools
```

Or use it directly with npx (no installation needed):

```bash
npx firebase emulators:start --only auth
```

## Troubleshooting

### Admin-API won't start
- Make sure MongoDB is running: `npm run db:up`
- Make sure Firebase Emulator is running
- Check `.env` has `FIREBASE_EMULATOR_HOST=localhost:9099`

### Firebase Emulator won't start
- Check port 9099 is not in use: `lsof -i :9099`
- Check firebase.json exists in project root
- Try: `npx firebase emulators:start --only auth`

### Can't connect to Firebase
- Verify emulator is running: http://localhost:4000
- Check environment variable is set correctly
- Restart admin-api after starting emulator
