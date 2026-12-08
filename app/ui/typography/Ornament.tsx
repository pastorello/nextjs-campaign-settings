import clsx from "clsx";

/**
 * The gilt rule with a central lozenge that sits under a page or card title
 * (SPEC-035 §5.3). Pure decoration: hidden from assistive technology.
 */
const Ornament = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 120 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.2"
    className={clsx("h-3 w-30 text-ornament", className)}
  >
    <path d="M0 6h50M70 6h50" />
    <path d="M60 1l5 5-5 5-5-5z" />
  </svg>
);

export default Ornament;
