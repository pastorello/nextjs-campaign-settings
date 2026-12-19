"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhAdversary from "@/app/lib/data/dhAdversaries/createDhAdversary";
import updateDhAdversary from "@/app/lib/data/dhAdversaries/updateDhAdversary";
import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import DhAdversaryMetaField from "@/app/lib/definitions/enums/daggerheart/DhAdversaryMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

import DhAdversaryExperienceList from "./DhAdversaryExperienceList";
import DhAdversaryFeatureList from "./DhAdversaryFeatureList";

const F = DhAdversaryMetaField;

/**
 * Creates or edits a Daggerheart adversary (SPEC-028 §5.1). The stat
 * block's fields are the metadata layer's; its experiences and features
 * are ADR-0011's inline rows, shown under the form once the adversary
 * exists — each row saves on its own.
 */
export default function DhAdversaryForm({
  formData,
  onCancel,
  onSaveFinished,
}: {
  formData?: DhAdversary;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhAdversary) => void) | undefined;
}) {
  const t = useTranslations("dhAdversaries.form");
  const s = useTranslations("common.form.sections");

  return (
    <>
      <EntityForm<DhAdversary>
        pageType={PageType.DhAdversary}
        formData={formData}
        mutations={{ create: createDhAdversary, update: updateDhAdversary }}
        copy={{
          createTitle: t("createTitle"),
          editTitle: t("editTitle"),
          createButton: t("createButton"),
          editButton: t("editButton"),
        }}
        onCancel={onCancel}
        onSaveFinished={onSaveFinished}
      >
        {(field) => (
          <Fieldset className="flex flex-col gap-5">
            <FormSection title={s("identity")} columns={2}>
              <div className="sm:col-span-2">{field(F.name)}</div>
              <div className="sm:col-span-2">{field("searchAliases")}</div>
              <div>{field(F.tier)}</div>
              <div>{field(F.adversaryType)}</div>
              <div>{field(F.hordeDensity)}</div>
              <div>{field(F.origin)}</div>
            </FormSection>
            <FormSection title={s("description")}>
              <div>{field(F.description)}</div>
              <div>{field(F.motives)}</div>
            </FormSection>
            <FormSection title={s("statistics")} columns={2}>
              <div>{field(F.difficulty)}</div>
              <div>{field(F.hp)}</div>
              <div>{field(F.majorThreshold)}</div>
              <div>{field(F.severeThreshold)}</div>
              <div>{field(F.stress)}</div>
              <div>{field(F.attackModifier)}</div>
            </FormSection>
            <FormSection title={s("attack")} columns={2}>
              <div>{field(F.attackName)}</div>
              <div>{field(F.attackRange)}</div>
              <div>{field(F.attackDamage)}</div>
              <div>{field(F.attackType)}</div>
            </FormSection>
            <FormSection title={s("image")}>
              {/* The record's one image (SPEC-020 T3). */}
              <div>{field(F.imageId)}</div>
            </FormSection>
          </Fieldset>
        )}
      </EntityForm>
      {formData !== undefined && (
        <>
          <DhAdversaryExperienceList
            adversaryId={formData.id}
            experiences={formData.experiences ?? []}
          />
          <DhAdversaryFeatureList
            adversaryId={formData.id}
            features={formData.features ?? []}
          />
        </>
      )}
    </>
  );
}
