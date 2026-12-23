import "server-only";

import { createHash } from "node:crypto";

/**
 * What a session token remembers of the password it was opened with (TD-181):
 * enough to notice that the stored hash has changed since, and nothing to
 * sign in with. It is a digest of the bcrypt hash, never of the password.
 */
export default function passwordFingerprint(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}
