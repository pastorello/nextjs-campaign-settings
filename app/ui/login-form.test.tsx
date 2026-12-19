import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/actions/authenticate", () => ({
  authenticate: vi.fn(() => Promise.resolve("Invalid credentials.")),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props} />
  ),
}));

import LoginForm from "./login-form";

describe("LoginForm", () => {
  // SPEC-022 T4: the way to ask for a DM account starts here.
  it("links to the DM sign-up", () => {
    render(<LoginForm />);

    expect(screen.getByRole("link", { name: "signUpLink" })).toHaveAttribute(
      "href",
      "/signup"
    );
  });

  it("sends the sign-in on to the default system's dashboard", () => {
    const { container } = render(<LoginForm />);

    expect(container.querySelector('input[name="redirectTo"]')).toHaveAttribute(
      "value",
      "/dashboard/dnd5e"
    );
  });

  // D9 (SPEC-044 T16): the live region is there before the error lands in
  // it, so a screen reader announces the failed sign-in.
  it("announces the sign-in error in a live region", async () => {
    const { container } = render(<LoginForm />);
    const alert = screen.getByRole("alert");
    expect(alert).toBeEmptyDOMElement();

    for (const [name, value] of [
      ["email", "dm@example.com"],
      ["password", "secret1"],
    ] as const) {
      const input = container.querySelector(`input[name="${name}"]`);
      if (input) fireEvent.change(input, { target: { value } });
    }
    fireEvent.click(screen.getByRole("button", { name: /submit/ }));

    expect(await screen.findByText("Invalid credentials.")).toBeVisible();
    expect(alert).toHaveTextContent("Invalid credentials.");
  });
});
