import { BanIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import ExitPreviewButton from "@/app/features/app-shell/ExitPreviewButton";
import SignOutButton from "@/app/features/app-shell/SignOutButton";
import getViewer from "@/app/lib/auth/getViewer";

/**
 * What `forbidden()` renders, with a 403 (SPEC-022): a signed-in account
 * reached a page that is the DM's alone. Usually that is the proxy's rewrite
 * to `access-denied`. It says so and offers the way out, since a player's
 * account has no sidebar to sign out from. It sits at the root layout's
 * segment, so it also catches a `forbidden()` thrown by the dashboard's
 * layout, which a boundary beside that layout would not. A DM previewing a
 * campaign gets the same page (SPEC-045 §9), with the way out of the preview.
 */
export default async function Forbidden() {
  const t = await getTranslations("common.forbidden");
  const viewer = await getViewer();
  const isPreview = viewer?.kind === "player" && viewer.preview === true;

  return (
    <main className="flex h-screen flex-col items-center justify-center gap-2 p-6 text-center">
      <BanIcon className="w-10 text-ink-muted" />
      <h1 className="font-display text-xl font-semibold">{t("title")}</h1>
      <p>{t("description")}</p>
      <div className="mt-4 flex flex-col items-center gap-2">
        {isPreview && <ExitPreviewButton />}
        <SignOutButton />
      </div>
    </main>
  );
}
