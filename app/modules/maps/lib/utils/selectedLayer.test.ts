import { describe, expect, it } from "vitest";
import {
  applySelection,
  landmarkMapKey,
  placeMapKey,
  tagMapLayer,
} from "./selectedLayer";

function tagged(key: string): HTMLDivElement {
  const element = document.createElement("div");
  tagMapLayer({ getElement: () => element }, key);
  return element;
}

describe("selectedLayer (SPEC-035 §5.6)", () => {
  it("keys a zone by its row id and a landmark by its client key", () => {
    expect(placeMapKey(12)).toBe("place-12");
    expect(landmarkMapKey("poi-1788-abc")).toBe("landmark-poi-1788-abc");
  });

  it("tags a layer's element with its key", () => {
    expect(tagged("place-3").getAttribute("data-map-key")).toBe("place-3");
  });

  it("tolerates a layer with no element yet", () => {
    expect(() =>
      tagMapLayer({ getElement: () => undefined }, "place-1")
    ).not.toThrow();
  });

  it("marks only the element whose key is selected", () => {
    const root = document.createElement("div");
    const kang = tagged("place-1");
    const brina = tagged("place-2");
    root.append(kang, brina);

    applySelection(root, "place-2");

    expect(kang.classList.contains("is-selected")).toBe(false);
    expect(brina.classList.contains("is-selected")).toBe(true);
  });

  it("moves the mark when the selection changes, and clears it on null", () => {
    const root = document.createElement("div");
    const kang = tagged("place-1");
    const brina = tagged("place-2");
    root.append(kang, brina);

    applySelection(root, "place-2");
    applySelection(root, "place-1");
    expect(kang.classList.contains("is-selected")).toBe(true);
    expect(brina.classList.contains("is-selected")).toBe(false);

    applySelection(root, null);
    expect(kang.classList.contains("is-selected")).toBe(false);
  });
});
