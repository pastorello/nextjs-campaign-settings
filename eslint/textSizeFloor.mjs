// SPEC-038 §5.1: no text a user reads is below 14px (`text-sm`). EB Garamond's
// low x-height makes 12px hard to read, and the 2026-12-11 design critique set
// 14px as the floor. This is the pattern a sub-14px size class matches, with
// or without a variant prefix or a line-height suffix: `text-xs`,
// `md:text-xs`, `text-xs/5`, and arbitrary values below 14px or 0.875rem
// (`text-[13px]`, `text-[0.75rem]`).
const BELOW_14_PX = "(\\d|1[0-3])(\\.\\d+)?px";
const BELOW_0_875_REM = "0?\\.([0-7]\\d*|8([0-6]\\d*|7([0-4]\\d*)?)?)rem";

export const SMALL_TEXT_CLASS = `(^|[\\s:!'"\`])text-(xs|\\[(${BELOW_14_PX}|${BELOW_0_875_REM})\\])($|[\\s'"\`!/])`;

const MESSAGE =
  "Text below 14px: use text-sm or larger (SPEC-038 §5.1, the 14px floor).";

/** @type {import("eslint").Linter.RuleEntry} */
export const textSizeRule = [
  "error",
  {
    selector: `Literal[value=/${SMALL_TEXT_CLASS}/]`,
    message: MESSAGE,
  },
  {
    selector: `TemplateElement[value.raw=/${SMALL_TEXT_CLASS}/]`,
    message: MESSAGE,
  },
];
