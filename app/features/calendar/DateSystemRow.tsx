"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import { Tag } from "@/app/components/labels/Tag";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";

/**
 * One date system in the panel: its name and badges, how its years read,
 * and its actions. The universal count and the default offer no delete:
 * the actions refuse both, and a button that can only fail is noise.
 */
export default function DateSystemRow({
  system,
  onSetDefault,
  onEdit,
  onDelete,
}: {
  system: DateSystem;
  onSetDefault: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations();
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-rule bg-surface-raised px-3 py-2 text-sm">
      <div className="flex-1">
        <p>
          <span className="font-medium">{system.name}</span>
          {system.isUniversal && (
            <Tag tone="muted" className="ml-2">
              {t("calendar.systems.universalBadge")}
            </Tag>
          )}
          {system.isDefault && (
            <Tag className="ml-2">{t("calendar.systems.defaultBadge")}</Tag>
          )}
        </p>
        <DateSystemYears system={system} />
      </div>
      <div className="flex items-center gap-1">
        {!system.isDefault && (
          <Button onClick={onSetDefault} variant="secondary">
            {t("calendar.systems.setDefaultButton")}
          </Button>
        )}
        <Button onClick={onEdit} variant="secondary">
          {t("common.table.edit")}
        </Button>
        {!system.isUniversal && !system.isDefault && (
          <Button onClick={onDelete} variant="danger">
            {t("common.form.delete")}
          </Button>
        )}
      </div>
    </li>
  );
}

function DateSystemYears({ system }: { system: DateSystem }) {
  const t = useTranslations("calendar.systems");
  if (system.isUniversal) {
    return (
      <>
        <p className="text-ink-muted">
          {t("universalYearLabel", {
            afterLabel: system.afterLabel,
            afterAbbrev: system.afterAbbrev,
          })}
        </p>
        <p className="text-ink-muted">{t("universalNote")}</p>
      </>
    );
  }
  return (
    <>
      <p className="text-ink-muted">
        {t("anchor", {
          event: system.anchorEvent ?? "",
          year: system.anchorYear,
        })}
      </p>
      <p className="text-ink-muted">
        {t("yearLabels", {
          afterLabel: system.afterLabel,
          afterAbbrev: system.afterAbbrev,
          beforeLabel: system.beforeLabel ?? "",
          beforeAbbrev: system.beforeAbbrev ?? "",
        })}
      </p>
    </>
  );
}
