import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';

const authMocks = vi.hoisted(() => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  deleteUser: vi.fn(),
  onAuthStateChanged: vi.fn(),
  credential: vi.fn(),
}));

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}));

const firebaseState = vi.hoisted(() => ({
  auth: { currentUser: null as User | null },
  db: { __mockDb: true },
}));

vi.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: authMocks.credential },
  createUserWithEmailAndPassword: authMocks.createUserWithEmailAndPassword,
  signInWithEmailAndPassword: authMocks.signInWithEmailAndPassword,
  signOut: authMocks.signOut,
  updateProfile: authMocks.updateProfile,
  reauthenticateWithCredential: authMocks.reauthenticateWithCredential,
  deleteUser: authMocks.deleteUser,
  onAuthStateChanged: authMocks.onAuthStateChanged,
}));

vi.mock('firebase/firestore', () => firestoreMocks);

vi.mock('../services/firebase', () => ({
  getFirebaseAuth: () => firebaseState.auth,
  getFirebaseDb: () => firebaseState.db,
}));

import {
  DEFAULT_USER_PREFERENCES,
  deleteCurrentUserAccount,
  ensureUserProfile,
  mapFirebaseAuthError,
  registerWithEmail,
  signInWithEmail,
  updateUserPreferences,
} from '../services/authService';

function createMockUser(overrides: Partial<User> = {}): User {
  return {
    uid: 'user-1',
    email: 'dana@example.com',
    displayName: 'דנה',
    providerData: [{ providerId: 'password' }],
    ...overrides,
  } as unknown as User;
}

