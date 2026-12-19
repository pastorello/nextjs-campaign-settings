import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));
vi.mock("@/app/features/dashboard/cards", () => ({
  default: () => <div data-testid="card-wrapper" />,
}));

// SPEC-037 T5: the DM's next-session card and what it reads.
const fetchNextSession = vi.fn<(system: string) => Promise<unknown>>();
vi.mock("@/app/lib/data/campaigns/fetchNextSession", () => ({
  default: (system: string) => fetchNextSession(system),
}));
vi.mock("@/app/lib/data/calendar/fetchDateSystems", () => ({
  default: () => Promise.resolve([{ id: 1 }]),
}));
vi.mock("@/app/lib/data/calendar/readDisplayDateSystemId", () => ({
  default: () => Promise.resolve(null),
}));
vi.mock("@/app/lib/calendar/resolveDisplayDateSystem", () => ({
  resolveDisplayDateSystem: (systems: unknown[]) => systems[0],
}));
vi.mock("@/app/features/dashboard/NextSessionCard", () => ({
  default: ({ session }: { session: { campaignTitle: string } | null }) => (
    <div data-testid="next-session">{session?.campaignTitle ?? "none"}</div>
  ),
}));

// SPEC-038 T4: "Modificati di recente", a DM's only.
const fetchRecentlyUpdated = vi.fn<(system: string) => Promise<unknown[]>>();
vi.mock("@/app/lib/data/search/fetchRecentlyUpdated", () => ({
  default: (system: string) => fetchRecentlyUpdated(system),
}));
vi.mock("@/app/features/dashboard/RecentlyUpdated", () => ({
  default: ({ items }: { items: { name: string }[] }) => (
    <ul data-testid="recently-updated">
      {items.map((item) => (
        <li key={item.name}>{item.name}</li>
      ))}
    </ul>
  ),
}));

const getViewer = vi.fn<() => Promise<unknown>>();
vi.mock("@/app/lib/auth/getViewer", () => ({
  default: () => getViewer(),
}));
const redirect = vi.fn((..._args: unknown[]) => {
  throw new Error("NEXT_REDIRECT");
});
vi.mock("@/i18n/navigation", () => ({
  redirect: (...args: unknown[]) => redirect(...args),
  // localePrefix "as-needed": the default locale is unprefixed.
  getPathname: ({ href, locale }: { href: string; locale: string }) =>
    locale === "it" ? href : `/${locale}${href}`,
}));

import Page, { dynamic } from "./page";

function props(system = "dnd5e") {
  return {
    params: Promise.resolve({ locale: "it", system }),
    searchParams: Promise.resolve({}),
  };
}

const player = (campaign: unknown) => ({
  kind: "player",
  userId: "2",
  campaigns: campaign ? [campaign] : [],
  campaign,
});

describe("dashboard overview Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getViewer.mockResolvedValue({ kind: "dm", userId: "1" });
    fetchNextSession.mockResolvedValue(null);
    fetchRecentlyUpdated.mockResolvedValue([]);
  });

  it("lists the DM's recently updated records of the route system (SPEC-038 T4)", async () => {
    fetchRecentlyUpdated.mockResolvedValue([{ name: "Merla la Rossa" }]);

    render(await Page(props("daggerheart")));

    expect(fetchRecentlyUpdated).toHaveBeenCalledWith("daggerheart");
    expect(screen.getByTestId("recently-updated")).toHaveTextContent(
      "Merla la Rossa"
    );
  });

  it("is force-dynamic, so the live counts are never build-time frozen", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("renders the title and the record-count cards", async () => {
    render(await Page(props()));

    expect(screen.getByText("title")).toBeInTheDocument();
    expect(screen.getByTestId("card-wrapper")).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("leads a DM's overview with the next session of the route system (SPEC-037 T5)", async () => {
    fetchNextSession.mockResolvedValue({ campaignTitle: "Corona di Cenere" });

    render(await Page(props("daggerheart")));

    expect(fetchNextSession).toHaveBeenCalledWith("daggerheart");
    expect(screen.getByTestId("next-session")).toHaveTextContent(
      "Corona di Cenere"
    );
  });

  it("offers the DM the whole setting as a zip, in their locale (SPEC-033 T3)", async () => {
    render(await Page(props()));

    const link = screen.getByRole("link", { name: "setting" });
    expect(link).toHaveAttribute("href", "/api/export?locale=it");
    expect(link).toHaveAttribute("download");
  });

  it("offers the DM the import page (SPEC-033 T6)", async () => {
    render(await Page(props()));

    expect(screen.getByRole("link", { name: "action" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/import"
    );
  });

  it("offers a player no setting export", async () => {
    getViewer.mockResolvedValue(
      player({ id: 4, title: "Rovine", system: "dnd5e" })
    );

    render(await Page(props("dnd5e")));

    expect(
      screen.queryByRole("link", { name: "setting" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "action" })
    ).not.toBeInTheDocument();
  });

  it("shows a player no next-session card and reads no campaign", async () => {
    getViewer.mockResolvedValue(
      player({ id: 4, title: "Rovine", system: "dnd5e" })
    );

    render(await Page(props("dnd5e")));

    expect(screen.queryByTestId("next-session")).not.toBeInTheDocument();
    expect(fetchNextSession).not.toHaveBeenCalled();
    expect(fetchRecentlyUpdated).not.toHaveBeenCalled();
  });

  // SPEC-022 T8c: a player's overview counts their campaign's share
  // (`fetchCardData`), under that campaign's system.
  it("shows a player the overview of the campaign they are viewing", async () => {
    getViewer.mockResolvedValue(
      player({ id: 4, title: "Rovine", system: "dnd5e" })
    );

    render(await Page(props("dnd5e")));

    expect(screen.getByTestId("card-wrapper")).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sends a player to the system of the campaign they are viewing", async () => {
    getViewer.mockResolvedValue(
      player({ id: 4, title: "Marea", system: "daggerheart" })
    );

    await expect(Page(props("dnd5e"))).rejects.toThrow("NEXT_REDIRECT");

    expect(redirect).toHaveBeenCalledWith({
      href: "/dashboard/daggerheart",
      locale: "it",
    });
  });

  it("shows a player in no campaign the overview where they are", async () => {
    getViewer.mockResolvedValue(player(null));

    render(await Page(props("daggerheart")));

    expect(screen.getByTestId("card-wrapper")).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });
});
