"use client";

import { useTranslations } from "next-intl";

import createDhClassFeature from "@/app/lib/data/dhClasses/createDhClassFeature";
import updateDhClassFeature from "@/app/lib/data/dhClasses/updateDhClassFeature";
import deleteDhClassFeatureById from "@/app/lib/data/dhClasses/deleteDhClassFeatureById";
import reorderDhClassFeatures from "@/app/lib/data/dhClasses/reorderDhClassFeatures";
import DhClassFeature from "@/app/lib/definitions/interfaces/daggerheart/DhClassFeature";
import InlineOrderedList from "@/app/features/daggerheart/shared/InlineOrderedList";

import DhFeatureForm from "./DhFeatureForm";
import DhFeatureSummary from "./DhFeatureSummary";

/**
 * A class's features, in order, edited inline on the class's edit dialog
 * (SPEC-021 §5.4, ADR-0011). A class keeps at least one feature: the last
 * one's delete is refused by `deleteDhClassFeatureById`, and the refusal is
 * shown.
 */
export default function DhClassFeatureList({
  classId,
  features,
}: {
  classId: number;
  /** In position order. */
  features: DhClassFeature[];
}) {
  const t = useTranslations();
  return (
    <InlineOrderedList
      items={features}
      copy={{
        title: t("dhClasses.features.title"),
        addButton: t("dhClasses.features.addButton"),
        moveUp: (name) => t("dhClasses.features.moveUp", { name }),
        moveDown: (name) => t("dhClasses.features.moveDown", { name }),
        deleteRefused: t("common.fieldErrors.classNeedsFeature"),
      }}
      renderItem={(feature) => <DhFeatureSummary feature={feature} />}
      renderForm={(feature, onDone) => (
        <DhFeatureForm
          {...(feature && { initial: feature })}
          save={({ name, text }) =>
            feature
              ? updateDhClassFeature({ id: feature.id, name, text })
              : createDhClassFeature({
                  classId,
                  position: features.length + 1,
                  name,
                  text,
                })
          }
          submitLabel={t("dhClasses.features.saveButton")}
          onCancel={onDone}
          onSaved={onDone}
        />
      )}
      reorder={(orderedIds) => reorderDhClassFeatures(classId, orderedIds)}
      remove={deleteDhClassFeatureById}
    />
  );
}
