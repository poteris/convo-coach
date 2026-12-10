/**
 * DUMMY AUTH. Not for production.
 *
 * Accepts one hard-coded account and records a flag in localStorage. Nothing is
 * checked on the server, so anyone can set the flag. Replace with real sign-in
 * (SSO and email/password, as in the design) before launch.
 */

export const DUMMY_CREDENTIALS = {
  email: 'admin@pcs-demo.test',
  password: 'demo1234',
} as const;

const SESSION_KEY = 'repcoach-dummy-session';

export function dummyLogin(email: string, password: string): boolean {
  const ok =
    email.trim().toLowerCase() === DUMMY_CREDENTIALS.email &&
    password === DUMMY_CREDENTIALS.password;
  if (ok && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify({ email: DUMMY_CREDENTIALS.email, at: Date.now() }));
    } catch (error) {
      console.error('Could not store dummy session:', error);
    }
  }
  return ok;
}

export function dummyLogout(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export function isDummySignedIn(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SESSION_KEY) !== null;
  } catch {
    return false;
  }
}
