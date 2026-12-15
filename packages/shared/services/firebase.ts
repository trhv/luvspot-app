import {
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
  type FirebaseOptions,
} from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  type Auth,
  type Persistence,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

declare const process:
  | { env?: Record<string, string | undefined> }
  | undefined;

const PLACEHOLDER_PREFIX = 'your_';

function readEnv(value: string | undefined): string {
  return (value ?? '').trim();
}

/**
 * Static EXPO_PUBLIC_* property accesses so Expo Metro inlines env vars at build time.
 */
export function getFirebaseConfig(): FirebaseOptions {
  const env = typeof process !== 'undefined' ? process.env : undefined;

  return {
    apiKey: readEnv(env?.EXPO_PUBLIC_FIREBASE_API_KEY),
    authDomain: readEnv(env?.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: readEnv(env?.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: readEnv(env?.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: readEnv(env?.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
    appId: readEnv(env?.EXPO_PUBLIC_FIREBASE_APP_ID),
  };
}

function isValidEnvValue(value: string | undefined): boolean {
  if (!value) return false;
  return !value.toLowerCase().startsWith(PLACEHOLDER_PREFIX);
}

export function isFirebaseConfigured(): boolean {
  const config = getFirebaseConfig();
  return (
    isValidEnvValue(config.apiKey) &&
    isValidEnvValue(config.projectId) &&
    isValidEnvValue(config.appId)
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) {
    return cachedApp;
  }

  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and set EXPO_PUBLIC_FIREBASE_* values.'
    );
  }

  cachedApp = initializeApp(getFirebaseConfig());
  return cachedApp;
}

/**
 * Initializes Firebase Auth with optional platform persistence (e.g. AsyncStorage on React Native).
 * Safe to call multiple times across Fast Refresh cycles.
 */
export function initFirebaseAuth(persistence?: Persistence): Auth {
  if (cachedAuth) {
    return cachedAuth;
  }

  const app = getFirebaseApp();

  if (persistence) {
    try {
      cachedAuth = initializeAuth(app, { persistence });
      return cachedAuth;
    } catch {
      // Auth was already initialized on this FirebaseApp instance (e.g. Fast Refresh)
      cachedAuth = getAuth(app);
      return cachedAuth;
    }
  }

  cachedAuth = getAuth(app);
  return cachedAuth;
}

export function getFirebaseAuth(): Auth {
  return initFirebaseAuth();
}

export function getFirebaseDb(): Firestore {
  if (!cachedDb) {
    cachedDb = getFirestore(getFirebaseApp());
  }
  return cachedDb;
}
