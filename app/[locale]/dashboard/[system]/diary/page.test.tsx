import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const { redirect, getViewer, fetchPlayerDiary, resolvedValues } = vi.hoisted(
  () => ({
    redirect: vi.fn((_: unknown) => {
      throw new Error("NEXT_REDIRECT");
    }),
    getViewer: vi.fn(),
    fetchPlayerDiary: vi.fn(),
    resolvedValues: vi.fn(),
  })
);
vi.mock("@/i18n/navigation", () => ({ redirect }));
vi.mock("@/app/lib/auth/getViewer", () => ({ default: getViewer }));
vi.mock("@/app/lib/data/campaigns/fetchPlayerDiary", () => ({
  default: fetchPlayerDiary,
}));
vi.mock("@/app/lib/data/calendar/fetchDateSystems", () => ({
  default: () => Promise.resolve([]),
}));
vi.mock("@/app/lib/data/calendar/readDisplayDateSystemId", () => ({
  default: () => Promise.resolve(null),
}));
vi.mock("@/app/features/richText/ResolvedRecordLinks", () => ({
  default: ({
    values,
    children,
  }: {
    values: unknown[];
    children: React.ReactNode;
  }) => {
    resolvedValues(values);
    return <>{children}</>;
  },
}));
vi.mock("@/app/features/campaigns/PlayerDiary", () => ({
  default: ({
    notes,
    focusId,
  }: {
    notes: { id: number }[];
    focusId: number | null;
  }) => (
    <ul data-testid="player-diary" data-focus={String(focusId)}>
      {notes.map(({ id }) => (
        <li key={id}>{id}</li>
      ))}
    </ul>
  ),
}));

import DiaryPage, { generateMetadata } from "./page";

const campaign = { id: 3, title: "La Marca", system: "dnd5e" };
const player = { kind: "player", userId: "p", campaigns: [campaign], campaign };

function routeProps(query: Record<string, string> = {}, system = "dnd5e") {
  return {
    params: Promise.resolve({ locale: "it", system }),
    searchParams: Promise.resolve(query),
  };
}

describe("Diary page (SPEC-039 T3b)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getViewer.mockResolvedValue(player);
    fetchPlayerDiary.mockResolvedValue({
      notes: [
        { id: 2, body: "<p>a</p>" },
        { id: 1, body: null },
      ],
      page: 1,
      pageCount: 1,
      total: 2,
      campaign,
      focusId: null,
    });
  });

  it("titles the page from the diary catalogue", async () => {
    expect((await generateMetadata()).title).toBe("title");
  });

  it("lists the player's diary, resolving its bodies' links under their scope", async () => {
    render(await DiaryPage(routeProps({ page: "2", note: "7" })));

    expect(fetchPlayerDiary).toHaveBeenCalledWith({ page: 2, noteId: 7 });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(resolvedValues).toHaveBeenCalledWith(["<p>a</p>", null]);
    expect(screen.getByText("subtitle")).toBeInTheDocument();
  });

  it("reads a malformed page or note as none", async () => {
    render(await DiaryPage(routeProps({ page: "x", note: "-1" })));

    expect(fetchPlayerDiary).toHaveBeenCalledWith({ page: 1, noteId: null });
  });

  it("sends a DM to the campaigns, where the diary is the Note tab", async () => {
    getViewer.mockResolvedValue({ kind: "dm", userId: "dm" });

    await expect(DiaryPage(routeProps())).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith({
      href: "/dashboard/dnd5e/campaign",
      locale: "it",
    });
    expect(fetchPlayerDiary).not.toHaveBeenCalled();
  });

  it("tells a player in no campaign they have no diary", async () => {
    fetchPlayerDiary.mockResolvedValue(null);

    render(await DiaryPage(routeProps()));

    expect(screen.getByText("noCampaignTitle")).toBeInTheDocument();
    expect(screen.queryByTestId("player-diary")).not.toBeInTheDocument();
  });

  it("opens a campaign of another system under its own", async () => {
    await expect(
      DiaryPage(routeProps({ note: "7" }, "daggerheart"))
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith({
      href: "/dashboard/dnd5e/diary?note=7",
      locale: "it",
    });
  });
});
