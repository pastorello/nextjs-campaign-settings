import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HeritageCardView from "./HeritageCardView";
import StatBlockView from "./StatBlockView";

// vitest.setup.ts's next-intl mock returns each key as its own text.

describe("Daggerheart frames: other names (SPEC-041 T5)", () => {
  it("a stat block draws the aliases under its name", () => {
    render(
      <StatBlockView
        name="Lantern Hook"
        headerLine="Tier 2"
        image={null}
        imageAlt="Lantern Hook"
        aliases="Lamp Hook"
        testId="block"
      >
        <p>Body</p>
      </StatBlockView>
    );

    const article = screen.getByRole("article", { name: "Lantern Hook" });
    expect(within(article).getByTestId("also-known-as")).toBeInTheDocument();
  });

  it("a heritage card draws the aliases under its name", () => {
    render(
      <HeritageCardView
        name="Ashborn"
        image={null}
        imageAlt="Ashborn"
        features={[]}
        aliases="Cinderkin"
        testId="card"
      />
    );

    const article = screen.getByRole("article", { name: "Ashborn" });
    expect(within(article).getByTestId("also-known-as")).toBeInTheDocument();
  });

  it("neither draws a line without aliases", () => {
    render(
      <>
        <StatBlockView
          name="Lantern Hook"
          headerLine="Tier 2"
          image={null}
          imageAlt="Lantern Hook"
          testId="block"
        >
          <p>Body</p>
        </StatBlockView>
        <HeritageCardView
          name="Ashborn"
          image={null}
          imageAlt="Ashborn"
          features={[]}
          aliases={null}
          testId="card"
        />
      </>
    );

    expect(screen.queryByTestId("also-known-as")).not.toBeInTheDocument();
  });
});
