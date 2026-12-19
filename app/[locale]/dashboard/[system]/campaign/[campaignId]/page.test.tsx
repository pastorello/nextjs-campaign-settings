import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { universalCountFixture as universal } from "@/app/lib/calendar/dateSystemFixtures";

// An async Server Component that reads the database (SPEC-019 T5); a
// pass-through here, recording what the page asked it to resolve.
const { resolvedValues } = vi.hoisted(() => ({ resolvedValues: vi.fn() }));
vi.mock("@/app/features/richText/ResolvedRecordLinks", () => ({
  default: ({
    values,
    children,
  }: {
    values: unknown;
    children: React.ReactNode;
  }) => {
    resolvedValues(values);
    return children;
  },
}));

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

const redirect = vi.fn((_args: unknown) => {
  throw new Error("NEXT_REDIRECT");
});
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    "aria-current"?: "page";
  }) => (
    <a href={href} aria-current={rest["aria-current"]}>
      {children}
    </a>
  ),
  redirect: (args: unknown) => redirect(args),
}));

const fetchCampaign = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/campaigns/fetchCampaignById", () => ({
  default: (...args: unknown[]) => fetchCampaign(...args),
}));

const fetchAdventureSceneProgress = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/campaigns/fetchAdventureSceneProgress", () => ({
  default: (...args: unknown[]) => fetchAdventureSceneProgress(...args),
}));

const fetchCampaignEvents = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/calendar/fetchCampaignEvents", () => ({
  default: (...args: unknown[]) => fetchCampaignEvents(...args),
}));

vi.mock("@/app/lib/data/calendar/fetchDateSystems", () => ({
  default: () => Promise.resolve([universal]),
}));

vi.mock("@/app/lib/data/calendar/readDisplayDateSystemId", () => ({
  default: () => Promise.resolve(null),
}));

vi.mock("@/app/features/campaigns/CampaignHeader", () => ({
  default: () => <div data-testid="campaign-header" />,
}));

vi.mock("@/app/features/campaigns/CampaignActions", () => ({
  default: ({ isArchived }: { isArchived: boolean }) => (
    <div data-testid="campaign-actions">{String(isArchived)}</div>
  ),
}));

vi.mock("@/app/features/campaigns/AdventureLadder", () => ({
  default: () => <div data-testid="adventure-ladder" />,
}));

// SPEC-032 T5: the copy destinations the ladder offers.
vi.mock("@/app/lib/data/campaigns/fetchCampaigns", () => ({
  default: () => Promise.resolve([{ id: 2, title: "Second group" }]),
}));

// SPEC-022 T5: the campaign's group, below the ladder.
vi.mock("@/app/lib/data/campaigns/fetchCampaignPlayers", () => ({
  default: () => Promise.resolve({ members: [], candidates: [] }),
}));
vi.mock("@/app/features/campaigns/CampaignNotes", () => ({
  default: ({ notes }: { notes: string | null }) => (
    <div data-testid="campaign-notes">{notes ?? "none"}</div>
  ),
}));
// SPEC-039 T3: the session diary under the notes.
const fetchSessionNotes = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/campaigns/fetchSessionNotes", () => ({
  default: (...args: unknown[]) => fetchSessionNotes(...args),
}));
vi.mock("@/app/features/campaigns/SessionNoteList", () => ({
  default: ({
    notes,
    adventureOptions,
  }: {
    notes: { title: string }[];
    adventureOptions: { label: string }[];
  }) => (
    <div data-testid="session-notes">
      {notes.map((note) => note.title).join(",")}|
      {adventureOptions.map((option) => option.label).join(",")}
    </div>
  ),
}));
vi.mock("@/app/features/campaigns/CampaignPlayers", () => ({
  default: ({ campaignId }: { campaignId: number }) => (
    <div data-testid="campaign-players">{campaignId}</div>
  ),
}));

vi.mock("@/app/lib/data/calendar/fetchCalendarSettings", () => ({
  default: () => Promise.resolve({ moonNewMoonDay: null }),
}));

// SPEC-036: the current-day card; its own behaviour is TodayPanel's test.
vi.mock("@/app/features/calendar/TodayWidget", () => ({
  default: ({ today }: { today: { currentDay: number | null } }) => (
    <div data-testid="today-widget">{String(today.currentDay)}</div>
  ),
}));

vi.mock("@/app/features/calendar/UpcomingEvents", () => ({
  default: ({
    upcoming,
  }: {
    upcoming: { event: { title: string }; startDay: number }[];
  }) => (
    <ul data-testid="upcoming-events">
      {upcoming.map(({ event, startDay }) => (
        <li key={event.title}>{`${event.title}@${startDay}`}</li>
      ))}
    </ul>
  ),
}));

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
}));

import CampaignPage, { generateMetadata } from "./page";

