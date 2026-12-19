"use client";

import { useState } from "react";
import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import createDhClass from "@/app/lib/data/dhClasses/createDhClass";
import updateDhClass from "@/app/lib/data/dhClasses/updateDhClass";
import DhClass from "@/app/lib/definitions/interfaces/daggerheart/DhClass";
import DhClassMetaField from "@/app/lib/definitions/enums/daggerheart/DhClassMetaField";
import DhFeatureMetaField from "@/app/lib/definitions/enums/daggerheart/DhFeatureMetaField";
import dhClassFeatureMeta from "@/app/lib/config/daggerheart/dhClassFeatureMeta";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import MutationResult from "@/app/lib/definitions/types/MutationResult";

import DhClassFeatureList from "./DhClassFeatureList";

interface DhClassFormProps {
  formData?: DhClass;
  optionBundle?: OptionBundle | undefined;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhClass) => void) | undefined;
}

/** The first feature's inputs, keyed as `createDhClass` reports them. */
const firstFeatureMeta = {
  firstFeatureName: dhClassFeatureMeta[DhFeatureMetaField.name],
  firstFeatureText: dhClassFeatureMeta[DhFeatureMetaField.text],
};

/**
 * Splits a create's refusal: the first feature's errors belong to its own
 * block, whose labels `EntityForm`'s summary cannot resolve.
 */
function splitFirstFeatureErrors(errors: FieldErrors) {
  const feature: FieldErrors = {};
  const rest: FieldErrors = {};
  for (const [key, messages] of Object.entries(errors)) {
    if (key in firstFeatureMeta) feature[key] = messages;
    else rest[key] = messages;
  }
  return { feature, rest };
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

  const [firstFeatureName, setFirstFeatureName] = useState("");
  const [firstFeatureText, setFirstFeatureText] = useState("");
  const [firstFeatureErrors, setFirstFeatureErrors] = useState<FieldErrors>({});

  const create = async (page: DhClass): Promise<MutationResult> => {
    const result = await createDhClass({
      ...page,
      firstFeatureName,
      firstFeatureText,
    });
    if (result.ok) return result;
    const { feature, rest } = splitFirstFeatureErrors(result.errors);
    setFirstFeatureErrors(feature);
    return { ok: false, errors: rest };
  };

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
              <FormSection
                title={t("dhClasses.firstFeature.legend")}
                description={t("dhClasses.firstFeature.hint")}
              >
                <FormErrorSummary
                  errors={firstFeatureErrors}
                  meta={firstFeatureMeta}
                />
                <TextInput
                  label={t(firstFeatureMeta.firstFeatureName.labelKey)}
                  value={firstFeatureName}
                  onChange={(value) => setFirstFeatureName(String(value))}
                />
                <RichTextInput
                  label={t(firstFeatureMeta.firstFeatureText.labelKey)}
                  value={firstFeatureText}
                  onChange={(value) => setFirstFeatureText(String(value))}
                />
              </FormSection>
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
