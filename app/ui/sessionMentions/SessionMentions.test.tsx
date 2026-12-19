import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useFormatter: () => ({ dateTime: (date: Date) => date.toISOString() }),
}));
vi.mock("@/app/lib/hooks/useGameSystem", () => ({ default: () => "dnd5e" }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import LibraryRow from "@/app/features/records/list/LibraryRow";
import SessionMentions from "./SessionMentions";
import SessionMentionsProvider from "./SessionMentionsProvider";

const mentions = {
  "npc:4": [
    {
      noteId: 12,
      campaignId: 1,
      campaignTitle: "La caduta di Kang",
      playedOn: "2026-12-12",
      title: "Sessione 4",
    },
    {
      noteId: 9,
      campaignId: 1,
      campaignTitle: "La caduta di Kang",
      playedOn: "2026-11-28",
      title: "Sessione 3",
    },
  ],
};

describe("SessionMentions (SPEC-039 T4)", () => {
  it("lists the record's entries in the order given, each linking to it", () => {
    render(
      <SessionMentionsProvider mentions={mentions} reader="dm">
        <SessionMentions domain="npc" id={4} />
      </SessionMentionsProvider>
    );

    expect(
      screen.getByRole("heading", { level: 4, name: "title" })
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Sessione 4",
      "Sessione 3",
    ]);
    expect(links[0]).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/campaign/1?tab=notes&note=12#session-note-12"
    );
    expect(screen.getAllByText(/La caduta di Kang/)).toHaveLength(2);
  });

  it("links a player to their Diario", () => {
    render(
      <SessionMentionsProvider mentions={mentions} reader="player">
        <SessionMentions domain="npc" id={4} />
      </SessionMentionsProvider>
    );

    expect(screen.getByRole("link", { name: "Sessione 4" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/diary?note=12#session-note-12"
    );
  });

  it("renders nothing for a record no entry links to", () => {
    const { container } = render(
      <SessionMentionsProvider mentions={mentions} reader="dm">
        <SessionMentions domain="npc" id={5} />
        <SessionMentions domain="spells" id={4} />
      </SessionMentionsProvider>
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing on a page that did not ask", () => {
    const { container } = render(<SessionMentions domain="npc" id={4} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("sits under a library row's card, a level below its heading", () => {
    render(
      <SessionMentionsProvider mentions={mentions} reader="dm">
        <LibraryRow
          name="Mirela"
          record={{ domain: "npc", id: 4 }}
          headingLevel="h2"
        >
          <p>La cartografa</p>
        </LibraryRow>
      </SessionMentionsProvider>
    );

    expect(screen.queryByTestId("session-mentions")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Mirela/ }));
    expect(screen.getByTestId("session-mentions")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "title" })
    ).toBeInTheDocument();
  });
});
