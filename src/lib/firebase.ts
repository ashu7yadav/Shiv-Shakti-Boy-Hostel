import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { REDIRECT_PENDING_KEY, shouldFallbackToRedirect } from '../utils/authErrors';

const resolvedAuthDomain =
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || firebaseConfig.authDomain;

const app = initializeApp({
  ...firebaseConfig,
  authDomain: resolvedAuthDomain,
});

// CRITICAL: pass explicit firestoreDatabaseId from firebase-applet-config.json
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Ensure sessions persist across tabs/reloads (started immediately; never awaited before signInWithPopup)
const persistenceReady =
  typeof window !== 'undefined'
    ? setPersistence(auth, browserLocalPersistence).catch(() => undefined)
    : Promise.resolve();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ashutosh7yadav@gmail.com';

function isInEmbeddedFrame(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

function isSameOriginAuthDomain(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase() === resolvedAuthDomain.toLowerCase();
}

function markPendingRedirect(): void {
  try {
    window.sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function readAndClearPendingRedirect(): boolean {
  try {
    const flag = window.sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
    window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    return flag;
  } catch {
    return false;
  }
}

export async function signInWithGoogle(): Promise<'signed-in' | 'redirecting'> {
  const popupUnavailable =
    typeof window !== 'undefined' && typeof window.open !== 'function';
  if (popupUnavailable) {
    if (!isInEmbeddedFrame()) {
      await persistenceReady;
      markPendingRedirect();
      await signInWithRedirect(auth, googleProvider);
      return 'redirecting';
    }
    throw new TypeError('window.open is not a function');
  }

  try {
    // CRITICAL: do NOT await anything before signInWithPopup, or browsers block the popup gesture
    await signInWithPopup(auth, googleProvider);
    readAndClearPendingRedirect();
    return 'signed-in';
  } catch (error) {
    if (shouldFallbackToRedirect(error, isInEmbeddedFrame(), isSameOriginAuthDomain())) {
      await persistenceReady;
      markPendingRedirect();
      await signInWithRedirect(auth, googleProvider);
      return 'redirecting';
    }
    throw error;
  }
}

export async function signInWithGoogleRedirect(): Promise<void> {
  await persistenceReady;
  markPendingRedirect();
  await signInWithRedirect(auth, googleProvider);
}

export async function signInWithAdminPassword(
  email: string,
  password: string
): Promise<User> {
  await persistenceReady;
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  readAndClearPendingRedirect();
  return credential.user;
}

export async function sendAdminPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function sendVerificationToCurrentUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in first.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function refreshCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export interface RedirectCheckResult {
  user: User | null;
  error: unknown | null;
  hadPendingRedirect: boolean;
}

let pendingRedirectPromise: Promise<RedirectCheckResult> | null = null;

export function consumeGoogleRedirectResult(): Promise<RedirectCheckResult> {
  if (!pendingRedirectPromise) {
    pendingRedirectPromise = (async () => {
      await persistenceReady;
      const hadPendingRedirect = readAndClearPendingRedirect();
      try {
        const credential = await getRedirectResult(auth);
        return {
          user: credential?.user ?? null,
          error: null,
          hadPendingRedirect,
        };
      } catch (error) {
        return {
          user: null,
          error,
          hadPendingRedirect,
        };
      }
    })();
  }
  return pendingRedirectPromise;
}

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

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'settings', 'main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function uploadMediaFile(
  file: File,
  folder: 'hostel-images' | 'hostel-videos' | 'hostel-branding',
  onProgress?: (percent: number) => void
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to the Admin Dashboard before uploading files.');
  }

  const idToken = await user.getIdToken();

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    // Append folder BEFORE file so multer.diskStorage sees req.body.folder reliably
    formData.append('folder', folder);
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let payload: { url?: string; error?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.url) {
        if (onProgress) onProgress(100);
        resolve(payload.url);
        return;
      }

      reject(new Error(payload.error || `Upload failed (HTTP ${xhr.status}).`));
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file. Please try again.'));
    };

    xhr.onabort = () => {
      reject(new Error('Upload was cancelled.'));
    };

    xhr.send(formData);
  });
}

export async function deleteUploadedMediaFile(url: string): Promise<void> {
  if (!url || !url.startsWith('/api/media/')) return;
  const user = auth.currentUser;
  if (!user) return;

  try {
    const idToken = await user.getIdToken();
    await fetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
  } catch {
    // Best-effort cleanup; ignore network errors or already-removed files
  }
}
