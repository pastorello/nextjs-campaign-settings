import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));
vi.mock("@/app/features/app-shell/SignOutButton", () => ({
  default: () => <button type="submit">signOut</button>,
}));
vi.mock("@/app/features/app-shell/ExitPreviewButton", () => ({
  default: () => <button type="button">exit</button>,
}));
const getViewer = vi.fn<() => Promise<unknown>>();
vi.mock("@/app/lib/auth/getViewer", () => ({ default: () => getViewer() }));

import Forbidden from "./forbidden";

describe("Forbidden (SPEC-022)", () => {
  beforeEach(() => {
    getViewer.mockResolvedValue({ kind: "player", userId: "2" });
  });

  it("says the page is not this account's, and offers the way out", async () => {
    render(await Forbidden());

    expect(screen.getByRole("heading", { name: "title" })).toBeInTheDocument();
    expect(screen.getByText("description")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "signOut" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "exit" })).toBeNull();
  });

  it("offers a DM in a preview the way out of it (SPEC-045)", async () => {
    getViewer.mockResolvedValue({
      kind: "player",
      userId: "1",
      preview: true,
    });

    render(await Forbidden());

    expect(screen.getByRole("button", { name: "exit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "signOut" })).toBeInTheDocument();
  });
});
