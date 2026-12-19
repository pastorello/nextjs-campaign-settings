"use client";

import { useTranslations } from "next-intl";

import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDate from "./WorldDate";

/** Always mounted, so a screen reader announces the date as it forms. */
export default function WorldDatePreview({
  universalDay,
  hour,
  system,
}: {
  universalDay: number | null;
  hour: number | null;
  system: DateSystem;
}) {
  const t = useTranslations("calendar.input");
  return (
    <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
      {universalDay !== null && (
        <>
          {t("preview")}{" "}
          <WorldDate universalDay={universalDay} hour={hour} system={system} />
        </>
      )}
    </p>
  );
}
