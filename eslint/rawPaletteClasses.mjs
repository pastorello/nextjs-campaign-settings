// SPEC-035 §5.5 / ADR-0022: components use the semantic colour tokens declared
// in `app/styles/global.css`'s `@theme`, never Tailwind's raw palette. This is the
// pattern a raw palette class matches, with or without a variant prefix
// (`hover:bg-gray-50`, `md:text-blue-600`, `bg-white`).
const UTILITIES =
  "bg|text|border|border-[trblxy]|ring|ring-offset|from|via|to|divide|outline|fill|stroke|placeholder|decoration|shadow|accent|caret";
const PALETTE =
  "gray|zinc|slate|stone|neutral|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

export const RAW_PALETTE_CLASS = `(^|[\\s:!'"\`])(${UTILITIES})-((${PALETTE})-(50|[1-9]00|950)|white|black)($|[\\s'"\`!/])`;

const MESSAGE =
  "Raw Tailwind palette class: use a semantic token from app/styles/global.css (SPEC-035, ADR-0022).";

/** @type {import("eslint").Linter.RuleEntry} */
export const rawPaletteRule = [
  "error",
  {
    selector: `Literal[value=/${RAW_PALETTE_CLASS}/]`,
    message: MESSAGE,
  },
  {
    selector: `TemplateElement[value.raw=/${RAW_PALETTE_CLASS}/]`,
    message: MESSAGE,
  },
];
