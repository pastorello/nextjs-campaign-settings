"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";

import { ACCOUNT_MENU_ITEMS, isNavItemShown } from "./navSections";
import useNavLocation from "./useNavLocation";

/**
 * The header below `md` (SPEC-037 §5.3): a menu button that opens a drawer
 * with every section and its pages, so a phone reaches the whole app, not
 * the three icons the sidebar's row used to fit (the critique's finding).
 * `switcher` is the system switch or campaign selector; `footer` the
 * language switch and sign-out. headlessui's `Dialog` traps focus and
 * closes on Esc and on the backdrop.
 */
export default function MobileNav({
  player,
  switcher,
  footer,
}: {
  player: boolean;
  switcher: ReactNode;
  footer: ReactNode;
}) {
  const t = useTranslations("common.nav");
  const { system, pathname, sections, location } = useNavLocation(player);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // Following one of its links closes it.
  if (open && openedAt !== pathname) setOpen(false);

  const itemLink = (key: string, href: string, current: boolean) => (
    <Link
      key={key}
      href={href}
      aria-current={current ? "page" : undefined}
      className={clsx(
        "flex min-h-11 items-center rounded-md px-3 text-lg focus-visible:outline-2 focus-visible:outline-focus",
        current
          ? "bg-surface-raised font-semibold text-accent"
          : "text-ink hover:text-accent"
      )}
    >
      {t(key)}
    </Link>
  );

  return (
    <>
      <button
        type="button"
        aria-label={t("openMenu")}
        aria-expanded={open}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen(true);
        }}
        className="grid size-11 place-items-center rounded-md text-on-accent focus-visible:outline-2 focus-visible:outline-on-accent"
      >
        <Bars3Icon aria-hidden="true" className="size-6" />
      </button>
      {/* Mounted only while open: a closed headlessui Dialog left mounted
          stopped the map's own dialogs from making the page behind them
          inert (found by e2e/player-map.spec.ts). */}
      {open && (
        <Dialog open onClose={setOpen} className="relative z-[1200]">
          <div aria-hidden="true" className="fixed inset-0 bg-ink/45" />
          <DialogPanel className="fixed inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col gap-3 overflow-y-auto bg-surface-sunken p-4 text-ink shadow-xl">
            <div className="flex items-center justify-between">
              <DialogTitle className="font-display text-lg font-semibold">
                {t("menuTitle")}
              </DialogTitle>
              <button
                type="button"
                aria-label={t("closeMenu")}
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center rounded-md hover:text-accent focus-visible:outline-2 focus-visible:outline-focus"
              >
                <XMarkIcon aria-hidden="true" className="size-6" />
              </button>
            </div>
            {switcher}
            <nav aria-label={t("mainLabel")} className="flex flex-col">
              {sections.map((section) => (
                <div
                  key={section.key}
                  role="group"
                  aria-labelledby={`menu-${section.key}`}
                >
                  <p
                    id={`menu-${section.key}`}
                    className="px-3 pt-3 pb-1 font-display text-xs font-semibold tracking-widest text-ink-muted uppercase"
                  >
                    {t(`sections.${section.key}`)}
                  </p>
                  {section.items.map((item) =>
                    itemLink(
                      item.key,
                      dashboardPath(system, item.href),
                      location?.item.key === item.key
                    )
                  )}
                </div>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-2 border-t border-rule pt-3">
              {ACCOUNT_MENU_ITEMS.filter((item) =>
                isNavItemShown(item, system, player)
              ).map((item) =>
                itemLink(
                  item.key,
                  dashboardPath(system, item.href),
                  pathname === dashboardPath(system, item.href)
                )
              )}
              {footer}
            </div>
          </DialogPanel>
        </Dialog>
      )}
    </>
  );
}
