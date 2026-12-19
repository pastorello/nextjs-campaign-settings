"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { serializeDisplayDateSystemCookie } from "@/app/lib/calendar/displayDateSystemCookie";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import { useRouter } from "@/i18n/navigation";
import Select from "@/app/features/records/forms/inputs/Select";

interface DateSystemToggleProps {
  /** Every date system, as `fetchDateSystems` returns them. */
  systems: readonly DateSystem[];
  /** The system dates are shown in now, resolved server-side. */
  selectedId: number;
}

/**
 * "Show dates in": the per-viewer choice of date system (SPEC-014 §5.2).
 * It stores the choice in a cookie (`displayDateSystemCookie.ts` says why
 * not `localStorage`) and refreshes, so the Server Components re-render
 * every date in the chosen system. Nothing is written to the database — the
 * world default is the DM's setting on `/world/calendar`, not this.
 */
export default function DateSystemToggle({
  systems,
  selectedId,
}: DateSystemToggleProps) {
  const t = useTranslations("calendar.toggle");
  const router = useRouter();
  const [value, setValue] = useState(selectedId);

  return (
    <div className="w-56">
      <Select
        ariaLabel={t("label")}
        value={value}
        shouldKeepOrder
        options={systems.map((system) => ({
          value: system.id,
          label: system.name,
        }))}
        onChange={(next) => {
          const systemId = Number(next);
          if (!systems.some((system) => system.id === systemId)) return;
          setValue(systemId);
          try {
            document.cookie = serializeDisplayDateSystemCookie(systemId);
          } catch {
            // Cookies blocked (a sandboxed frame): the choice lasts only
            // until the refresh below re-renders with the default. Nothing to
            // report — the dates stay readable either way.
          }
          router.refresh();
        }}
      />
    </div>
  );
}
