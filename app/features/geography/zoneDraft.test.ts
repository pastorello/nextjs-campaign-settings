import { describe, expect, it } from "vitest";

import { toZoneDraft, zoneDetailsInput } from "./zoneDraft";

const stored = {
  title: "Marca di Brina",
  description: null,
  imageId: 4,
  searchAliases: null,
};

describe("toZoneDraft", () => {
  it("turns missing text into empty boxes", () => {
    expect(toZoneDraft(stored)).toEqual({
      name: "Marca di Brina",
      notes: "",
      image: 4,
      aliases: "",
    });
  });
});

describe("zoneDetailsInput", () => {
  it("trims, sends an emptied description as null and leaves an unchanged picture out", () => {
    const draft = { name: " Marca ", notes: "  ", image: 4, aliases: "Brina" };
    expect(zoneDetailsInput(3, draft, 4)).toEqual({
      id: 3,
      title: "Marca",
      description: null,
      searchAliases: "Brina",
    });
  });

  it("sends a changed or removed picture", () => {
    const draft = { name: "Marca", notes: "x", image: null, aliases: "" };
    expect(zoneDetailsInput(3, draft, 4)).toMatchObject({
      description: "x",
      imageId: null,
    });
  });
});
