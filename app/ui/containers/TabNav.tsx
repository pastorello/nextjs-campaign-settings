import clsx from "clsx";

import { Link } from "@/i18n/navigation";

export interface TabNavItem {
  key: string;
  label: string;
  href: string;
}

/**
 * A page's tabs as links (SPEC-037 §5.7, the campaign page): each tab is
 * its own URL, so a reload or a shared link reopens it, and the server
 * renders only the open one. Links, not an ARIA `tablist`: they navigate,
 * so the current one carries `aria-current="page"`, underlined in accent
 * with a heavier weight (colour is not the only signal).
 */
const TabNav = ({
  label,
  items,
  current,
}: {
  label: string;
  items: TabNavItem[];
  current: string;
}) => (
  <nav aria-label={label} className="border-b border-rule">
    <ul className="flex flex-wrap gap-x-6">
      {items.map(({ key, label: itemLabel, href }) => {
        const isCurrent = key === current;
        return (
          <li key={key}>
            <Link
              href={href}
              aria-current={isCurrent ? "page" : undefined}
              className={clsx(
                "-mb-px inline-flex min-h-11 items-center border-b-2 px-1 font-semibold",
                isCurrent
                  ? "border-accent text-accent"
                  : "border-transparent text-ink-muted hover:text-ink"
              )}
            >
              {itemLabel}
            </Link>
          </li>
        );
      })}
    </ul>
  </nav>
);

export default TabNav;
