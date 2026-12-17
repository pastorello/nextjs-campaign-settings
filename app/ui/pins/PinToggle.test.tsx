import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import PinToggle from "./PinToggle";

// vitest.setup.ts's next-intl mock returns each key as its own text, so the
// labels read "pin" / "unpin" / "full".
const { pinRecord, unpinRecord, notifyError } = vi.hoisted(() => ({
  pinRecord: vi.fn(),
  unpinRecord: vi.fn(),
  notifyError: vi.fn(),
}));
vi.mock("@/app/lib/data/pins/pinRecord", () => ({ default: pinRecord }));
vi.mock("@/app/lib/data/pins/unpinRecord", () => ({ default: unpinRecord }));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifyError,
  notifySuccess: vi.fn(),
}));

function renderToggle({ pinned = false, full = false } = {}) {
  return render(
    <PinToggle
      system="dnd5e"
      domain={PageType.Spell}
      recordId={7}
      name="Palla di fuoco"
      pinned={pinned}
      full={full}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  pinRecord.mockResolvedValue({ ok: true });
  unpinRecord.mockResolvedValue({ ok: true });
});

describe("PinToggle (SPEC-040 §5.2)", () => {
  it("shows an unpinned record as not pressed, and pins it in the list's system", async () => {
    renderToggle();

    const button = screen.getByRole("button", { name: "pin" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);

    await waitFor(() =>
      expect(pinRecord).toHaveBeenCalledWith("dnd5e", PageType.Spell, 7)
    );
    expect(unpinRecord).not.toHaveBeenCalled();
    expect(notifyError).not.toHaveBeenCalled();
  });

  it("shows a pinned record as pressed, and unpins it", async () => {
    renderToggle({ pinned: true });

    const button = screen.getByRole("button", { name: "unpin" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button);

    await waitFor(() =>
      expect(unpinRecord).toHaveBeenCalledWith("dnd5e", PageType.Spell, 7)
    );
  });

  it("puts the icon back and shows the refusal when the pin is refused", async () => {
    pinRecord.mockResolvedValue({
      ok: false,
      errors: { recordId: [{ key: "pinCapReached", values: { cap: 30 } }] },
    });
    renderToggle();

    fireEvent.click(screen.getByRole("button", { name: "pin" }));

    await waitFor(() => expect(notifyError).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "pin" })).toHaveAttribute(
        "aria-pressed",
        "false"
      )
    );
  });

  it("toasts and restores the icon when the request fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    unpinRecord.mockRejectedValue(new Error("network"));
    renderToggle({ pinned: true });

    fireEvent.click(screen.getByRole("button", { name: "unpin" }));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith("failed"));
    expect(screen.getByRole("button", { name: "unpin" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("at the cap, keeps an unpinned toggle focusable but inert, with the reason (§5.4)", () => {
    renderToggle({ full: true });

    const button = screen.getByRole("button", { name: "pin" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("title", "full");
    fireEvent.click(button);

    expect(pinRecord).not.toHaveBeenCalled();
  });

  it("at the cap, still lets a pinned record be unpinned", async () => {
    renderToggle({ pinned: true, full: true });

    const button = screen.getByRole("button", { name: "unpin" });
    expect(button).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button);

    await waitFor(() => expect(unpinRecord).toHaveBeenCalled());
  });
});
