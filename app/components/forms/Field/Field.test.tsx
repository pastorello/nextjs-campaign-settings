import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Field } from ".";

function renderField(props: { hint?: string; error?: string; id?: string }) {
  render(
    <Field label="Nome" {...props}>
      {(control) => <input {...control} />}
    </Field>
  );
  return screen.getByRole("textbox", { name: "Nome" });
}

describe("Field", () => {
  it("labels its control", () => {
    expect(renderField({})).toBeInTheDocument();
  });

  it("uses the id it is given", () => {
    expect(renderField({ id: "name" })).toHaveAttribute("id", "name");
  });

  it("describes the control with its hint and error, and marks it invalid", () => {
    const input = renderField({ hint: "Come lo chiamano.", error: "Manca." });

    expect(input).toHaveAccessibleDescription("Come lo chiamano. Manca.");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("leaves a valid control without aria-invalid or a description", () => {
    const input = renderField({});

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });
});
