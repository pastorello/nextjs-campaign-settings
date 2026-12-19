"use client";

import { useTranslations } from "next-intl";

import createDhSubclassFeature from "@/app/lib/data/dhSubclasses/createDhSubclassFeature";
import updateDhSubclassFeature from "@/app/lib/data/dhSubclasses/updateDhSubclassFeature";
import deleteDhSubclassFeatureById from "@/app/lib/data/dhSubclasses/deleteDhSubclassFeatureById";
import reorderDhSubclassFeatures from "@/app/lib/data/dhSubclasses/reorderDhSubclassFeatures";
import DhSubclassFeature from "@/app/lib/definitions/interfaces/daggerheart/DhSubclassFeature";
import DhSubclassFeatureTier from "@/app/lib/definitions/enums/daggerheart/DhSubclassFeatureTier";
import groupFeaturesByTier from "@/app/lib/utils/daggerheart/groupFeaturesByTier";
import DhFeatureForm from "@/app/features/daggerheart/classes/DhFeatureForm";
import DhFeatureSummary from "@/app/features/daggerheart/classes/DhFeatureSummary";
import InlineOrderedList from "@/app/features/daggerheart/shared/InlineOrderedList";

async function removeFeature(id: number) {
  await deleteDhSubclassFeatureById(id);
  return { ok: true as const };
}

/**
 * A subclass's features, grouped foundation / specialization / mastery and
 * ordered within each tier, edited inline on the subclass's edit dialog
 * (SPEC-021 §5.5, ADR-0011). Moving up or down stays within the tier; a
 * feature changed to another tier goes to the end of that tier.
 */
export default function DhSubclassFeatureList({
  subclassId,
  features,
}: {
  subclassId: number;
  features: DhSubclassFeature[];
}) {
  const t = useTranslations();
  const groups = groupFeaturesByTier(features);
  const tierSize = (tier: DhSubclassFeatureTier) =>
    groups.find(([groupTier]) => groupTier === tier)?.[1].length ?? 0;

  return (
    <section aria-labelledby="dh-subclass-features-title" className="p-4">
      <h2
        id="dh-subclass-features-title"
        className="mb-2 text-lg font-semibold"
      >
        {t("dhSubclasses.features.title")}
      </h2>
      {groups.map(([tier, rows]) => (
        <InlineOrderedList
          key={tier}
          items={rows}
          headingLevel={3}
          className="mb-4"
          testId={`tier-${tier}`}
          copy={{
            title: t(`dhSubclasses.tiers.${tier}`),
            addButton: t("dhSubclasses.features.addButton"),
            addButtonLabel: t("dhSubclasses.features.addToTier", {
              tier: t(`dhSubclasses.tiers.${tier}`),
            }),
            moveUp: (name) => t("dhClasses.features.moveUp", { name }),
            moveDown: (name) => t("dhClasses.features.moveDown", { name }),
            empty: t("dhSubclasses.features.emptyTier"),
          }}
          renderItem={(feature) => <DhFeatureSummary feature={feature} />}
          renderForm={(feature, onDone) => (
            <DhFeatureForm
              hasTier
              initial={feature ?? { tier }}
              save={(values) =>
                feature
                  ? updateDhSubclassFeature({
                      id: feature.id,
                      name: values.name,
                      text: values.text,
                      // A new tier takes the feature to its end.
                      ...(values.tier !== feature.tier && {
                        tier: values.tier,
                        position: tierSize(values.tier) + 1,
                      }),
                    })
                  : createDhSubclassFeature({
                      subclassId,
                      tier: values.tier,
                      position: tierSize(values.tier) + 1,
                      name: values.name,
                      text: values.text,
                    })
              }
              submitLabel={t("dhSubclasses.features.saveButton")}
              onCancel={onDone}
              onSaved={onDone}
            />
          )}
          reorder={(orderedIds) =>
            reorderDhSubclassFeatures(subclassId, tier, orderedIds)
          }
          remove={removeFeature}
        />
      ))}
    </section>
  );
}
