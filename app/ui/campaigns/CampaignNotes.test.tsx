import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const { refresh, updateCampaignNotes } = vi.hoisted(() => ({
  refresh: vi.fn(),
  updateCampaignNotes: vi.fn(),
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/app/lib/data/campaigns/updateCampaignNotes", () => ({
  default: updateCampaignNotes,
}));
vi.mock("@/app/lib/notifications/notify", () => ({ notifyError: vi.fn() }));
// The editor is TipTap; a textarea stands in for it, same props.
vi.mock("@/app/features/records/forms/inputs/RichTextInput", () => ({
  default: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

import CampaignNotes from "./CampaignNotes";

describe("CampaignNotes (SPEC-039 T2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateCampaignNotes.mockResolvedValue({ ok: true });
  });

  it("shows the notes formatted, read-only", () => {
    render(
      <CampaignNotes campaignId={1} notes="<p>Il <strong>debito</strong></p>" />
    );

    expect(screen.getByText("debito").tagName).toBe("STRONG");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it.each([null, ""])(
    "shows the empty state, with Modifica as its action, for %j",
    (notes) => {
      render(<CampaignNotes campaignId={1} notes={notes} />);

      expect(screen.getByTestId("empty-state")).toHaveTextContent(
        "campaign.notes.emptyTitle"
      );
      fireEvent.click(
        screen.getByRole("button", { name: "common.table.edit" })
      );
      expect(
        screen.getByRole("textbox", { name: "campaign.fields.notes.label" })
      ).toBeInTheDocument();
    }
  );

  it("saves the edited notes in place and refreshes", async () => {
    render(<CampaignNotes campaignId={7} notes="<p>Vecchie</p>" />);

    fireEvent.click(screen.getByRole("button", { name: "common.table.edit" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "<p>Nuove</p>" },
    });
    fireEvent.click(screen.getByRole("button", { name: "common.form.save" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updateCampaignNotes).toHaveBeenCalledWith({
      campaignId: 7,
      notes: "<p>Nuove</p>",
    });
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("sends an emptied editor as null", async () => {
    render(<CampaignNotes campaignId={7} notes="<p>Vecchie</p>" />);

    fireEvent.click(screen.getByRole("button", { name: "common.table.edit" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "common.form.save" }));

    await waitFor(() =>
      expect(updateCampaignNotes).toHaveBeenCalledWith({
        campaignId: 7,
        notes: null,
      })
    );
  });

  it("stays in the editor when the save is refused", async () => {
    updateCampaignNotes.mockResolvedValue({
      ok: false,
      errors: { notes: [{ key: "invalidType" }] },
    });
    render(<CampaignNotes campaignId={7} notes="<p>Vecchie</p>" />);

    fireEvent.click(screen.getByRole("button", { name: "common.table.edit" }));
    fireEvent.click(screen.getByRole("button", { name: "common.form.save" }));

    await waitFor(() => expect(updateCampaignNotes).toHaveBeenCalled());
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("cancels without saving, back to the read view", () => {
    render(<CampaignNotes campaignId={7} notes="<p>Vecchie</p>" />);

    fireEvent.click(screen.getByRole("button", { name: "common.table.edit" }));
    fireEvent.click(screen.getByRole("button", { name: "common.form.cancel" }));

    expect(updateCampaignNotes).not.toHaveBeenCalled();
    expect(screen.getByText("Vecchie")).toBeInTheDocument();
  });
});
