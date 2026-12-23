import { notFound } from "next/navigation";

import DashboardHeader from "@/app/features/app-shell/DashboardHeader";
import PreviewBar from "@/app/features/app-shell/PreviewBar";
import QuickReferencePanel from "@/app/features/pins/QuickReferencePanel";
import { ReadOnlyViewProvider } from "@/app/features/app-shell/ReadOnlyView";
import getViewer from "@/app/lib/auth/getViewer";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { redirect } from "@/i18n/navigation";

/**
 * Every dashboard page sits under the game-system segment (ADR-0013 rule 2).
 * An unknown system is a 404 here, so nothing below needs to check it again —
 * `proxy.ts` has already inserted the default for URLs that lack one.
 */
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]/dashboard/[system]">) {
  const { locale, system } = await params;
  if (!isGameSystem(system)) notFound();
  // SPEC-022 T7: any active account, since a player now reads some of the
  // dashboard. Which pages is the proxy's to decide (`PLAYER_PAGES`), before
  // anything renders; the sections only the DM ever sees add `requireDmPage`
  // in their own layouts as a second layer (ADR-0020). Without a session (an
  // account disabled since it signed in) this is the login page.
  const viewer = await getViewer();
  if (!viewer) {
    redirect({ href: "/login", locale });
    return null;
  }
  // SPEC-022 §8: a player reaches only the systems of their campaigns. One
  // in no campaign reads the rules catalogues of either.
  if (
    viewer.kind === "player" &&
    viewer.campaigns.length > 0 &&
    !viewer.campaigns.some((campaign) => campaign.system === system)
  ) {
    notFound();
  }

  return (
    // SPEC-037: the header stays in view and only the content pane scrolls,
    // so the map's `h-full` still fills what is left of the screen. A page
    // that marks itself `data-full-height` (the map, SPEC-037 T5) trades the
    // reading margins for a thin one, so the map takes the whole pane.
    <div className="flex h-screen flex-col md:overflow-hidden">
      <div className="flex-none">
        {/* SPEC-045: the DM is previewing a campaign. */}
        {viewer.kind === "player" && viewer.preview && viewer.campaign && (
          <PreviewBar campaign={viewer.campaign} />
        )}
        <DashboardHeader
          viewer={viewer}
          system={system}
          // SPEC-040: the DM's quick-reference panel. Keyed by system, so a
          // system switch closes it and shows the other system's pins.
          quickReference={
            viewer.kind === "dm" && (
              <QuickReferencePanel key={system} system={system} />
            )
          }
        />
      </div>
      <div className="min-h-0 grow p-6 md:overflow-y-auto md:p-12 has-data-full-height:p-3 md:has-data-full-height:p-4">
        <ReadOnlyViewProvider readOnly={viewer.kind === "player"}>
          {children}
        </ReadOnlyViewProvider>
      </div>
    </div>
  );
}
