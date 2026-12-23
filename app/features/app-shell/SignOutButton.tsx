import { PowerIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cookies } from "next/headers";

import { PREVIEW_COOKIE } from "@/app/lib/auth/previewCookie";
import { signOut } from "@/auth";

/**
 * Sign-out, in the header's account menu and the mobile drawer (SPEC-037
 * §5.1), and on the 403 page (SPEC-022), where a player's account has no
 * header to find it in. Hand-rolled on purpose: it is a menu row, which no
 * `BaseButton` variant reproduces (`CLAUDE.md`, TD-117).
 */
export default function SignOutButton() {
  const t = useTranslations("common.nav");

  return (
    <form
      action={async () => {
        "use server";
        // SPEC-045: a preview ends with the session, so the next account to
        // sign in on this browser starts in its own view.
        (await cookies()).delete(PREVIEW_COOKIE);
        await signOut({ redirectTo: "/" });
      }}
    >
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-base font-medium text-ink hover:bg-surface-alt hover:text-accent focus-visible:outline-2 focus-visible:outline-focus"
      >
        <PowerIcon className="w-6" aria-hidden="true" />
        {t("signOut")}
      </button>
    </form>
  );
}
