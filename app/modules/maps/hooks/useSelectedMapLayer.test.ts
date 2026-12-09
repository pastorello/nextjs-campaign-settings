import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { tagMapLayer } from "@/app/modules/maps/lib/utils/selectedLayer";

const container = document.createElement("div");
vi.mock("@/app/modules/maps/hooks/useLeafletMap", () => ({
  useLeafletMap: () => ({ getContainer: () => container }),
}));

import { useSelectedMapLayer } from "./useSelectedMapLayer";

function addLayer(key: string): HTMLDivElement {
  const element = document.createElement("div");
  tagMapLayer({ getElement: () => element }, key);
  container.append(element);
  return element;
}

describe("useSelectedMapLayer (SPEC-035 §5.6)", () => {
  it("marks the selected layer and clears it on unmount", () => {
    container.replaceChildren();
    const kang = addLayer("place-1");

    const { unmount } = renderHook(() => useSelectedMapLayer("place-1"));
    expect(kang.classList.contains("is-selected")).toBe(true);

    unmount();
    expect(kang.classList.contains("is-selected")).toBe(false);
  });

  it("moves the mark when the selected key changes", () => {
    container.replaceChildren();
    const kang = addLayer("place-1");
    const brina = addLayer("place-2");

    const { rerender } = renderHook(
      ({ selected }: { selected: string | null }) =>
        useSelectedMapLayer(selected),
      { initialProps: { selected: "place-1" } }
    );
    rerender({ selected: "place-2" });

    expect(kang.classList.contains("is-selected")).toBe(false);
    expect(brina.classList.contains("is-selected")).toBe(true);
  });

  it("marks a layer redrawn while the selection is open", async () => {
    container.replaceChildren();
    addLayer("place-1");
    renderHook(() => useSelectedMapLayer("place-1"));

    // The markers refetch and redraw: the old element goes, a new one with
    // the same key arrives.
    container.replaceChildren();
    const redrawn = addLayer("place-1");

    await waitFor(() =>
      expect(redrawn.classList.contains("is-selected")).toBe(true)
    );
  });
});
