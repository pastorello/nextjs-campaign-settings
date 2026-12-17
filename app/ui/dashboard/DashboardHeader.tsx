import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import type Viewer from "@/app/lib/auth/Viewer";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";

import CampaignSettingsLogo from "../icons/CampaignSettingsLogo";
import AccountMenu from "./AccountMenu";
import CampaignSelector from "./CampaignSelector";
import HeaderSearch from "./HeaderSearch";
import HeaderSections from "./HeaderSections";
import LocaleSwitcher from "./LocaleSwitcher";
import MobileNav from "./MobileNav";
import SectionItems from "./SectionItems";
import SignOutButton from "./SignOutButton";
import SystemSwitcher from "./SystemSwitcher";
import type { SelectTone } from "./selectTone";

/**
 * The dashboard's two-row header (SPEC-037 §5.1), which replaced the
 * sidebar: sections, search, the system switch and the account on a red
 * band, the current section's pages under it. Below `md` the band is a bar
 * whose menu opens a drawer with all of it (§5.3).
 */
export default async function DashboardHeader({
  viewer,
  system,
  quickReference,
}: {
  viewer: Viewer;
  system: GameSystem;
  /**
   * The quick-reference panel's button and drawer (SPEC-040 §5.3), beside
   * the search on every width; the layout passes it for a DM only.
   */
  quickReference?: ReactNode;
}) {
  const t = await getTranslations("common.nav");
  // SPEC-022 T7: a player gets the pages open to them, and in place of the
  // system switch, the campaign they are viewing, which decides the system.
  const player = viewer.kind === "player";

  // Native on a phone (the drawer), styled on a desktop: the DM's choice,
  // 2026-12-16 (`HeaderSelect`).
  const switcher = (tone: SelectTone, native: boolean) =>
    viewer.kind === "dm" ? (
      <SystemSwitcher tone={tone} native={native} />
    ) : (
      viewer.campaigns.length > 1 && (
        <CampaignSelector
          campaigns={viewer.campaigns}
          currentId={viewer.campaign?.id ?? null}
          tone={tone}
          native={native}
        />
      )
    );
  const accountFooter = (native: boolean) => (
    <>
      <LocaleSwitcher native={native} />
      <div className="mt-2">
        <SignOutButton />
      </div>
    </>
  );

  return (
    <header className="border-b border-rule bg-surface-sunken">
      <div className="flex items-center gap-2 bg-accent px-2 py-2 text-on-accent md:flex-wrap md:gap-4 md:px-8">
        <div className="md:hidden">
          <MobileNav
            player={player}
            switcher={switcher("panel", true)}
            footer={accountFooter(true)}
          />
        </div>
        <Link
          href="/"
          className="flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent md:flex-none"
        >
          <CampaignSettingsLogo size="sm" />
        </Link>
        <div className="hidden md:block md:flex-1">
          <HeaderSections player={player} />
        </div>
        <div className="hidden md:block">
          <HeaderSearch />
        </div>
        {quickReference}
        <div className="hidden md:block md:w-44">{switcher("band", false)}</div>
        <div className="hidden md:block">
          <AccountMenu player={player}>{accountFooter(false)}</AccountMenu>
        </div>
        <Link
          href={dashboardPath(system, "/search")}
          aria-label={t("searchLabel")}
          className="grid size-11 place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-on-accent md:hidden"
        >
          <MagnifyingGlassIcon aria-hidden="true" className="size-6" />
        </Link>
      </div>
      <div className="hidden md:block">
        <SectionItems player={player} />
      </div>
    </header>
  );
}
