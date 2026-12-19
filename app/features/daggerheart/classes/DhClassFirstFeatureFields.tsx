"use client";

import { useTranslations } from "next-intl";

import FormSection from "@/app/components/forms/FormSection";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import DhFeatureMetaField from "@/app/lib/definitions/enums/daggerheart/DhFeatureMetaField";
import dhClassFeatureMeta from "@/app/lib/config/daggerheart/dhClassFeatureMeta";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";

/** The first feature's inputs, keyed as `createDhClass` reports them. */
const firstFeatureMeta = {
  firstFeatureName: dhClassFeatureMeta[DhFeatureMetaField.name],
  firstFeatureText: dhClassFeatureMeta[DhFeatureMetaField.text],
};

export interface DhClassFirstFeature {
  firstFeatureName: string;
  firstFeatureText: string;
}

/**
 * Splits a create's refusal: the first feature's errors belong to its own
 * block, whose labels `EntityForm`'s summary cannot resolve.
 */
export function splitFirstFeatureErrors(errors: FieldErrors) {
  const feature: FieldErrors = {};
  const rest: FieldErrors = {};
  for (const [key, messages] of Object.entries(errors)) {
    if (key in firstFeatureMeta) feature[key] = messages;
    else rest[key] = messages;
  }
  return { feature, rest };
}

/** A new class's first feature, sent with the class in one write. */
export default function DhClassFirstFeatureFields({
  value,
  onChange,
  errors,
}: {
  value: DhClassFirstFeature;
  onChange: (value: DhClassFirstFeature) => void;
  errors: FieldErrors;
}) {
  const t = useTranslations();
  return (
    <FormSection
      title={t("dhClasses.firstFeature.legend")}
      description={t("dhClasses.firstFeature.hint")}
    >
      <FormErrorSummary errors={errors} meta={firstFeatureMeta} />
      <TextInput
        label={t(firstFeatureMeta.firstFeatureName.labelKey)}
        value={value.firstFeatureName}
        onChange={(next) =>
          onChange({ ...value, firstFeatureName: String(next) })
        }
      />
      <RichTextInput
        label={t(firstFeatureMeta.firstFeatureText.labelKey)}
        value={value.firstFeatureText}
        onChange={(next) =>
          onChange({ ...value, firstFeatureText: String(next) })
        }
      />
    </FormSection>
  );
}
