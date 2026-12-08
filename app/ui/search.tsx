"use client";

import { useDebouncedCallback } from "use-debounce";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

export default function Search({ placeholder }: { placeholder: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common.search");

  const handleSearch = useDebouncedCallback((aTerm: string) => {
    const params = new URLSearchParams(searchParams);

    if (aTerm) {
      params.set("query", aTerm);
      params.set("page", "1");
    } else {
      params.delete("query");
    }

    router.replace(`${pathname}?${params.toString()}`);
  }, 300);

  return (
    <div className="relative flex flex-1 shrink-0">
      <label htmlFor="search" className="sr-only">
        {t("label")}
      </label>
      <input
        // The sr-only <label> above declares htmlFor="search"; without this id
        // it pointed at nothing, so the field had no accessible name and
        // getByLabel could not find it (TD-15).
        id="search"
        className="peer block w-full rounded-md border border-rule-strong bg-surface-raised py-[9px] pl-10 text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus"
        placeholder={placeholder}
        defaultValue={searchParams.get("query")?.toString()}
        onChange={(e) => {
          handleSearch(e.target.value);
        }}
      />
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted peer-focus:text-ink" />
    </div>
  );
}
