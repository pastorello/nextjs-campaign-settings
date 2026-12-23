import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { refresh, startCampaignPreview, notifyError } = vi.hoisted(() => ({
  refresh: vi.fn(),
  startCampaignPreview: vi.fn<(input: unknown) => Promise<unknown>>(),
  notifyError: vi.fn<(message: string) => void>(),
}));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh }),
}));
vi.mock("@/app/lib/auth/startCampaignPreview", () => ({
  default: startCampaignPreview,
}));
vi.mock("@/app/lib/notifications/notify", () => ({ notifyError }));

import ViewAsPlayersButton from "./ViewAsPlayersButton";

/** Stands in for Next's own boundary, which handles an action's redirect. */
class RedirectBoundary extends Component<{ children: ReactNode }> {
  override state = { redirected: false };
  static getDerivedStateFromError() {
    return { redirected: true };
  }
  override render() {
    return this.state.redirected ? "redirected" : this.props.children;
  }
}

function start() {
  render(
    <RedirectBoundary>
      <ViewAsPlayersButton campaignId={3} />
    </RedirectBoundary>
  );
  fireEvent.click(screen.getByRole("button", { name: "start" }));
}

describe("ViewAsPlayersButton (SPEC-045)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("leaves the redirect of a started preview to Next", async () => {
    startCampaignPreview.mockRejectedValue(
      Object.assign(new Error("NEXT_REDIRECT"), {
        digest: "NEXT_REDIRECT;push;/dashboard/daggerheart;307;",
      })
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    start();

    expect(await screen.findByText("redirected")).toBeInTheDocument();
    expect(startCampaignPreview).toHaveBeenCalledWith({ campaignId: 3 });
    expect(notifyError).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("says so and refreshes when the campaign can no longer be previewed", async () => {
    startCampaignPreview.mockResolvedValue({ ok: false });

    start();

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith("startFailed")
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("says so when starting fails", async () => {
    startCampaignPreview.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    start();

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith("startFailed")
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});