function routeProps(system = "dnd5e", campaignId = "1", tab?: string) {
  return {
    params: Promise.resolve({ locale: "it", system, campaignId }),
    searchParams: Promise.resolve(tab === undefined ? {} : { tab }),
  };
}

const campaign = {
  id: 1,
  title: "The Silver Coast",
  synopsis: null,
  partySize: 5,
  archivedAt: null,
  notes: null,
  currentDay: null,
  currentHour: null,
  temperature: "normal",
  environment: "plains",
  weatherSeed: 0,
  system: "dnd5e",
  adventures: [{ id: 10 }, { id: 11 }],
};

const event = (id: number, startDay: number, repeatsYearly = false) => ({
  id,
  title: `Event ${id}`,
  description: null,
  startDay,
  startHour: null,
  endDay: null,
  endHour: null,
  repeatsYearly,
  adventure: null,
  scene: null,
});

describe("Campaign page (SPEC-013 T7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchAdventureSceneProgress.mockResolvedValue({});
    fetchSessionNotes.mockResolvedValue({
      notes: [{ id: 1, title: "Sessione 1", body: "<p>Il porto</p>" }],
      page: 1,
      pageCount: 1,
      total: 1,
    });
  });

  it("titles the page from the campaign.page catalogue", async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toBe("title");
  });

  it("is not found when no campaign has the id, reading no progress", async () => {
    fetchCampaign.mockResolvedValue(null);

    await expect(CampaignPage(routeProps("dnd5e", "99"))).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );

    expect(fetchCampaign).toHaveBeenCalledWith(99);
    expect(fetchAdventureSceneProgress).not.toHaveBeenCalled();
  });

  it.each(["abc", "0", "-3", "1.5"])(
    "is not found for the malformed id %s, without reading",
    async (campaignId) => {
      await expect(
        CampaignPage(routeProps("dnd5e", campaignId))
      ).rejects.toThrow("NEXT_NOT_FOUND");

      expect(fetchCampaign).not.toHaveBeenCalled();
    }
  );

  // SPEC-032 §5.2: the address names the campaign; the system follows it.
  it("redirects a campaign of another system to its own address, keeping the locale", async () => {
    fetchCampaign.mockResolvedValue({ ...campaign, system: "daggerheart" });

    await expect(CampaignPage(routeProps("dnd5e", "1"))).rejects.toThrow(
      "NEXT_REDIRECT"
    );

    expect(redirect).toHaveBeenCalledWith({
      href: "/dashboard/daggerheart/campaign/1",
      locale: "it",
    });
  });

  it("does not redirect a campaign opened under its own system", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps("dnd5e", "1")));

    expect(redirect).not.toHaveBeenCalled();
  });

  it("shows no banner for an active campaign, and offers to archive it (SPEC-032 T4)", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps()));

    expect(screen.queryByTestId("archived-banner")).not.toBeInTheDocument();
    expect(screen.getByTestId("campaign-actions")).toHaveTextContent("false");
  });

  it("opens an archived campaign under a banner, with everything else in place (SPEC-032 T4)", async () => {
    fetchCampaign.mockResolvedValue({
      ...campaign,
      archivedAt: new Date("2026-10-01"),
    });

    render(await CampaignPage(routeProps()));

    expect(screen.getByTestId("archived-banner")).toHaveTextContent(
      "campaign.archive.banner"
    );
    expect(screen.getByTestId("campaign-actions")).toHaveTextContent("true");
    expect(screen.getByTestId("adventure-ladder")).toBeInTheDocument();
    expect(screen.getByTestId("players-summary")).toBeInTheDocument();
  });

  it("shows the campaign header and its adventure ladder once a campaign exists", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps()));

    expect(screen.getByTestId("campaign-header")).toBeInTheDocument();
    expect(screen.getByTestId("adventure-ladder")).toBeInTheDocument();
    expect(fetchAdventureSceneProgress).toHaveBeenCalledWith([10, 11]);
    // SPEC-037 T5: the other tabs are not rendered, only linked.
    expect(screen.queryByTestId("campaign-players")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "campaign.tabs.adventures" })
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "campaign.tabs.players" })
    ).toHaveAttribute("href", "/dashboard/dnd5e/campaign/1?tab=players");
  });

  it("opens the players tab from ?tab=players (SPEC-037 T5)", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps("dnd5e", "1", "players")));

    // SPEC-022 T5: the campaign's players, for this campaign.
    expect(screen.getByTestId("campaign-players")).toHaveTextContent(
      String(campaign.id)
    );
    expect(screen.queryByTestId("adventure-ladder")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "campaign.tabs.players" })
    ).toHaveAttribute("aria-current", "page");
  });

  it("opens the campaign's notes from ?tab=notes, resolving their links (SPEC-039 T2)", async () => {
    fetchCampaign.mockResolvedValue({
      ...campaign,
      synopsis: "<p>Sinossi</p>",
      notes: "<p>Fili aperti</p>",
    });

    render(await CampaignPage(routeProps("dnd5e", "1", "notes")));

    expect(screen.getByTestId("campaign-notes")).toHaveTextContent(
      "<p>Fili aperti</p>"
    );
    expect(screen.queryByTestId("adventure-ladder")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "campaign.tabs.notes" })
    ).toHaveAttribute("aria-current", "page");
    expect(resolvedValues).toHaveBeenCalledWith([
      "<p>Sinossi</p>",
      "<p>Fili aperti</p>",
      "<p>Il porto</p>",
    ]);
  });

  it("shows the session diary under the notes, at the page asked for (SPEC-039 T3)", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(
      await CampaignPage({
        params: Promise.resolve({
          locale: "it",
          system: "dnd5e",
          campaignId: "1",
        }),
        searchParams: Promise.resolve({ tab: "notes", page: "2" }),
      })
    );

    expect(fetchSessionNotes).toHaveBeenCalledWith(1, 2, null);
    expect(screen.getByTestId("session-notes")).toHaveTextContent(
      "Sessione 1|"
    );
  });

  it("asks for the entry named by ?note= (SPEC-039 T4)", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    await CampaignPage({
      params: Promise.resolve({
        locale: "it",
        system: "dnd5e",
        campaignId: "1",
      }),
      searchParams: Promise.resolve({ tab: "notes", note: "7" }),
    });

    expect(fetchSessionNotes).toHaveBeenCalledWith(1, 1, 7);
  });

  it.each(["0", "x", "1.5"])(
    "reads ?page=%s as the first page",
    async (page) => {
      fetchCampaign.mockResolvedValue(campaign);

      await CampaignPage({
        params: Promise.resolve({
          locale: "it",
          system: "dnd5e",
          campaignId: "1",
        }),
        searchParams: Promise.resolve({ tab: "notes", page }),
      });

      expect(fetchSessionNotes).toHaveBeenCalledWith(1, 1, null);
    }
  );

  it("does not render the notes on another tab", async () => {
    fetchCampaign.mockResolvedValue({ ...campaign, notes: "<p>Segreto</p>" });

    render(await CampaignPage(routeProps()));

    expect(screen.queryByTestId("campaign-notes")).not.toBeInTheDocument();
    expect(fetchSessionNotes).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "campaign.tabs.notes" })
    ).toHaveAttribute("href", "/dashboard/dnd5e/campaign/1?tab=notes");
  });

  it("reads an unknown tab as the adventures", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps("dnd5e", "1", "other")));

    expect(screen.getByTestId("adventure-ladder")).toBeInTheDocument();
  });

  it("reads the campaign in the address, not the system's first", async () => {
    fetchCampaign.mockResolvedValue({ ...campaign, id: 2 });

    render(await CampaignPage(routeProps("dnd5e", "2", "players")));

    expect(fetchCampaign).toHaveBeenCalledWith(2);
    expect(screen.getByTestId("campaign-players")).toHaveTextContent("2");
  });

  it("is not found under an unknown system, without reading", async () => {
    await expect(CampaignPage(routeProps("foo"))).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );

    expect(fetchCampaign).not.toHaveBeenCalled();
  });
});

