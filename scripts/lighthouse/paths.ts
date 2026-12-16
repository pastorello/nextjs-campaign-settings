/**
 * Shared by `login.ts` (writes) and `lighthouserc.js` (reads, by the same
 * literal path — keep them in step). Outside the tracked tree: `.gitignore`
 * lists `/.lighthouse-auth/`.
 */
export const COOKIE_HEADER_FILE = ".lighthouse-auth/cookie-header.txt";

export function lighthouseBaseUrl(): string {
  return (process.env.LIGHTHOUSE_BASE_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}
