import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import FormErrorSummary from "./FormErrorSummary";

describe("FormErrorSummary (TD-124)", () => {
  it("renders nothing when no field has a message", () => {
    const { container } = render(
      <FormErrorSummary errors={{ name: [], level: undefined }} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("translates each message key under common.fieldErrors, beside the field's label", () => {
    render(
      <FormErrorSummary
        errors={{
          name: [
            { key: "tooShort", values: { minimum: 3 } },
            { key: "invalid" },
          ],
          unknownField: [{ key: "factionNotFound" }],
        }}
      />
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("common.formErrors.title");
    expect(alert).toHaveTextContent(
      "common.fieldErrors.tooShort, common.fieldErrors.invalid"
    );
    // A field with no PageMeta falls back to its raw key.
    expect(alert).toHaveTextContent(
      "unknownField: common.fieldErrors.factionNotFound"
    );
  });

  // SPEC-022: a bespoke form names its own fields.
  it("names a field outside the metadata layer by the label it is given", () => {
    render(
      <FormErrorSummary
        errors={{ email: [{ key: "emailTaken" }] }}
        labels={{ email: "Email" }}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Email: common.fieldErrors.emailTaken"
    );
  });

  // ADR-0011: `title` is also an NPC field in the global registry; a campaign
  // form must name its own (SPEC-044 T13 folded BespokeFormErrorSummary in).
  it("names a field by the domain meta it is given, not the global registry", () => {
    render(
      <FormErrorSummary
        errors={{ title: [{ key: "invalid" }] }}
        meta={{ title: { labelKey: "campaign.fields.title.label" } as never }}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "campaign.fields.title.label: common.fieldErrors.invalid"
    );
  });
});
