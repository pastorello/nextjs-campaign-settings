"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import updateDhClass from "@/app/lib/data/dhClasses/updateDhClass";
import DhClass from "@/app/lib/definitions/interfaces/daggerheart/DhClass";
import DhClassMetaField from "@/app/lib/definitions/enums/daggerheart/DhClassMetaField";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

import DhClassFeatureList from "./DhClassFeatureList";
import DhClassFirstFeatureFields from "./DhClassFirstFeatureFields";
import useDhClassCreate from "./hooks/useDhClassCreate";

interface DhClassFormProps {
  formData?: DhClass;
  optionBundle?: OptionBundle | undefined;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhClass) => void) | undefined;
}

/**
 * Creates or edits a Daggerheart class (SPEC-021 §5.4). The fields are the
 * metadata layer's; the features are ADR-0011's inline collection. A class
 * has at least one feature, so creating one asks for its first feature
 * (sent with the class, in one write); editing one shows the feature list,
 * outside the form — each feature saves on its own.
 */
export default function DhClassForm({
  formData,
  optionBundle,
  onCancel,
  onSaveFinished,
}: DhClassFormProps) {
  const t = useTranslations();
  const isEditMode = formData !== undefined;

  const { firstFeature, setFirstFeature, firstFeatureErrors, create } =
    useDhClassCreate();

  return (
    <>
      <EntityForm<DhClass>
        pageType={PageType.DhClass}
        formData={formData}
        mutations={{ create, update: updateDhClass }}
        copy={{
          createTitle: t("dhClasses.form.createTitle"),
          editTitle: t("dhClasses.form.editTitle"),
          createButton: t("dhClasses.form.createButton"),
          editButton: t("dhClasses.form.editButton"),
        }}
        optionBundle={optionBundle}
        onCancel={onCancel}
        onSaveFinished={onSaveFinished}
      >
        {(field) => (
          <Fieldset className="flex flex-col gap-5">
            <FormSection title={t("common.form.sections.identity")} columns={2}>
              <div>{field(DhClassMetaField.name)}</div>
              <div>{field(DhClassMetaField.origin)}</div>
              <div className="sm:col-span-2">{field("searchAliases")}</div>
              <div>{field(DhClassMetaField.domainAId)}</div>
              <div>{field(DhClassMetaField.domainBId)}</div>
              <div>{field(DhClassMetaField.startingEvasion)}</div>
              <div>{field(DhClassMetaField.startingHp)}</div>
            </FormSection>
            <FormSection title={t("common.form.sections.description")}>
              <div>{field(DhClassMetaField.description)}</div>
              <div>{field(DhClassMetaField.classItems)}</div>
            </FormSection>
            {/* The cost is fixed, never stored (SPEC-021 §5.4). */}
            <FormSection
              title={t("dhClasses.hopeFeature.legend")}
              description={t("dhClasses.hopeFeature.cost")}
            >
              <div>{field(DhClassMetaField.hopeFeatureName)}</div>
              <div>{field(DhClassMetaField.hopeFeatureText)}</div>
            </FormSection>
            {!isEditMode && (
              <DhClassFirstFeatureFields
                value={firstFeature}
                onChange={setFirstFeature}
                errors={firstFeatureErrors}
              />
            )}
          </Fieldset>
        )}
      </EntityForm>
      {isEditMode && (
        <DhClassFeatureList
          classId={formData.id}
          features={formData.features ?? []}
        />
      )}
    </>
  );
}
