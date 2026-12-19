import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${values.name as string}` : key,
}));

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

const { notifySuccess, notifyError } = vi.hoisted(() => ({
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
}));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifySuccess,
  notifyError,
}));

// Modal and ConfirmDeleteForm have their own suites. The dialog's own logic
// — the fetch call, and how it reports success/failure — runs on the
// confirmation, so the stubs expose exactly that: the title, and a button
// that fires `onConfirm`.
vi.mock("./Modal", () => ({
  default: ({
    isOpen,
    title,
    children,
  }: {
    isOpen: boolean;
    title: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        {children}
      </div>
    ) : null,
}));
vi.mock("@/app/features/records/ConfirmDeleteForm", () => ({
  ConfirmDeleteForm: ({
    onConfirm,
    onCancel,
  }: {
    onConfirm: () => void;
    onCancel: () => void;
  }) => (
    <>
      <button type="button" onClick={onConfirm}>
        confirm-delete
      </button>
      <button type="button" onClick={onCancel}>
        cancel
      </button>
    </>
  ),
}));

import DeleteRecordDialog from "./DeleteRecordDialog";

const setIsOpen = vi.fn();

describe("DeleteRecordDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it("names the record in its title, and renders nothing while closed", () => {
    const { rerender } = render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    expect(
      screen.getByRole("dialog", { name: "deleteButton.confirmTitle:Fireball" })
    ).toBeInTheDocument();

    rerender(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen={false}
        setIsOpen={setIsOpen}
      />
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes without deleting on cancel", () => {
    render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("cancel"));

    expect(setIsOpen).toHaveBeenCalledWith(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("deletes, notifies success and refreshes the route on a successful response", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => ({ success: true }),
    } as unknown as Response);

    render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("confirm-delete"));

    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith("/api/spells/1", {
        method: "DELETE",
      })
    );
    expect(notifySuccess).toHaveBeenCalledWith("deleteButton.deleted:Fireball");
    expect(refresh).toHaveBeenCalled();
  });

  it("notifies the server-reported error without refreshing on failure", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => ({ success: false, error: "not found" }),
    } as unknown as Response);

    render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("confirm-delete"));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith("not found"));
    expect(refresh).not.toHaveBeenCalled();
  });

  // SPEC-021 T2: a refusal carrying a catalogue key (a domain still in use)
  // is shown translated, not as the server's English prose.
  it("translates a keyed refusal rather than showing the server's message", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => ({
        success: false,
        error: "Cannot delete domain",
        refusal: { key: "dhDomainInUse", values: { cards: 2, classes: 0 } },
      }),
    } as unknown as Response);

    render(
      <DeleteRecordDialog
        pageName="Veilwright"
        pageId={3}
        pageType={PageType.DhDomain}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("confirm-delete"));

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(
        expect.stringMatching(/^fieldErrors\.dhDomainInUse/)
      )
    );
    expect(global.fetch).toHaveBeenCalledWith("/api/domains/3", {
      method: "DELETE",
    });
  });

  it("falls back to a generic failure message when the server sends none", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => ({ success: false }),
    } as unknown as Response);

    render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("confirm-delete"));

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith("deleteButton.deleteFailed")
    );
  });

  it("notifies a network failure when the fetch itself rejects", async () => {
    vi.mocked(global.fetch).mockRejectedValue(new Error("offline"));

    render(
      <DeleteRecordDialog
        pageName="Fireball"
        pageId={1}
        pageType={PageType.Spell}
        isOpen
        setIsOpen={setIsOpen}
      />
    );
    fireEvent.click(screen.getByText("confirm-delete"));

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith("deleteButton.networkFailed")
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});
