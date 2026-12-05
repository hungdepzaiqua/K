import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { PlayerProgress } from './rules';
import {
  hydrateProgressFromCloud,
  sanitizeDisplayName,
  sanitizeProgressForCloud,
} from './cloudSaveHelpers';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function ensureUserProfile(
  user: User,
  preferredName?: string
): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const emailPrefix = user.email ? user.email.split('@')[0] : '';
  const displayName = sanitizeDisplayName(
    preferredName || user.displayName || emailPrefix,
    'Chỉ Huy Pixel'
  );
  const email = user.email ? user.email.slice(0, 160) : undefined;
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, {
        displayName,
        ...(email ? { email } : {}),
        ...(photoURL ? { photoURL } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function loadCloudSave(
  uid: string,
  fallback: PlayerProgress
): Promise<{ exists: boolean; progress: PlayerProgress }> {
  const path = `saves/${uid}`;
  const ref = doc(db, 'saves', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { exists: false, progress: fallback };
    }
    return {
      exists: true,
      progress: hydrateProgressFromCloud(snap.data() as Record<string, unknown>, fallback),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveProgressToCloud(
  uid: string,
  progress: PlayerProgress,
  knownExists: boolean
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return;
  }
  const path = `saves/${uid}`;
  const ref = doc(db, 'saves', uid);
  const payload = sanitizeProgressForCloud(progress, uid);

  let exists = knownExists;
  if (!exists) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const { ownerId: _ignoredOwner, ...mutableFields } = payload;
    try {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}