describe('authService', () => {
  beforeEach(() => {
    firebaseState.auth.currentUser = null;
    firestoreMocks.doc.mockImplementation((_db, col, id) => ({
      path: `${col}/${id}`,
    }));
    firestoreMocks.collection.mockImplementation((_db, col) => ({ path: col }));
    firestoreMocks.query.mockImplementation((...args) => ({ query: args }));
    firestoreMocks.where.mockImplementation((...args) => ({ where: args }));
  });

  it('registers a user with normalized email, trimmed displayName, and default discreet preferences', async () => {
    const user = createMockUser({ uid: 'u-reg', email: 'maya@example.com', displayName: null });
    authMocks.createUserWithEmailAndPassword.mockResolvedValue({ user });
    authMocks.updateProfile.mockResolvedValue(undefined);
    firestoreMocks.setDoc.mockResolvedValue(undefined);

    const profile = await registerWithEmail({
      displayName: '  מאיה  ',
      email: '  MAYA@Example.com ',
      password: 'password123',
    });

    expect(authMocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      firebaseState.auth,
      'maya@example.com',
      'password123'
    );
    expect(authMocks.updateProfile).toHaveBeenCalledWith(user, {
      displayName: 'מאיה',
    });
    expect(firestoreMocks.setDoc).toHaveBeenCalledWith(
      { path: 'users/u-reg' },
      expect.objectContaining({
        uid: 'u-reg',
        displayName: 'מאיה',
        email: 'maya@example.com',
        coupleId: null,
        pushToken: null,
        preferences: DEFAULT_USER_PREFERENCES,
      })
    );
    expect(profile.preferences.discreetNotifications).toBe(true);
    expect(profile.preferences.biometricLockEnabled).toBe(false);
  });

  it('normalizes existing partial user profiles on sign-in', async () => {
    const user = createMockUser({ uid: 'u-existing', email: 'yoav@example.com' });
    authMocks.signInWithEmailAndPassword.mockResolvedValue({ user });
    firestoreMocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        displayName: 'יואב',
        email: 'yoav@example.com',
        coupleId: 'couple-42',
        preferences: { biometricLockEnabled: true },
      }),
    });

    const profile = await signInWithEmail({
      email: ' YOAV@Example.com ',
      password: 'secret',
    });

    expect(profile).toMatchObject({
      uid: 'u-existing',
      displayName: 'יואב',
      coupleId: 'couple-42',
      pushToken: null,
      preferences: {
        discreetNotifications: true,
        biometricLockEnabled: true,
      },
    });
    expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
  });

  it('creates a profile in ensureUserProfile when none exists yet', async () => {
    const user = createMockUser({
      uid: 'u-new',
      email: 'noa@example.com',
      displayName: null,
    });
    firestoreMocks.getDoc.mockResolvedValue({ exists: () => false });
    firestoreMocks.setDoc.mockResolvedValue(undefined);

    const profile = await ensureUserProfile(user);

    expect(profile.displayName).toBe('noa');
    expect(firestoreMocks.setDoc).toHaveBeenCalledTimes(1);
  });

  it('updates only provided user preferences and skips empty updates', async () => {
    firestoreMocks.updateDoc.mockResolvedValue(undefined);

    await updateUserPreferences('u-1', {});
    expect(firestoreMocks.updateDoc).not.toHaveBeenCalled();

    await updateUserPreferences('u-1', { discreetNotifications: false });
    expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
      { path: 'users/u-1' },
      { 'preferences.discreetNotifications': false }
    );
  });

  describe('deleteCurrentUserAccount', () => {
    it('throws when no user is signed in', async () => {
      await expect(deleteCurrentUserAccount('pw')).rejects.toThrow(
        'לא נמצא משתמש מחובר'
      );
    });

    it('requires password reauthentication for password-provider accounts', async () => {
      firebaseState.auth.currentUser = createMockUser();
      await expect(deleteCurrentUserAccount('   ')).rejects.toThrow(
        'יש להזין את הסיסמה הנוכחית'
      );
      expect(authMocks.deleteUser).not.toHaveBeenCalled();
    });

    it('reauthenticates, cleans up partner2 couple room + pending invites, deletes user doc & auth user', async () => {
      const user = createMockUser({ uid: 'u-partner2', email: 'p2@example.com' });
      firebaseState.auth.currentUser = user;
      authMocks.credential.mockReturnValue({ providerId: 'password' });
      authMocks.reauthenticateWithCredential.mockResolvedValue(undefined);
      authMocks.deleteUser.mockResolvedValue(undefined);
      firestoreMocks.updateDoc.mockResolvedValue(undefined);
      firestoreMocks.deleteDoc.mockResolvedValue(undefined);

      firestoreMocks.getDoc
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({ coupleId: 'couple-1' }),
        })
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({
            partner1Uid: 'u-partner1',
            partner2Uid: 'u-partner2',
            status: 'active',
          }),
        });

      const orphanInviteRef = { path: 'couples/orphan-invite' };
      firestoreMocks.getDocs.mockResolvedValue({
        docs: [
          {
            ref: orphanInviteRef,
            data: () => ({
              partner1Uid: 'u-partner2',
              partner2Uid: null,
              status: 'pending',
            }),
          },
        ],
      });

      await deleteCurrentUserAccount('my-password');

      expect(authMocks.credential).toHaveBeenCalledWith(
        'p2@example.com',
        'my-password'
      );
      expect(authMocks.reauthenticateWithCredential).toHaveBeenCalledTimes(1);
      expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
        { path: 'couples/couple-1' },
        { partner2Uid: null, partner2Name: null, status: 'pending' }
      );
      expect(firestoreMocks.deleteDoc).toHaveBeenCalledWith(orphanInviteRef);
      expect(firestoreMocks.deleteDoc).toHaveBeenCalledWith({
        path: 'users/u-partner2',
      });
      expect(authMocks.deleteUser).toHaveBeenCalledWith(user);
    });
  });

  it('maps Firebase auth error codes to Hebrew user-friendly messages', () => {
    expect(mapFirebaseAuthError({ code: 'auth/invalid-email' })).toContain(
      'אינה תקינה'
    );
    expect(mapFirebaseAuthError({ code: 'auth/wrong-password' })).toContain(
      'שגויים'
    );
    expect(mapFirebaseAuthError({ code: 'auth/email-already-in-use' })).toContain(
      'כבר קיים חשבון'
    );
    expect(mapFirebaseAuthError({ code: 'auth/weak-password' })).toContain(
      'חלשה מדי'
    );
    expect(mapFirebaseAuthError({ code: 'auth/too-many-requests' })).toContain(
      'יותר מדי ניסיונות'
    );
    expect(
      mapFirebaseAuthError({ code: 'auth/network-request-failed' })
    ).toContain('חיבור לרשת');
    expect(
      mapFirebaseAuthError({ code: 'auth/requires-recent-login' })
    ).toContain('להתחבר מחדש');
    expect(mapFirebaseAuthError(new Error('שגיאה מותאמת'))).toBe('שגיאה מותאמת');
    expect(mapFirebaseAuthError('unknown')).toContain('לא צפויה');
  });
});
