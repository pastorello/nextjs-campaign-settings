import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  humanCountFixture as human,
  universalCountFixture as universal,
} from "@/app/lib/calendar/dateSystemFixtures";
import {
  DISPLAY_DATE_SYSTEM_COOKIE,
  parseDisplayDateSystemId,
} from "@/app/lib/calendar/displayDateSystemCookie";
import DateSystemToggle from "./DateSystemToggle";

const refresh = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

// Headless UI's Listbox measures itself with ResizeObserver on selection,
// which jsdom does not implement — same gap and same fix as
// `SortableHeader.test.tsx`.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function storedChoice(): number | null {
  const entry = document.cookie
    .split("; ")
    .find((pair) => pair.startsWith(`${DISPLAY_DATE_SYSTEM_COOKIE}=`));
  return parseDisplayDateSystemId(entry?.split("=")[1]);
}

describe("DateSystemToggle (SPEC-014 §5.2, T4)", () => {
  afterEach(() => {
    document.cookie = `${DISPLAY_DATE_SYSTEM_COOKIE}=; Path=/; Max-Age=0`;
    refresh.mockClear();
  });

  it("shows the system dates are currently shown in", () => {
    render(
      <DateSystemToggle
        systems={[universal, human]}
        selectedId={universal.id}
      />
    );

    expect(screen.getByRole("button", { name: "label" })).toHaveTextContent(
      universal.name
    );
  });

  it("lists the systems in their own order, not alphabetized", () => {
    render(
      <DateSystemToggle
        systems={[universal, human]}
        selectedId={universal.id}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "label" }));

    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual([universal.name, human.name]);
  });

  it("stores the viewer's choice in the cookie and re-renders the page", () => {
    render(
      <DateSystemToggle
        systems={[universal, human]}
        selectedId={universal.id}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "label" }));
    fireEvent.click(screen.getByRole("option", { name: human.name }));

    expect(storedChoice()).toBe(human.id);
    expect(screen.getByRole("button", { name: "label" })).toHaveTextContent(
      human.name
    );
    expect(refresh).toHaveBeenCalledOnce();
  });
});
