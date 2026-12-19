"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhArmor from "@/app/lib/data/dhArmor/createDhArmor";
import updateDhArmor from "@/app/lib/data/dhArmor/updateDhArmor";
import DhArmor from "@/app/lib/definitions/interfaces/daggerheart/DhArmor";
import DhArmorMetaField from "@/app/lib/definitions/enums/daggerheart/DhArmorMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

const F = DhArmorMetaField;

/** Creates or edits a Daggerheart armor (SPEC-029 §5.2). */
export default function DhArmorForm({
  formData,
  onCancel,
  onSaveFinished,
}: {
  formData?: DhArmor;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhArmor) => void) | undefined;
}) {
  const t = useTranslations("dhArmor.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhArmor>
      pageType={PageType.DhArmor}
      formData={formData}
      mutations={{ create: createDhArmor, update: updateDhArmor }}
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
            <div>{field(F.origin)}</div>
          </FormSection>
          <FormSection title={s("statistics")} columns={2}>
            <div>{field(F.armorScore)}</div>
            <div>{field(F.major)}</div>
            <div>{field(F.severe)}</div>
          </FormSection>
          <FormSection title={s("features")}>
            <div>{field(F.featureName)}</div>
            <div>{field(F.featureText)}</div>
          </FormSection>
          <FormSection title={s("image")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field(F.imageId)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
