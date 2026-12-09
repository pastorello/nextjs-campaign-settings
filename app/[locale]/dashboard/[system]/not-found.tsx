import { getTranslations } from "next-intl/server";
import { FaceFrownIcon } from "@heroicons/react/24/outline";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import { DEFAULT_GAME_SYSTEM } from "@/app/lib/definitions/GameSystem";

// `not-found.js` components take no props (Next docs), so the route's own
// `system` param isn't available here even though this file sits inside the
// `[system]` segment — same reasoning as `app/not-found.tsx`.
export default async function NotFound() {
  const t = await getTranslations("common.notFound");

  return (
    <main className="flex h-full flex-col items-center justify-center gap-2">
      <FaceFrownIcon className="w-10 text-ink-muted" />
      <h2 className="font-display text-xl font-semibold">{t("title")}</h2>
      <p>{t("description")}</p>
      <Link
        href={dashboardPath(DEFAULT_GAME_SYSTEM)}
        className="mt-4 rounded-md bg-accent px-4 py-2 text-sm text-on-accent transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {t("goBack")}
      </Link>
    </main>
  );
}
