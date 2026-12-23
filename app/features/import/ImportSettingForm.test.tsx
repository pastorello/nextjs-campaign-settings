import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));

import ImportSettingForm from "./ImportSettingForm";

// vitest.setup.ts's next-intl mock returns each key as its own text.

const domainLabels = { factions: "Fazioni", npc: "PNG" } as Record<
  ExportDomain,
  string
>;
const summary = {
  counts: { factions: 2, npc: 0 } as Record<ExportDomain, number>,
  collisions: {},
  missingImages: [],
};

const choose = () =>
  fireEvent.change(screen.getByLabelText("archive"), {
    target: {
      files: [new File(["zip"], "a.zip", { type: "application/zip" })],
    },
  });

// The confirm button renders while the dry run's transition is still pending,
// and is disabled (BaseButton's Loading state) until it ends. A click on it
// then does nothing, so a test waits for it to be enabled before clicking:
// under the sharded suite's load the gap is wide enough to land a click in
// it, which is what made "says nothing was written" fail on its own (#503).
const confirmButton = async () => {
  const button = await screen.findByRole(
    "button",
    { name: "confirm" },
    { timeout: 5000 }
  );
  await waitFor(() => expect(button).toBeEnabled(), { timeout: 5000 });
  return button;
};

// The inner waits allow up to 10 s (two transitions at 5 s each) under the full
// suite's load, so the test's own 5 s default timed out first in CI (#496).
describe("ImportSettingForm (SPEC-033 T6)", { timeout: 15_000 }, () => {
  // Two waits of up to 5s each: under a loaded CI runner the test's own 5s
  // default timeout ran out before the second one could (PR #512), so the
  // test's budget covers both.
  it(
    "writes nothing until the DM confirms the summary, and sends the same file",
    {
      timeout: 15_000,
    },
    async () => {
      const preview = vi.fn().mockResolvedValue({ ok: true, summary });
      const run = vi.fn().mockResolvedValue({ ok: true, summary });
      render(
        <ImportSettingForm
          preview={preview}
          run={run}
          domainLabels={domainLabels}
        />
      );

      choose();
      expect(
        await screen.findByText("summaryTitle", undefined, { timeout: 5000 })
      ).toBeInTheDocument();
      expect(run).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
      const sent = (preview.mock.calls[0]![0] as FormData).get("archive");
      expect(sent).toBeInstanceOf(File);
      expect(screen.getByText("Fazioni")).toBeInTheDocument();
      expect(screen.queryByText("PNG")).toBeNull();

      fireEvent.click(await confirmButton());
      expect(
        await screen.findByText("done", undefined, { timeout: 5000 })
      ).toBeInTheDocument();
      expect((run.mock.calls[0]![0] as FormData).get("archive")).toBe(sent);
      // Pages already visited must show the new records (TD-175).
      expect(refresh).toHaveBeenCalledOnce();
    }
  );

  it("lists every problem, worded by its code, and offers no import", async () => {
    const preview = vi.fn().mockResolvedValue({
      ok: false,
      problems: [
        { entry: "manifest.json", code: "newerFormat", detail: "2" },
        { entry: "data/npc.json", code: "missingData" },
      ],
    });
    render(
      <ImportSettingForm
        preview={preview}
        run={vi.fn()}
        domainLabels={domainLabels}
      />
    );

    choose();
    expect(
      await screen.findByText("problemsTitle", undefined, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByText("problems.newerFormat")).toBeInTheDocument();
    expect(screen.getByText("(2)")).toBeInTheDocument();
    expect(screen.getByText("problems.missingData")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "confirm" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "chooseAnother" }));
    expect(screen.getByLabelText("archive")).toBeInTheDocument();
  });

  it("says nothing was written when the import fails", async () => {
    const preview = vi.fn().mockResolvedValue({ ok: true, summary });
    const run = vi.fn().mockRejectedValue(new Error("db"));
    render(
      <ImportSettingForm
        preview={preview}
        run={run}
        domainLabels={domainLabels}
      />
    );

    choose();
    fireEvent.click(await confirmButton());
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("failed"),
      { timeout: 5000 }
    );
  });
});
