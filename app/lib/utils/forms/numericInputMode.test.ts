import { describe, expect, it } from "vitest";
import { z } from "zod";

import FieldType from "@/app/lib/definitions/types/FieldType";
import type PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";

import numericInputMode from "./numericInputMode";

const integer = (validator: z.ZodType<number | null | undefined>) =>
  ({
    fieldType: FieldType.integer,
    defaultValue: 0,
    validator,
    labelKey: "x",
  }) as unknown as PageMeta;

describe("numericInputMode", () => {
  it("asks for the number pad on a non-negative whole-number field", () => {
    expect(numericInputMode(integer(z.coerce.number().int().min(0)))).toBe(
      "numeric"
    );
    expect(
      numericInputMode(integer(z.coerce.number().int().positive().nullable()))
    ).toBe("numeric");
  });

  it("keeps the full keyboard where a negative number is valid (no minus key on the iOS pad)", () => {
    expect(numericInputMode(integer(z.coerce.number().int()))).toBeUndefined();
  });

  it("leaves text fields and a missing meta alone", () => {
    expect(
      numericInputMode({
        fieldType: FieldType.string,
        defaultValue: "",
        validator: z.string(),
        labelKey: "x",
      } as unknown as PageMeta)
    ).toBeUndefined();
    expect(numericInputMode(undefined)).toBeUndefined();
  });
});
