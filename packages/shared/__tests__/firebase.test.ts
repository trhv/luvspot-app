import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getFirebaseConfig,
  isFirebaseConfigured,
} from '../services/firebase';

const ENV_KEYS = [
  'EXPO_PUBLIC_FIREBASE_API_KEY',
  'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'EXPO_PUBLIC_FIREBASE_APP_ID',
] as const;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('firebase config helpers', () => {
  it('returns false when required env vars are missing', () => {
    for (const key of ENV_KEYS) {
      vi.stubEnv(key, '');
    }
    expect(isFirebaseConfigured()).toBe(false);
  });

  it('rejects .env.example placeholder values starting with your_', () => {
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_API_KEY', 'your_api_key_here');
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'luvspot-prod');
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_APP_ID', '1:123:web:abc');

    expect(isFirebaseConfigured()).toBe(false);
  });

  it('accepts valid trimmed configuration values', () => {
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_API_KEY', '  AIzaRealKey123  ');
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', 'luvspot.firebaseapp.com');
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'luvspot-prod');
    vi.stubEnv(
      'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
      'luvspot-prod.firebasestorage.app'
    );
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', '987654321');
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_APP_ID', '1:987654321:web:abcdef');

    expect(isFirebaseConfigured()).toBe(true);
    expect(getFirebaseConfig()).toEqual({
      apiKey: 'AIzaRealKey123',
      authDomain: 'luvspot.firebaseapp.com',
      projectId: 'luvspot-prod',
      storageBucket: 'luvspot-prod.firebasestorage.app',
      messagingSenderId: '987654321',
      appId: '1:987654321:web:abcdef',
    });
  });
});
