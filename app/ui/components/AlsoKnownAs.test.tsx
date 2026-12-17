import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import it_ from "@/messages/it.json";
import AlsoKnownAs from "./AlsoKnownAs";

// The real catalogues, not the setup's key-echoing mock: the line's wording
// in each locale is what is under test.
vi.mock("next-intl", async () => await vi.importActual("next-intl"));

function renderIn(
  locale: "it" | "en",
  aliases: string | null | undefined
): void {
  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : it_}
    >
      <AlsoKnownAs aliases={aliases} />
    </NextIntlClientProvider>
  );
}

describe("AlsoKnownAs (SPEC-041 T5)", () => {
  it("lists the aliases in Italian, in the order written", () => {
    renderIn("it", "Fireball\nBoule de feu");

    expect(screen.getByTestId("also-known-as")).toHaveTextContent(
      "Noto anche come: Fireball, Boule de feu"
    );
  });

  it("lists the aliases in English", () => {
    renderIn("en", "Fireball\nBoule de feu");

    expect(screen.getByTestId("also-known-as")).toHaveTextContent(
      "Also known as: Fireball, Boule de feu"
    );
  });

  it("shows what search matches: blank lines and repeats are left out", () => {
    renderIn("en", "  Fireball \n\nfireball\nBoule de feu\n");

    expect(screen.getByTestId("also-known-as")).toHaveTextContent(
      "Also known as: Fireball, Boule de feu"
    );
  });

  it.each([null, undefined, "", "\n  \n"])(
    "draws nothing, not an empty label, for %j",
    (aliases) => {
      renderIn("it", aliases);

      expect(screen.queryByTestId("also-known-as")).not.toBeInTheDocument();
      expect(screen.queryByText(/Noto anche come/)).not.toBeInTheDocument();
    }
  );
});
