import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useRecordFormHandlers } from "../forms/RecordFormHandlers";

import { EditRecordDialog } from ".";

function DemoForm() {
  const handlers = useRecordFormHandlers();
  return (
    <>
      <button type="button" onClick={handlers?.onCancel}>
        cancel
      </button>
      <button type="button" onClick={() => handlers?.onSaveFinished({})}>
        save
      </button>
    </>
  );
}

function renderDialog() {
  render(
    <EditRecordDialog
      triggerLabel="Modifica"
      ariaLabel="Modifica Palla di fuoco"
      title="Modifica incantesimo"
    >
      <DemoForm />
    </EditRecordDialog>
  );
  return screen.getByRole("button", { name: "Modifica Palla di fuoco" });
}

describe("EditRecordDialog", () => {
  it("renders only its trigger until opened", () => {
    renderDialog();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("save")).not.toBeInTheDocument();
  });

  it("opens the form in a dialog named by its title", () => {
    fireEvent.click(renderDialog());

    const dialog = screen.getByRole("dialog", {
      name: "Modifica incantesimo",
    });
    expect(within(dialog).getByText("save")).toBeInTheDocument();
  });

  it.each(["save", "cancel"])("closes when the form reports %s", (action) => {
    fireEvent.click(renderDialog());

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: action })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
