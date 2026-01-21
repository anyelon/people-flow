import { initializeApp, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';

let app: App | null = null;
let auth: Auth | null = null;

export interface FirebaseAdminConfig {
  projectId: string;
  useEmulator: boolean;
  emulatorAuthHost?: string;
  emulatorFirestoreHost?: string;
}

/**
 * Initializes Firebase Admin SDK
 *
 * For LOCAL/CI environments:
 * - Uses Firebase Emulator (no authentication needed)
 * - Sets FIREBASE_AUTH_EMULATOR_HOST and FIRESTORE_EMULATOR_HOST
 *
 * For DEV/PROD environments:
 * - Uses Application Default Credentials (ADC)
 * - No secrets needed - authenticates automatically via cloud environment
 * - Requires GOOGLE_APPLICATION_CREDENTIALS env var or cloud environment
 */
export function initializeFirebaseAdmin(config: FirebaseAdminConfig): Auth {
  if (auth) {
    console.log(
      '[Firebase Admin] Already initialized, returning existing instance',
    );
    return auth;
  }

  const { projectId, useEmulator, emulatorAuthHost, emulatorFirestoreHost } =
    config;

  // Set emulator hosts BEFORE initializing app
  if (useEmulator) {
    console.log(
      `[Firebase Admin] Initializing for EMULATOR: Auth=${emulatorAuthHost}, Firestore=${emulatorFirestoreHost}`,
    );
    if (emulatorAuthHost) {
      process.env.FIREBASE_AUTH_EMULATOR_HOST = emulatorAuthHost;
    }
    if (emulatorFirestoreHost) {
      process.env.FIRESTORE_EMULATOR_HOST = emulatorFirestoreHost;
    }

    // For emulator, initialize with project ID only (no credentials needed)
    app = initializeApp({
      projectId,
    });
  } else {
    console.log(
      '[Firebase Admin] Initializing for PRODUCTION with Application Default Credentials (ADC)',
    );
    // For production, use Application Default Credentials
    // ADC automatically finds credentials from:
    // - GOOGLE_APPLICATION_CREDENTIALS environment variable
    // - Cloud environment (GCE, Cloud Run, etc.)
    app = initializeApp({
      projectId,
    });
  }

  auth = getAuth(app);
  console.log('[Firebase Admin] Initialization complete');

  return auth;
}

/**
 * Gets the initialized Auth instance
 * Throws error if not initialized
 */
export function getFirebaseAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Firebase Admin not initialized. Call initializeFirebaseAdmin() first.',
    );
  }
  return auth;
}

/**
 * Creates a session cookie from an ID token
 * Session cookie is used for server-side authentication
 *
 * @param idToken - Firebase ID token from client
 * @param expiresIn - Session duration in milliseconds (default: 24 hours)
 * @returns Session cookie string
 */
export async function createSessionCookie(
  idToken: string,
  expiresIn: number = 60 * 60 * 24 * 1000, // 24 hours in milliseconds
): Promise<string> {
  const auth = getFirebaseAuth();
  return await auth.createSessionCookie(idToken, { expiresIn });
}

/**
 * Verifies a session cookie and returns decoded claims
 *
 * @param sessionCookie - Session cookie from request
 * @param checkRevoked - Whether to check if token is revoked (default: true)
 * @returns Decoded session cookie claims including uid
 */
export async function verifySessionCookie(
  sessionCookie: string,
  checkRevoked = true,
): Promise<{ uid: string; email?: string }> {
  const auth = getFirebaseAuth();
  const decodedClaims = await auth.verifySessionCookie(
    sessionCookie,
    checkRevoked,
  );
  return {
    uid: decodedClaims.uid,
    email: decodedClaims.email,
  };
}

/**
 * Revokes all refresh tokens for a user
 * Used during sign-out to invalidate all sessions
 *
 * @param uid - Firebase user ID
 */
export async function revokeRefreshTokens(uid: string): Promise<void> {
  const auth = getFirebaseAuth();
  await auth.revokeRefreshTokens(uid);
}
