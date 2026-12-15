import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import { initFirebaseAuth, isFirebaseConfigured } from '@luvspot/shared';

interface ReactNativeAuthModule {
  getReactNativePersistence?: (
    storage: typeof AsyncStorage
  ) => FirebaseAuth.Persistence;
}

let initialized = false;

/**
 * Ensures Firebase Auth uses AsyncStorage persistence on iOS & Android
 * and default browser persistence on web.
 */
export function ensureMobileFirebaseInitialized(): void {
  if (initialized || !isFirebaseConfigured()) {
    return;
  }

  initialized = true;

  if (Platform.OS !== 'web') {
    const rnAuth = FirebaseAuth as unknown as ReactNativeAuthModule;
    if (typeof rnAuth.getReactNativePersistence === 'function') {
      initFirebaseAuth(rnAuth.getReactNativePersistence(AsyncStorage));
      return;
    }
  }

  initFirebaseAuth();
}