describe("Campaign page — calendar (SPEC-014 T6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchAdventureSceneProgress.mockResolvedValue({});
  });

  it("links to the campaign calendar, on the calendar tab", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps("dnd5e", "1", "calendar")));

    expect(
      screen.getByRole("link", { name: "calendar.campaign.link" })
    ).toHaveAttribute("href", "/dashboard/dnd5e/campaign/1/calendar");
  });

  it("shows no upcoming events, and reads no calendar, without a current day", async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(await CampaignPage(routeProps()));

    expect(screen.queryByTestId("upcoming-events")).not.toBeInTheDocument();
    expect(fetchCampaignEvents).not.toHaveBeenCalled();
  });

  it("shows the next three events after the current day, a yearly one by its next date", async () => {
    fetchCampaign.mockResolvedValue({ ...campaign, currentDay: 400 });
    fetchCampaignEvents.mockResolvedValue([
      event(1, 100), // past
      event(2, 30, true), // yearly: next on day 30 + 2·365 = 760
      event(3, 500),
      event(4, 410),
      event(5, 900),
    ]);

    render(await CampaignPage(routeProps("dnd5e", "1", "calendar")));

    expect(fetchCampaignEvents).toHaveBeenCalledWith(1);
    const items = screen.getByTestId("upcoming-events").querySelectorAll("li");
    expect([...items].map((item) => item.textContent)).toEqual([
      "Event 4@410",
      "Event 3@500",
      "Event 2@760",
    ]);
  });

  it("shows the current-day card, with or without a day set (SPEC-036)", async () => {
    fetchCampaign.mockResolvedValue({ ...campaign, currentDay: 400 });

    render(await CampaignPage(routeProps()));

    expect(screen.getByTestId("today-widget")).toHaveTextContent("400");
  });
});
