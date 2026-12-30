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

test('shouldFallbackToRedirect falls back safely without cross-origin redirect loops', () => {
  const blocked = { code: 'auth/popup-blocked' };
  const unsupported = { code: 'auth/operation-not-supported-in-this-environment' };
  const closed = { code: 'auth/popup-closed-by-user' };
  const unauthorized = { code: 'auth/unauthorized-domain' };
  const noOpen = new TypeError('window.open is not a function');

  // Same-origin proxy active: auto-fallback to redirect works reliably
  assert.equal(shouldFallbackToRedirect(blocked, false, true), true);
  assert.equal(shouldFallbackToRedirect(unsupported, false, true), true);

  // Cross-origin authDomain: avoid bouncing into a third-party cookie drop loop
  assert.equal(shouldFallbackToRedirect(blocked, false, false), false);
  assert.equal(shouldFallbackToRedirect(unsupported, false, false), false);

  // Disabled window.open on top-level tab still falls back; embedded frame never does
  assert.equal(shouldFallbackToRedirect(noOpen, false, false), true);
  assert.equal(shouldFallbackToRedirect(noOpen, true, true), false);
  assert.equal(shouldFallbackToRedirect(blocked, true, true), false);
  assert.equal(shouldFallbackToRedirect(closed, false, true), false);
  assert.equal(shouldFallbackToRedirect(unauthorized, false, true), false);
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
  assert.match(
    formatAuthErrorMessage({ code: 'auth/operation-not-allowed' }),
    /Email\/Password/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/invalid-credential' }),
    /Incorrect email or password/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/too-many-requests' }),
    /Too many unsuccessful/i
  );
  assert.match(
    formatAuthErrorMessage({ code: 'auth/invalid-email' }),
    /valid email/i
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
