import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DownloadLink } from ".";

describe("DownloadLink", () => {
  it("is a plain anchor that downloads", () => {
    render(<DownloadLink href="/api/export">Export</DownloadLink>);
    const link = screen.getByRole("link", { name: "Export" });
    expect(link).toHaveAttribute("href", "/api/export");
    expect(link).toHaveAttribute("download");
  });
});
