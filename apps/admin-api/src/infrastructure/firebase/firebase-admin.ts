import { initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';

let app: App | null = null;
let auth: Auth | null = null;

export interface FirebaseAdminConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  emulatorHost?: string;
}

/**
 * Initializes Firebase Admin SDK
 * Uses emulator when emulatorHost is provided
 */
export function initializeFirebaseAdmin(config: FirebaseAdminConfig): Auth {
  if (auth) {
    console.log(
      '[Firebase Admin] Already initialized, returning existing instance',
    );
    return auth;
  }

  const { projectId, clientEmail, privateKey, emulatorHost } = config;

  // Set emulator host BEFORE initializing app
  if (emulatorHost) {
    console.log('[Firebase Admin] Initializing for EMULATOR:', emulatorHost);
    process.env.FIREBASE_AUTH_EMULATOR_HOST = emulatorHost;

    // For emulator, initialize with project ID only (no credentials needed)
    app = initializeApp({
      projectId,
    });
  } else {
    console.log('[Firebase Admin] Initializing for PRODUCTION');
    // For production, use service account credentials
    app = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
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
