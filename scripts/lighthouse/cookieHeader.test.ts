import { describe, expect, it } from "vitest";
import { cookieHeader, type StorageState } from "./cookieHeader";

function stateWith(
  ...cookies: { name: string; value: string }[]
): StorageState {
  return {
    cookies: cookies.map((cookie) => ({ ...cookie, domain: "localhost" })),
  };
}

describe("cookieHeader (SPEC-034)", () => {
  it("joins every cookie of the storage state into one Cookie header", () => {
    const state = stateWith(
      { name: "authjs.session-token", value: "jwt-value" },
      { name: "NEXT_LOCALE", value: "it" }
    );

    expect(cookieHeader(state)).toBe(
      "authjs.session-token=jwt-value; NEXT_LOCALE=it"
    );
  });

  it("accepts the __Secure- session cookie Auth.js sets over https", () => {
    const state = stateWith({
      name: "__Secure-authjs.session-token",
      value: "jwt-value",
    });

    expect(cookieHeader(state)).toBe("__Secure-authjs.session-token=jwt-value");
  });

  it("accepts a session cookie Auth.js split into chunks", () => {
    const state = stateWith(
      { name: "authjs.session-token.0", value: "first" },
      { name: "authjs.session-token.1", value: "second" }
    );

    expect(cookieHeader(state)).toBe(
      "authjs.session-token.0=first; authjs.session-token.1=second"
    );
  });

  it("throws when the storage state holds no Auth.js session cookie", () => {
    const state = stateWith(
      { name: "authjs.csrf-token", value: "csrf" },
      { name: "authjs.callback-url", value: "http://localhost:3000" }
    );

    expect(() => cookieHeader(state)).toThrow(/session cookie/);
  });

  it("throws on a session cookie with an empty value", () => {
    const state = stateWith({ name: "authjs.session-token", value: "" });

    expect(() => cookieHeader(state)).toThrow(/session cookie/);
  });
});
