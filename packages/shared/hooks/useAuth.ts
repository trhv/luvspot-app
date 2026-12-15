import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import type { UserPreferences, UserProfile } from '../types/models';
import {
  deleteCurrentUserAccount,
  ensureUserProfile,
  getUserProfile,
  mapFirebaseAuthError,
  registerWithEmail,
  signInWithEmail,
  signOutUser,
  subscribeToAuthChanges,
  subscribeToUserProfile,
  updateUserCoupleId,
  updateUserPreferences,
  updateUserPushToken,
} from '../services/authService';
import { unpairFromCouple } from '../services/coupleService';
import { isFirebaseConfigured } from '../services/firebase';

export interface AuthContextValue {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isLoading: boolean;
  isConfigured: boolean;
  error: string | null;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  register: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  updatePreferences: (partial: Partial<UserPreferences>) => Promise<void>;
  setCoupleId: (coupleId: string | null) => Promise<void>;
  setPushToken: (pushToken: string | null) => Promise<void>;
  unpair: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const configured = isFirebaseConfigured();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    let unsubscribeProfile: (() => void) | null = null;
    let isMounted = true;

    const unsubscribeAuth = subscribeToAuthChanges((user) => {
      if (!isMounted) return;

      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);

      if (!user) {
        setUserProfile(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      // Ensure Firestore profile exists (covers accounts created outside the app)
      void ensureUserProfile(user).catch((err) => {
        if (isMounted) {
          setError(mapFirebaseAuthError(err));
        }
      });

      unsubscribeProfile = subscribeToUserProfile(
        user.uid,
        (profile) => {
          if (!isMounted) return;
          setUserProfile(profile);
          setIsLoading(false);
        },
        (err) => {
          if (!isMounted) return;
          setError(mapFirebaseAuthError(err));
          setIsLoading(false);
        }
      );
    });

    return () => {
      isMounted = false;
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, [configured]);

  const clearError = useCallback(() => setError(null), []);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const profile = await signInWithEmail({ email, password });
      setUserProfile(profile);
      return profile;
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const register = useCallback(
    async (displayName: string, email: string, password: string) => {
      setError(null);
      try {
        const profile = await registerWithEmail({
          displayName,
          email,
          password,
        });
        setUserProfile(profile);
        return profile;
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setError(message);
        throw new Error(message);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setError(null);
    if (firebaseUser) {
      try {
        await updateUserPushToken(firebaseUser.uid, null);
      } catch {
        // Best-effort token cleanup before sign-out
      }
    }
    await signOutUser();
    setUserProfile(null);
    setFirebaseUser(null);
  }, [firebaseUser]);

  const deleteAccount = useCallback(async (password?: string) => {
    setError(null);
    try {
      await deleteCurrentUserAccount(password);
      setUserProfile(null);
      setFirebaseUser(null);
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const updatePreferences = useCallback(
    async (partial: Partial<UserPreferences>) => {
      if (!firebaseUser) return;
      await updateUserPreferences(firebaseUser.uid, partial);
    },
    [firebaseUser]
  );

  const setCoupleId = useCallback(
    async (coupleId: string | null) => {
      if (!firebaseUser) return;
      await updateUserCoupleId(firebaseUser.uid, coupleId);
    },
    [firebaseUser]
  );

  const setPushToken = useCallback(
    async (pushToken: string | null) => {
      if (!firebaseUser) return;
      await updateUserPushToken(firebaseUser.uid, pushToken);
    },
    [firebaseUser]
  );

  const unpair = useCallback(async () => {
    if (!firebaseUser) return;
    await unpairFromCouple(firebaseUser.uid);
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const profile = await getUserProfile(firebaseUser.uid);
    setUserProfile(profile);
  }, [firebaseUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      userProfile,
      isLoading,
      isConfigured: configured,
      error,
      clearError,
      signIn,
      register,
      signOut,
      deleteAccount,
      updatePreferences,
      setCoupleId,
      setPushToken,
      unpair,
      refreshProfile,
    }),
    [
      firebaseUser,
      userProfile,
      isLoading,
      configured,
      error,
      clearError,
      signIn,
      register,
      signOut,
      deleteAccount,
      updatePreferences,
      setCoupleId,
      setPushToken,
      unpair,
      refreshProfile,
    ]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
