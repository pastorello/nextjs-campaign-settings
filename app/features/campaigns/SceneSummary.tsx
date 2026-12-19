"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import setSceneAwarded from "@/app/lib/data/campaigns/setSceneAwarded";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import { Tag } from "@/app/components/labels/Tag";

import CheckOffControl from "./CheckOffControl";
import SceneRules, { type SceneRulesProps } from "./SceneRules";

type SceneSummaryProps = SceneRulesProps & {
  /** The scene's place name, when it has one. */
  zoneName?: string | null | undefined;
};

/** A scene as read: kind, title, description, rules, place and check-off. */
export default function SceneSummary({
  zoneName,
  ...rules
}: SceneSummaryProps) {
  const t = useTranslations();
  const system = useGameSystem();
  const { scene, rulesSystem } = rules;

  return (
    <div className="grow basis-64">
      <Tag isUppercase className="mr-2">
        {t(`scene.kinds.${scene.kind}`)}
      </Tag>
      <h3 className="inline font-display text-lg font-semibold">
        {scene.title}
      </h3>
      {scene.description && (
        <div className="mt-1 text-sm text-ink-muted">
          {renderRichText(scene.description)}
        </div>
      )}
      <SceneRules {...rules} />
      <p className="mt-1 text-sm">
        {scene.zoneId !== null ? (
          <Link
            href={dashboardPath(system, `/geography?place=${scene.zoneId}`)}
            className="text-accent underline"
          >
            {zoneName ?? t("scene.place.viewMap")}
          </Link>
        ) : (
          <span className="text-ink-muted">{t("scene.place.unassigned")}</span>
        )}
      </p>
      <div className="mt-2 max-w-[140px]">
        <CheckOffControl
          label={
            rulesSystem === "daggerheart"
              ? t("scene.checkOff.played")
              : t("scene.checkOff.label")
          }
          checked={scene.awarded}
          onToggle={(next) => setSceneAwarded(scene.id, next)}
          errorMessage={t("common.checkOff.failed")}
        />
      </div>
    </div>
  );
}
