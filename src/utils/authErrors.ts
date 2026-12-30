/**
 * Pure helpers for classifying and formatting Firebase Google Sign-In errors,
 * including popup-blocked redirect fallback decisions on external hosting (e.g. Vercel).
 */

export function extractFirebaseAuthCode(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
  ) {
    return (error as { code: string }).code;
  }

  const message = error instanceof Error ? error.message : String(error ?? '');
  const match = message.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1].toLowerCase() : '';
}

export function isPopupUnavailableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /window\.open is not a function|open is not a function/i.test(message);
}

export function shouldFallbackToRedirect(
  error: unknown,
  isEmbeddedFrame: boolean,
  isSameOriginAuthDomain = false
): boolean {
  if (isEmbeddedFrame) return false;
  const code = extractFirebaseAuthCode(error);
  if (isPopupUnavailableError(error)) return true;
  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment'
  ) {
    return isSameOriginAuthDomain;
  }
  return false;
}

export function formatAuthErrorMessage(error: unknown, hostname?: string): string {
  if (isPopupUnavailableError(error)) {
    return 'Pop-up sign-in is disabled in this browser view. Open the site directly in Chrome/Safari or use the redirect sign-in option below.';
  }

  const code = extractFirebaseAuthCode(error);
  const safeHost = (hostname || '').trim();

  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site or use the redirect sign-in option below.';
    case 'auth/popup-closed-by-user':
      return 'The sign-in window was closed before completing login. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please finish or close it and try again.';
    case 'auth/unauthorized-domain':
      return safeHost
        ? `This domain (${safeHost}) is not authorized for Google Sign-In yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        : 'This domain is not authorized for Google Sign-In yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Popup sign-in is not supported in this browser view. Please open the site in Chrome/Safari or use redirect sign-in below.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Password sign-in is not enabled yet. Enable Email/Password in Firebase Console → Authentication → Sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. If you have not created your password login yet, add your account in Firebase Console → Authentication → Users.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful sign-in attempts. Please wait a few minutes or use "Forgot password?" to reset it.';
    default:
      if (error instanceof Error && error.message.trim()) {
        return error.message;
      }
      return 'Sign-in could not be completed. Please try again.';
  }
}

export const REDIRECT_PENDING_KEY = 'ssbh_google_redirect_pending';

export function resolveRedirectOutcomeMessage(params: {
  hasUser: boolean;
  hadPendingRedirect: boolean;
  error: unknown;
  hostname?: string;
}): string {
  if (params.hasUser) return '';
  if (params.error) {
    return formatAuthErrorMessage(params.error, params.hostname);
  }
  if (params.hadPendingRedirect) {
    return 'Google redirect sign-in returned without saving your session (often caused by browser cookie or tracking protection). Please allow pop-ups for this site and use "Sign in with Google", or temporarily allow third-party cookies / disable Shields for firebaseapp.com.';
  }
  return '';
}
