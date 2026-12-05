import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { mapAuthErrorMessage, sanitizeDisplayName } from '../game/cloudSaveHelpers';

export type CloudSyncStatus = 'guest' | 'syncing' | 'synced' | 'unverified' | 'error';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  cloudStatus: CloudSyncStatus;
  setCloudStatus: (status: CloudSyncStatus) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  reloadUser: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('guest');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setCloudStatus('guest');
      } else if (!nextUser.emailVerified) {
        setCloudStatus('unverified');
      } else {
        setCloudStatus('syncing');
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error));
    }
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = sanitizeDisplayName(displayName, 'Chỉ Huy Pixel');
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user).catch(() => {});
        setUser({ ...cred.user });
      } catch (error) {
        throw new Error(mapAuthErrorMessage(error));
      }
    },
    []
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error));
    }
  }, []);

  const reloadUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setUser({ ...updated });
    if (updated.emailVerified) {
      setCloudStatus('syncing');
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      cloudStatus,
      setCloudStatus,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resendVerification,
      reloadUser,
      logout,
    }),
    [
      user,
      authReady,
      cloudStatus,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resendVerification,
      reloadUser,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside FirebaseProvider');
  return ctx;
}
