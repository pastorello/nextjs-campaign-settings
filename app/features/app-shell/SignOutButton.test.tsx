import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

const { calls } = vi.hoisted(() => ({ calls: [] as string[] }));
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      delete: (name: string) => calls.push(`delete ${name}`),
    }),
}));
vi.mock("@/auth", () => ({
  signOut: () => {
    calls.push("signOut");
    return Promise.resolve();
  },
}));

import SignOutButton from "./SignOutButton";

describe("SignOutButton", () => {
  // SPEC-045: before, because signing out redirects by throwing.
  it("ends a preview before it signs out", async () => {
    const form = SignOutButton() as ReactElement<{
      action: () => Promise<void>;
    }>;

    await form.props.action();

    expect(calls).toEqual(["delete campaign-preview", "signOut"]);
  });
});
