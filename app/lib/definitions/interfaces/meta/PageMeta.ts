import { ReactNode } from "react";
import { ZodType } from "zod";

import SelectOption from "@/app/lib/definitions/types/SelectOption";
import ControlType from "@/app/lib/definitions/types/ControlType";
import FieldType from "@/app/lib/definitions/types/FieldType";

/**
 * What a field's value can look like when it reaches the UI. Arrays are
 * included because `getDataLabel` genuinely accepts them — a multiselect
 * renders all of its chosen labels joined, so `circolo.getDatum` is handed the
 * whole array, not one element, despite what its narrowed declaration says.
 * `null` is included for a table-backed field with no selection (SPEC-006 §7,
 * decision 8) — a real, legitimate value, not a rendering failure.
 */
type MetaDisplayValue = string | number | boolean | number[] | string[] | null;

/**
 * Tables whose rows can back a field's options — closed, like `PlaceKind`.
 * Stayed a union of one (`"faction"`) until SPEC-013 T6 needed four more:
 * `sceneMeta.zoneId`, `sceneCreatureMeta.npcId` and `lootMeta`'s
 * `magicItemId`/`treasureId` are each a plain FK where the referenced table
 * is the membership check, the same shape `faction` already established
 * (SPEC-006 §7). `deities` joined with SPEC-014 T5, for world history's
 * links. `dhDomain` joined with SPEC-021 T3, for a domain card's domain,
 * and `dhClass` with T5, for a subclass's class.
 * See `fetchFieldOptions.ts` for the table read each name maps to.
 */
type OptionTableName =
  | "faction"
  | "zone"
  | "npc"
  | "deities"
  | "magicitems"
  | "treasure"
  | "dhDomain"
  | "dhClass"
  | "dhAdversary"
  | "dhWeapon"
  | "dhArmor"
  | "dhLoot"
  // SPEC-022 T6: the campaigns a record is revealed to; the second offers
  // 5e campaigns only, for the 5e catalogues.
  | "campaign"
  | "dnd5eCampaign";

/**
 * A field's options are either a static list or rows in a table — never
 * both. Declaring both is a compile error rather than a state some
 * consumer has to arbitrate (the same "make the wrong state unrepresentable"
 * argument ADR-0009 used for deriving `navigable` from `kind`).
 *
 * Kept as an intersection with `PageMetaBase` rather than folded into it:
 * rewriting `options` into `{ source: "static", values } | { source: "table",
 * table }` would touch all twenty static declarations for zero behavioural
 * gain (SPEC-006 §7).
 */
interface StaticOptionsMeta {
  options?: SelectOption[];
  optionTable?: never;
  noneOptionKey?: never;
}

interface TableOptionsMeta {
  options?: never;
  optionTable: OptionTableName;
  /**
   * Message key for the form select's "nothing picked" entry. Falls back to
   * the NPC faction's "No faction", the first table-backed field's, which is
   * wrong for any other table (SPEC-021 T4).
   */
  noneOptionKey?: string;
}

type OptionsDeclaration = StaticOptionsMeta | TableOptionsMeta;

interface PageMetaBase {
  /** The field's key: lowercase, and identical to the payload key and DB column. */
  metaField: string;
  controlType: ControlType;
  /** Message key resolved with `t()` at the render boundary — see ADR-0007. */
  labelKey?: string;
  /**
   * Message key, read only for `ControlType.Text` / `ControlType.Textarea` /
   * `ControlType.RichText`.
   */
  placeholderKey?: string;

  /**
   * Message key for a line of help under the control (SPEC-041 §5.1), read
   * only for `ControlType.Textarea` — the one control that renders it today.
   */
  helpKey?: string;

  /**
   * Grows the box beyond its default height (TD-120). Only meaningful when
   * `controlType` is `ControlType.Textarea` or `ControlType.RichText` —
   * declare it on a field that holds long-form prose (a description, "at
   * higher levels" text), not a short one-liner. `InputComponent` reads this
   * and hands it to `TextareaInput` / `RichTextInput`; the control itself
   * never guesses from the field name.
   */
  tall?: boolean;

  /**
   * The DM's alone (SPEC-022 §5): never sent to a player, and a player can
   * neither filter nor sort by it, or the results would leak it. Declared
   * here, on the field, so a column added later says whether it is one;
   * `app/lib/data/visibility/readerQuery.ts` reads it.
   */
  dmOnly?: true;

  /**
   * Value → display label, for fields that genuinely format (rich text,
   * booleans, identity). Optional: an option-backed field (`options` set)
   * displays by resolving through those options — see
   * `app/lib/utils/data/resolveFieldValue.ts` — and does not declare its own
   * `getDatum` (ADR-0007 deletes the closures that used to restate that
   * lookup by hand).
   *
   * Declared with method syntax on purpose. Method parameters are bivariant, so
   * a declaration may narrow to exactly what it handles (`(datum: number)`)
   * while the ~50 call sites, which read a value out of a domain interface,
   * still type-check against the broad input. A property-style signature would
   * be contravariant and force every declaration to accept all three types,
   * which buys nothing: the metadata is authored in one place and the narrow
   * signature is the useful documentation.
   */
  getDatum?(rawValue: MetaDisplayValue, useShortLabel?: boolean): ReactNode;
}

/**
 * A whole-number field. `options`/`optionTable` present when rendered as a
 * select. `defaultValue` and `validator` admit `null` for the table-backed
 * case only: `firstOptionValue` has no list to read from a table, so "no
 * selection" is the honest default, and the FK — not a module-scope
 * `Set` — is what checks membership (SPEC-006 §7).
 */
interface IntegerFieldMeta extends PageMetaBase {
  fieldType: FieldType.integer;
  defaultValue: number | null;
  validator: ZodType<number | null | undefined>;
}

interface StringFieldMeta extends PageMetaBase {
  fieldType: FieldType.string;
  defaultValue: string;
  validator: ZodType<string | undefined>;
}

interface BooleanFieldMeta extends PageMetaBase {
  fieldType: FieldType.boolean;
  defaultValue: boolean;
  validator: ZodType<boolean | undefined>;
}

/** A multi-select field. The value is an array; `getDatum` renders one element. */
interface ArrayFieldMeta extends PageMetaBase {
  fieldType: FieldType.array;
  defaultValue: number[] | string[];
  validator: ZodType<number[] | string[] | undefined>;
}

/**
 * One field's declaration, discriminated on `fieldType` so that `defaultValue`
 * and `validator` cannot disagree with it. Before TD-08 both were `any`, and
 * `fieldType: FieldType.array` with `validator: z.string()` type-checked
 * happily — the metadata layer's central invariant was unenforced.
 */
type PageMeta = (
  IntegerFieldMeta | StringFieldMeta | BooleanFieldMeta | ArrayFieldMeta
) &
  OptionsDeclaration;

export default PageMeta;
export type { MetaDisplayValue, OptionTableName };
