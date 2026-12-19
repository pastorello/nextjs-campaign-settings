import { useContext } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import PinsContext from "./PinsContext";
import type PinToggle from "./PinToggle";
import ResolvedPins from "./ResolvedPins";

const { getViewer, fetchPinnedKeys } = vi.hoisted(() => ({
  getViewer: vi.fn(),
  fetchPinnedKeys: vi.fn(),
}));
vi.mock("@/app/lib/auth/getViewer", () => ({ default: getViewer }));
vi.mock("@/app/lib/data/pins/fetchPinnedKeys", () => ({
  default: fetchPinnedKeys,
}));

// The toggle itself has its own suite: here it only reports its props.
vi.mock("./PinToggle", () => ({
  default: (props: Parameters<typeof PinToggle>[0]) => (
    <p>{`${props.system} ${props.domain}:${props.recordId} ${String(props.isPinned)} ${String(props.isFull)}`}</p>
  ),
}));

/** Draws spell 7's toggle through the nearest `PinsProvider`, if any. */
function Probe() {
  const renderPin = useContext(PinsContext);
  return renderPin ? renderPin(PageType.Spell, 7) : <p>no pins</p>;
}

const resolve = async (domain: string | undefined, system: string) =>
  render(await ResolvedPins({ domain, system, children: <Probe /> }));

beforeEach(() => {
  vi.clearAllMocks();
  getViewer.mockResolvedValue({ kind: "dm", userId: "dm-1" });
  fetchPinnedKeys.mockResolvedValue({ keys: ["spells:7"], full: false });
});

describe("ResolvedPins (SPEC-040 T3)", () => {
  it("hands a DM's list its pinned keys and whether it is full", async () => {
    await resolve(PageType.Spell, "dnd5e");

    expect(fetchPinnedKeys).toHaveBeenCalledWith("dnd5e");
    expect(screen.getByText("dnd5e spells:7 true false")).toBeInTheDocument();
  });

  it("mounts nothing for a player, and reads no pins (§5.5)", async () => {
    getViewer.mockResolvedValue({
      kind: "player",
      userId: "p-1",
      campaigns: [],
      campaign: null,
    });

    await resolve(PageType.Spell, "dnd5e");

    expect(screen.getByText("no pins")).toBeInTheDocument();
    expect(fetchPinnedKeys).not.toHaveBeenCalled();
  });

  it("mounts nothing for a domain that cannot be pinned", async () => {
    await resolve(PageType.Treasure, "dnd5e");

    expect(screen.getByText("no pins")).toBeInTheDocument();
    expect(getViewer).not.toHaveBeenCalled();
  });

  it("mounts nothing for a domain outside the route's system", async () => {
    await resolve(PageType.Spell, "daggerheart");

    expect(screen.getByText("no pins")).toBeInTheDocument();
    expect(fetchPinnedKeys).not.toHaveBeenCalled();
  });

  it("mounts for a DM whatever the domain when none is given — the search page (T5)", async () => {
    await resolve(undefined, "dnd5e");

    expect(fetchPinnedKeys).toHaveBeenCalledWith("dnd5e");
    expect(screen.getByText("dnd5e spells:7 true false")).toBeInTheDocument();
  });

  it("mounts nothing on the search page for a player", async () => {
    getViewer.mockResolvedValue({
      kind: "player",
      userId: "p-1",
      campaigns: [],
      campaign: null,
    });

    await resolve(undefined, "dnd5e");

    expect(screen.getByText("no pins")).toBeInTheDocument();
  });
});
