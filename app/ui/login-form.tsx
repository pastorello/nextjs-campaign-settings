"use client";

import { displayFont } from "@/app/ui/fonts";
import {
  AtSymbolIcon,
  KeyIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { authenticate } from "@/app/lib/actions/authenticate";
import { useSearchParams } from "next/navigation";
import { DEFAULT_GAME_SYSTEM } from "@/app/lib/definitions/GameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";
import { Button } from "@/app/components/buttons/Button";

export default function LoginForm() {
  const t = useTranslations("common.auth");
  const searchParams = useSearchParams();
  // Must already name a system: sign-in redirects from a Server Action, and
  // Next resolves that target server-side, so proxy.ts's system redirect
  // would render the page but leave the address bar on the legacy URL.
  const callbackUrl =
    searchParams.get("callbackUrl") || dashboardPath(DEFAULT_GAME_SYSTEM);
  const [errorMessage, formAction, isPending] = useActionState(
    authenticate,
    undefined
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex-1 rounded-lg border border-rule bg-surface-raised px-6 pb-4 pt-8">
        <h1 className={`${displayFont.className} mb-3 text-2xl`}>
          {t("loginPrompt")}
        </h1>
        <div className="w-full">
          <div>
            <label
              className="mb-3 mt-5 block text-sm font-medium text-ink"
              htmlFor="email"
            >
              {t("email")}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-rule-strong bg-surface-raised py-[9px] pl-10 text-sm text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus"
                id="email"
                type="email"
                name="email"
                placeholder={t("emailPlaceholder")}
                required
              />
              <AtSymbolIcon className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted peer-focus:text-ink" />
            </div>
          </div>
          <div className="mt-4">
            <label
              className="mb-3 mt-5 block text-sm font-medium text-ink"
              htmlFor="password"
            >
              {t("password")}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-rule-strong bg-surface-raised py-[9px] pl-10 text-sm text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus"
                id="password"
                type="password"
                name="password"
                placeholder={t("passwordPlaceholder")}
                required
                minLength={6}
              />
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted peer-focus:text-ink" />
            </div>
          </div>
        </div>
        <input type="hidden" name="redirectTo" value={callbackUrl} />
        {/* TD-117: was the tutorial's own blue-500 `Button` — the app's only
            other primary action colour, next to `BaseButton`'s violet-600
            everywhere else. `disabled` (not `aria-disabled`) also stops a
            second submit landing mid-request, which the old aria-only
            disable never did. */}
        <Button className="mt-4 w-full" type="submit" disabled={isPending}>
          {t("submit")}{" "}
          <ArrowRightIcon className="ml-auto size-5 text-on-accent" />
        </Button>
        <div role="alert" className="flex h-8 items-end space-x-1">
          {errorMessage && (
            <>
              <ExclamationCircleIcon
                aria-hidden="true"
                className="size-5 text-danger"
              />
              <p className="text-sm text-danger">{errorMessage}</p>
            </>
          )}
        </div>
        {/* SPEC-022 T4: the DM sign-up, inactive until a DM activates it. */}
        <Link
          href="/signup"
          className="mt-4 block text-sm text-accent underline"
        >
          {t("signUpLink")}
        </Link>
      </div>
    </form>
  );
}
