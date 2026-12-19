"use client";

import HeaderSelect from "./HeaderSelect";
import type { SelectTone } from "./selectTone";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

// Locale names are the language's own endonym, so unlike the rest of the
// UI they are the same value regardless of the active locale (TD-21).
const localeNames: Record<(typeof routing.locales)[number], string> = {
  it: "Italiano",
  en: "English",
};

export default function LocaleSwitcher({
  tone = "panel",
  isNative = false,
}: {
  tone?: SelectTone;
  /** The phone drawer's native control (`HeaderSelect`). */
  isNative?: boolean;
}) {
  const t = useTranslations("common.nav");
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  return (
    <HeaderSelect
      label={t("language")}
      value={locale}
      tone={tone}
      isNative={isNative}
      options={routing.locales.map((availableLocale) => ({
        value: availableLocale,
        label: localeNames[availableLocale],
      }))}
      onChange={(value) => {
        router.replace(
          { pathname, query: Object.fromEntries(searchParams) },
          { locale: value }
        );
      }}
    />
  );
}
