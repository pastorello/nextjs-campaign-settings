"use client";

import { displayFont } from "@/app/ui/fonts";
import {
  AtSymbolIcon,
  KeyIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import { useTranslations } from "next-intl";
import BaseButton from "@/app/ui/buttons/BaseButton";
import { useActionState } from "react";
import { authenticate } from "@/app/lib/actions/authenticate";
import { useSearchParams } from "next/navigation";
import { DEFAULT_GAME_SYSTEM } from "@/app/lib/definitions/GameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";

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
      <div className="flex-1 rounded-lg bg-gray-50 px-6 pb-4 pt-8">
        <h1 className={`${displayFont.className} mb-3 text-2xl`}>
          {t("loginPrompt")}
        </h1>
        <div className="w-full">
          <div>
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="email"
            >
              {t("email")}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="email"
                type="email"
                name="email"
                placeholder={t("emailPlaceholder")}
                required
              />
              <AtSymbolIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
          </div>
          <div className="mt-4">
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="password"
            >
              {t("password")}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="password"
                type="password"
                name="password"
                placeholder={t("passwordPlaceholder")}
                required
                minLength={6}
              />
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
          </div>
        </div>
        <input type="hidden" name="redirectTo" value={callbackUrl} />
        {/* TD-117: was the tutorial's own blue-500 `Button` — the app's only
            other primary action colour, next to `BaseButton`'s violet-600
            everywhere else. `disabled` (not `aria-disabled`) also stops a
            second submit landing mid-request, which the old aria-only
            disable never did. */}
        <BaseButton className="mt-4 w-full" disabled={isPending}>
          {t("submit")}{" "}
          <ArrowRightIcon className="ml-auto h-5 w-5 text-gray-50" />
        </BaseButton>
        <div className="flex h-8 items-end space-x-1">
          {errorMessage && (
            <>
              <ExclamationCircleIcon className="h-5 w-5 text-red-700" />
              <p className="text-sm text-red-700">{errorMessage}</p>
            </>
          )}
        </div>
        {/* SPEC-022 T4: the DM sign-up, inactive until a DM activates it. */}
        <Link
          href="/signup"
          className="mt-4 block text-sm text-blue-700 underline"
        >
          {t("signUpLink")}
        </Link>
      </div>
    </form>
  );
}
