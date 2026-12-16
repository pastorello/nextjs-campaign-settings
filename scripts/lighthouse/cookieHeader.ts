/**
 * SPEC-034: turns the storage state `login.ts` writes after signing in into
 * the `Cookie` header Lighthouse sends with `extraHeaders`.
 *
 * Pure on purpose: the one way this goes wrong silently is a sign-in that
 * "worked" without leaving an Auth.js session cookie, and then every audit
 * would run against the login page. Throwing here stops the run before any
 * audit starts; `checkFinalUrls.ts` is the second guard, after the audits.
 */

/** The part of Playwright's `storageState()` this needs. */
export interface StorageState {
  cookies: readonly { name: string; value: string; domain?: string }[];
}

/**
 * Auth.js v5's session cookie: `authjs.session-token` over http,
 * `__Secure-authjs.session-token` over https, either one split into
 * `.0`, `.1`, … chunks when the JWT outgrows one cookie.
 */
const SESSION_COOKIE = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

export function cookieHeader(state: StorageState): string {
  const hasSession = state.cookies.some(
    (cookie) => SESSION_COOKIE.test(cookie.name) && cookie.value !== ""
  );
  if (!hasSession) {
    throw new Error(
      "No Auth.js session cookie in the storage state: the sign-in did not " +
        "produce a session, so every audit would measure the login page."
    );
  }
  return state.cookies
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
}
