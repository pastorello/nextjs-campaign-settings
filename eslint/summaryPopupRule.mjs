// SPEC-044 R4: `<details>`/`<summary>` only shows or hides content inside the
// page. A summary that names itself like a button or announces a popup is a
// menu or a dialog in disguise: use a `button` with `popovertarget` instead.
const MESSAGE =
  "<summary> with aria-label/aria-haspopup: a floating menu or dialog is a <button popovertarget>, not <details> (SPEC-044 R4).";

/** @type {import("eslint").Linter.RuleEntry} */
export const summaryPopupRule = [
  "error",
  {
    selector:
      "JSXOpeningElement[name.name='summary'] > JSXAttribute[name.name=/^aria-(label|labelledby|haspopup|expanded)$/]",
    message: MESSAGE,
  },
];
