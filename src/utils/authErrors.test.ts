import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFirebaseAuthCode,
  isPopupUnavailableError,
  shouldFallbackToRedirect,
  formatAuthErrorMessage,
  resolveRedirectOutcomeMessage,
} from './authErrors';

test('extractFirebaseAuthCode reads code property and parenthesized message strings', () => {
  assert.equal(
    extractFirebaseAuthCode({ code: 'auth/popup-blocked', message: 'blocked' }),
    'auth/popup-blocked'
  );
  assert.equal(
    extractFirebaseAuthCode(new Error('Firebase: Error (auth/popup-blocked).')),
    'auth/popup-blocked'
  );
  assert.equal(
    extractFirebaseAuthCode(new Error('Something else failed')),
    ''
  );
});

test('isPopupUnavailableError detects disabled window.open TypeErrors', () => {
  assert.equal(isPopupUnavailableError(new TypeError('window.open is not a function')), true);
  assert.equal(isPopupUnavailableError(new Error('open is not a function')), true);
  assert.equal(isPopupUnavailableError(new Error('Firebase: Error (auth/popup-blocked).')), false);
});

test('shouldFallbackToRedirect falls back only on top-level popup-blocked or unsupported environments', () => {
  const blocked = { code: 'auth/popup-blocked' };
  const unsupported = { code: 'auth/operation-not-supported-in-this-environment' };
  const closed = { code: 'auth/popup-closed-by-user' };
  const unauthorized = { code: 'auth/unauthorized-domain' };
  const noOpen = new TypeError('window.open is not a function');

  assert.equal(shouldFallbackToRedirect(blocked, false), true);
  assert.equal(shouldFallbackToRedirect(unsupported, false), true);
  assert.equal(shouldFallbackToRedirect(noOpen, false), true);
  assert.equal(shouldFallbackToRedirect(noOpen, true), false);
  assert.equal(shouldFallbackToRedirect(blocked, true), false);
  assert.equal(shouldFallbackToRedirect(closed, false), false);
  assert.equal(shouldFallbackToRedirect(unauthorized, false), false);
});

test('formatAuthErrorMessage produces clear user guidance for common Vercel auth errors', () => {
  assert.match(
    formatAuthErrorMessage(new Error('Firebase: Error (auth/popup-blocked).')),
    /blocked the Google sign-in popup/i
  );
  assert.match(
    formatAuthErrorMessage(new TypeError('window.open is not a function')),
    /Pop-up sign-in is disabled/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/unauthorized-domain' }, 'shivshakti.vercel.app'),
    /shivshakti\.vercel\.app.*Authorized domains/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/popup-closed-by-user' }),
    /window was closed/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/network-request-failed' }),
    /internet connection/i
  );
});

test('resolveRedirectOutcomeMessage detects silent dropped redirect sessions', () => {
  assert.equal(
    resolveRedirectOutcomeMessage({ hasUser: true, hadPendingRedirect: true, error: null }),
    ''
  );
  assert.equal(
    resolveRedirectOutcomeMessage({ hasUser: false, hadPendingRedirect: false, error: null }),
    ''
  );
  assert.match(
    resolveRedirectOutcomeMessage({
      hasUser: false,
      hadPendingRedirect: true,
      error: null,
    }),
    /returned without saving your session/i
  );
  assert.match(
    resolveRedirectOutcomeMessage({
      hasUser: false,
      hadPendingRedirect: true,
      error: { code: 'auth/unauthorized-domain' },
      hostname: 'shiv-shakti-boy-hostel.vercel.app',
    }),
    /shiv-shakti-boy-hostel\.vercel\.app/i
  );
});
