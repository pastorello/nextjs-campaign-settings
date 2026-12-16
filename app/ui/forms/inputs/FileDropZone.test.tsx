import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FileDropZone from "./FileDropZone";

// vitest.setup.ts's next-intl mock returns each key as its own text.

const png = () => new File(["png-bytes"], "mappa.png", { type: "image/png" });

describe("FileDropZone (SPEC-038 T2)", () => {
  it("names its hidden file input by its label and draws its own button", () => {
    render(<FileDropZone label="Mappa" onFile={vi.fn()} />);

    const input = screen.getByLabelText("Mappa");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveClass("sr-only");
    expect(screen.getByRole("button", { name: "upload" })).toBeVisible();
    expect(screen.getByText("dropHint")).toBeInTheDocument();
  });

  it("accepts images unless told which files to take", () => {
    const { unmount } = render(<FileDropZone label="Mappa" onFile={vi.fn()} />);
    expect(screen.getByLabelText("Mappa")).toHaveAttribute(
      "accept",
      "image/png,image/jpeg,image/webp"
    );
    unmount();
    render(<FileDropZone label="Archivio" accept=".zip" onFile={vi.fn()} />);
    expect(screen.getByLabelText("Archivio")).toHaveAttribute("accept", ".zip");
  });

  it("hands over a chosen file", () => {
    const onFile = vi.fn();
    render(<FileDropZone label="Mappa" onFile={onFile} />);

    fireEvent.change(screen.getByLabelText("Mappa"), {
      target: { files: [png()] },
    });

    expect(onFile).toHaveBeenCalledWith(
      expect.objectContaining({ name: "mappa.png" })
    );
  });

  it("hands over a dropped file, and ignores one while busy", () => {
    const onFile = vi.fn();
    const { rerender } = render(<FileDropZone onFile={onFile} />);
    const zone = screen.getByTestId("file-drop-zone");

    fireEvent.drop(zone, { dataTransfer: { files: [png()] } });
    expect(onFile).toHaveBeenCalledOnce();

    rerender(<FileDropZone onFile={onFile} busy />);
    fireEvent.drop(zone, { dataTransfer: { files: [png()] } });
    expect(onFile).toHaveBeenCalledOnce();
  });

  it("shows the chosen file's name and a refusal", () => {
    render(
      <FileDropZone
        onFile={vi.fn()}
        fileName="mappa.png"
        error="Formato non supportato"
      />
    );

    expect(screen.getByTestId("file-drop-zone-file-name")).toHaveTextContent(
      "mappa.png"
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Formato non supportato"
    );
  });
});
