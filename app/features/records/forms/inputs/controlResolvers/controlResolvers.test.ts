import { describe, expect, it, vi } from "vitest";

import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import type MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import type MetaValue from "@/app/lib/definitions/types/MetaValue";
import NpcMetaField from "@/app/lib/definitions/enums/npc/NpcMetaField";
import controlResolvers from ".";
import { NO_SELECTION } from "./resolveChoiceProps";

const t = (key: string) => `t:${key}`;

const resolve = (
  fieldName: MetaConfigKey,
  value: MetaValue,
  setField = vi.fn()
) => {
  const meta = fieldMeta[fieldName];
  return controlResolvers[meta!.controlType]({
    fieldName,
    meta,
    value,
    setField,
    optionBundle: { faction: [{ value: 3, label: "Brina" }] },
    t,
  });
};

describe("controlResolvers (SPEC-044 T12d)", () => {
  it("gives a long-text box its placeholder and help line", () => {
    expect(resolve("searchAliases", "")).toEqual({
      placeholder: "t:common.fields.searchAliases.placeholder",
      isTall: false,
      help: "t:common.fields.searchAliases.help",
    });
  });

  it("gives the formatted-text editor no help line", () => {
    expect(resolve("description", "")).not.toHaveProperty("help");
  });

  it("gives a one-line text field only its placeholder when it is not numeric", () => {
    const props = resolve("name", "Aldric");
    expect(Object.keys(props)).toEqual(["placeholder"]);
  });

  it("stands a table-backed single select's empty value in with the sentinel", () => {
    const setField = vi.fn();
    const props = resolve(
      NpcMetaField.faction,
      null as unknown as MetaValue,
      setField
    );

    expect(props.value).toBe(NO_SELECTION);
    expect(props.options?.map((option) => option.value)).toEqual([
      NO_SELECTION,
      3,
    ]);
    props.onChange?.(NO_SELECTION);
    expect(setField).toHaveBeenCalledWith(NpcMetaField.faction, null);
  });
});
