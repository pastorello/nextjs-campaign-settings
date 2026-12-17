import { describe, expect, it } from "vitest";

import sessionNoteMentions from "./sessionNoteMentions";

const link = (domain: string, id: number, text = "x") =>
  `<a data-record-domain="${domain}" data-record-id="${id}">${text}</a>`;

describe("sessionNoteMentions (ADR-0026)", () => {
  it("gives one row per distinct record link", () => {
    const body = `<p>${link("npc", 4, "Mira")} met ${link("places", 2)} and ${link("npc", 4, "her")} again</p>`;

    expect(sessionNoteMentions(body)).toEqual([
      { domain: "npc", recordId: 4 },
      { domain: "places", recordId: 2 },
    ]);
  });

  it.each([null, undefined, "", "plain text", "<p>No links</p>"])(
    "gives none for %j",
    (body) => {
      expect(sessionNoteMentions(body)).toEqual([]);
    }
  );

  it("ignores an anchor that is not a record link", () => {
    expect(
      sessionNoteMentions(
        `<p><a data-record-domain="nope" data-record-id="1">x</a></p>`
      )
    ).toEqual([]);
  });
});
