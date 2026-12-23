import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push, refresh, endCampaignPreview, notifyError } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  endCampaignPreview: vi.fn<() => Promise<void>>(),
  notifyError: vi.fn<(message: string) => void>(),
}));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));
vi.mock("@/app/lib/auth/endCampaignPreview", () => ({
  default: endCampaignPreview,
}));
vi.mock("@/app/lib/notifications/notify", () => ({ notifyError }));

import ExitPreviewButton from "./ExitPreviewButton";

describe("ExitPreviewButton (SPEC-045)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    endCampaignPreview.mockResolvedValue(undefined);
  });

  it("ends the preview, then opens the page it returns to", async () => {
    render(<ExitPreviewButton returnTo="/dashboard/dnd5e/campaign/3" />);

    fireEvent.click(screen.getByRole("button", { name: "exit" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/dashboard/dnd5e/campaign/3")
    );
    expect(endCampaignPreview).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reloads the same page when it has none to return to", async () => {
    render(<ExitPreviewButton />);

    fireEvent.click(screen.getByRole("button", { name: "exit" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
  });

  it("says so and stays when the preview could not be ended", async () => {
    endCampaignPreview.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ExitPreviewButton returnTo="/x" />);

    fireEvent.click(screen.getByRole("button", { name: "exit" }));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith("exitFailed"));
    expect(push).not.toHaveBeenCalled();
  });
});
