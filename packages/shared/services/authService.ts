import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { CoupleRoom, UserPreferences, UserProfile } from '../types/models';
import { getFirebaseAuth, getFirebaseDb } from './firebase';

const USERS_COLLECTION = 'users';
const COUPLES_COLLECTION = 'couples';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  discreetNotifications: true,
  biometricLockEnabled: false,
};

export interface RegisterParams {
  displayName: string;
  email: string;
  password: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

function buildDefaultProfile(
  user: User,
  overrideDisplayName?: string
): UserProfile {
  const email = user.email ?? '';
  const fallbackName = email.includes('@') ? email.split('@')[0] : 'משתמש/ת';
  const displayName =
    overrideDisplayName?.trim() || user.displayName?.trim() || fallbackName;

  return {
    uid: user.uid,
    displayName,
    email,
    coupleId: null,
    pushToken: null,
    preferences: { ...DEFAULT_USER_PREFERENCES },
    createdAt: Date.now(),
  };
}

function normalizeUserProfile(
  uid: string,
  data: Partial<UserProfile>
): UserProfile {
  return {
    uid,
    displayName: data.displayName ?? '',
    email: data.email ?? '',
    coupleId: data.coupleId ?? null,
    pushToken: data.pushToken ?? null,
    preferences: {
      discreetNotifications:
        data.preferences?.discreetNotifications ??
        DEFAULT_USER_PREFERENCES.discreetNotifications,
      biometricLockEnabled:
        data.preferences?.biometricLockEnabled ??
        DEFAULT_USER_PREFERENCES.biometricLockEnabled,
    },
    createdAt: data.createdAt ?? Date.now(),
  };
}

export async function ensureUserProfile(
  user: User,
  overrideDisplayName?: string
): Promise<UserProfile> {
  const db = getFirebaseDb();
  const userRef = doc(db, USERS_COLLECTION, user.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return normalizeUserProfile(
      user.uid,
      snapshot.data() as Partial<UserProfile>
    );
  }

  const profile = buildDefaultProfile(user, overrideDisplayName);
  await setDoc(userRef, profile);
  return profile;
}

export async function registerWithEmail({
  displayName,
  email,
  password,
}: RegisterParams): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  const cleanName = displayName.trim();
  const cleanEmail = email.trim().toLowerCase();

  const credential = await createUserWithEmailAndPassword(
    auth,
    cleanEmail,
    password
  );

  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }

  const profile = buildDefaultProfile(credential.user, cleanName);
  const db = getFirebaseDb();
  await setDoc(doc(db, USERS_COLLECTION, credential.user.uid), profile);

  return profile;
}

export async function signInWithEmail({
  email,
  password,
}: SignInParams): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  const cleanEmail = email.trim().toLowerCase();

  const credential = await signInWithEmailAndPassword(
    auth,
    cleanEmail,
    password
  );

  return ensureUserProfile(credential.user);
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function subscribeToAuthChanges(
  callback: (user: User | null) => void
): Unsubscribe {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const db = getFirebaseDb();
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));

  if (!snapshot.exists()) {
    return null;
  }

  return normalizeUserProfile(uid, snapshot.data() as Partial<UserProfile>);
}

export function subscribeToUserProfile(
  uid: string,
  onProfile: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  const userRef = doc(db, USERS_COLLECTION, uid);

  return onSnapshot(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onProfile(null);
        return;
      }
      onProfile(
        normalizeUserProfile(uid, snapshot.data() as Partial<UserProfile>)
      );
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function updateUserPreferences(
  uid: string,
  preferences: Partial<UserPreferences>
): Promise<void> {
  const db = getFirebaseDb();
  const userRef = doc(db, USERS_COLLECTION, uid);
  const updates: Record<string, boolean> = {};

  if (typeof preferences.discreetNotifications === 'boolean') {
    updates['preferences.discreetNotifications'] =
      preferences.discreetNotifications;
  }

  if (typeof preferences.biometricLockEnabled === 'boolean') {
    updates['preferences.biometricLockEnabled'] =
      preferences.biometricLockEnabled;
  }

  if (Object.keys(updates).length === 0) {
    return;
  }

  await updateDoc(userRef, updates);
}

export async function updateUserCoupleId(
  uid: string,
  coupleId: string | null
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, USERS_COLLECTION, uid), { coupleId });
}

export async function updateUserPushToken(
  uid: string,
  pushToken: string | null
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, USERS_COLLECTION, uid), { pushToken });
}

export async function deleteCurrentUserAccount(
  password?: string
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('לא נמצא משתמש מחובר למחיקה.');
  }

  const usesPasswordProvider = currentUser.providerData.some(
    (provider) => provider.providerId === 'password'
  );

  if (usesPasswordProvider && currentUser.email) {
    if (!password || !password.trim()) {
      throw new Error('יש להזין את הסיסמה הנוכחית כדי לאשר מחיקת חשבון.');
    }
    const credential = EmailAuthProvider.credential(
      currentUser.email,
      password
    );
    await reauthenticateWithCredential(currentUser, credential);
  }

  const db = getFirebaseDb();
  const userRef = doc(db, USERS_COLLECTION, currentUser.uid);

  // Best-effort cleanup of couple room reference and unjoined pending invites
  try {
    const userSnap = await getDoc(userRef);
    const coupleId = userSnap.exists()
      ? ((userSnap.data() as Partial<UserProfile>).coupleId ?? null)
      : null;

    if (coupleId) {
      const coupleRef = doc(db, COUPLES_COLLECTION, coupleId);
      const coupleSnap = await getDoc(coupleRef);
      if (coupleSnap.exists()) {
        const room = coupleSnap.data() as CoupleRoom;
        if (room.partner1Uid === currentUser.uid && !room.partner2Uid) {
          await deleteDoc(coupleRef);
        } else if (room.partner2Uid === currentUser.uid) {
          await updateDoc(coupleRef, {
            partner2Uid: null,
            partner2Name: null,
            status: 'pending',
          });
        }
      }
    }

    const pendingInvitesSnap = await getDocs(
      query(
        collection(db, COUPLES_COLLECTION),
        where('partner1Uid', '==', currentUser.uid),
        where('status', '==', 'pending')
      )
    );
    await Promise.all(
      pendingInvitesSnap.docs.map(async (inviteDoc) => {
        const data = inviteDoc.data() as CoupleRoom;
        if (!data.partner2Uid) {
          await deleteDoc(inviteDoc.ref);
        }
      })
    );
  } catch {
    // Do not block mandatory account deletion if secondary couple cleanup fails
  }

  await deleteDoc(userRef);
  await deleteUser(currentUser);
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'כתובת האימייל אינה תקינה.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'אימייל או סיסמה שגויים. נסו שוב.';
    case 'auth/email-already-in-use':
      return 'כבר קיים חשבון עם כתובת האימייל הזו.';
    case 'auth/weak-password':
      return 'הסיסמה חלשה מדי. בחרו סיסמה בת 6 תווים לפחות.';
    case 'auth/too-many-requests':
      return 'בוצעו יותר מדי ניסיונות. המתינו מעט ונסו שוב.';
    case 'auth/network-request-failed':
      return 'אין חיבור לרשת כרגע. בדקו את האינטרנט ונסו שוב.';
    case 'auth/requires-recent-login':
      return 'מטעמי אבטחה יש להתחבר מחדש לפני ביצוע פעולה זו.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'אירעה שגיאה לא צפויה. נסו שוב.';
  }
}
