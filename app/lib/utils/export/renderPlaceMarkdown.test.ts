import { describe, expect, it } from "vitest";

import renderPlaceMarkdown from "./renderPlaceMarkdown";

const t = (key: string) => key;

describe("renderPlaceMarkdown (SPEC-033 T3)", () => {
  it("writes the title, kind, parent, description and landmarks", () => {
    const markdown = renderPlaceMarkdown({
      place: {
        id: 5,
        title: "Città",
        kind: "city",
        description: "<p>A <strong>port</strong>.</p>",
      },
      parent: { id: 1, title: "Kang" },
      landmarks: [
        {
          id: 2,
          title: "Well",
          category: "food-drink",
          description: "<p>Deep.</p>",
        },
      ],
      t,
    });

    expect(markdown).toBe(
      [
        "# Città",
        "- **common.export.kind:** geography.placeKinds.city\n- **common.export.parent:** Kang",
        "A **port**.",
        "## common.export.landmarks",
        "### Well",
        "- **common.export.category:** geography.poiCategories.foodDrink",
        "Deep.",
      ].join("\n\n") + "\n"
    );
  });

  it("writes an unknown landmark category as it is", () => {
    const markdown = renderPlaceMarkdown({
      place: { id: 1, title: "Kang", kind: "region" },
      landmarks: [{ id: 2, title: "Odd", category: "made-up" }],
      t,
    });
    expect(markdown).toContain("- **common.export.category:** made-up");
  });

  it("leaves out the parent of a root and an empty description", () => {
    const markdown = renderPlaceMarkdown({
      place: { id: 1, title: "World", kind: "plane", description: null },
      landmarks: [],
      t,
    });
    expect(markdown).toBe(
      "# World\n\n- **common.export.kind:** geography.placeKinds.plane\n"
    );
  });

  it("escapes Markdown in names", () => {
    const markdown = renderPlaceMarkdown({
      place: { id: 1, title: "*Star*", kind: "city" },
      landmarks: [],
      t,
    });
    expect(markdown.startsWith("# \\*Star\\*")).toBe(true);
  });

  it("writes a place's other names as one fact line (SPEC-043)", () => {
    const markdown = renderPlaceMarkdown({
      place: {
        id: 5,
        title: "Città",
        kind: "city",
        searchAliases: "Porto\nLa Città",
      },
      landmarks: [],
      t,
    });

    expect(markdown).toContain(
      "- **common.fields.searchAliases.label:** Porto, La Città"
    );
  });

  it("writes no such line for a place without", () => {
    const markdown = renderPlaceMarkdown({
      place: { id: 5, title: "Città", kind: "city", searchAliases: null },
      landmarks: [],
      t,
    });

    expect(markdown).not.toContain("searchAliases");
  });
});
