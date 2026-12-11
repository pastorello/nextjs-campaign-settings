"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { useRouter } from "@/i18n/navigation";

// Typing "/" in one of these is text, not the shortcut.
function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

/**
 * The header's search box (SPEC-037 §5.1). It does not search as you type:
 * it submits the term to the existing search page (SPEC-011), which already
 * owns the cross-domain read. "/" focuses it from anywhere on the page.
 */
export default function HeaderSearch() {
  const t = useTranslations("common.nav");
  const system = useGameSystem();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || isEditable(event.target)) return;
      event.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <form
      role="search"
      className="relative w-full md:w-56"
      onSubmit={(event) => {
        event.preventDefault();
        const query = input.current?.value.trim() ?? "";
        router.push({
          pathname: dashboardPath(system, "/search"),
          query: query ? { query } : {},
        });
      }}
    >
      <MagnifyingGlassIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-on-accent"
      />
      <input
        ref={input}
        type="search"
        name="query"
        aria-label={t("searchLabel")}
        aria-keyshortcuts="/"
        placeholder={t("searchPlaceholder")}
        className="min-h-10 w-full rounded-md border border-on-accent/50 bg-accent-strong py-2 pr-8 pl-9 text-base text-on-accent placeholder:text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
      />
      <kbd
        aria-hidden="true"
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded border border-on-accent/60 px-1.5 text-xs text-on-accent"
      >
        /
      </kbd>
    </form>
  );
}
