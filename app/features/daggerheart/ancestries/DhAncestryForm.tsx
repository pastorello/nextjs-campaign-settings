"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhAncestry from "@/app/lib/data/dhAncestries/createDhAncestry";
import updateDhAncestry from "@/app/lib/data/dhAncestries/updateDhAncestry";
import DhAncestry from "@/app/lib/definitions/interfaces/daggerheart/DhAncestry";
import DhAncestryMetaField from "@/app/lib/definitions/enums/daggerheart/DhAncestryMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

interface DhAncestryFormProps {
  formData?: DhAncestry;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhAncestry) => void) | undefined;
}

/** A Daggerheart ancestry's form (SPEC-027 T2): its two features in order. */
export default function DhAncestryForm({
  formData,
  onCancel,
  onSaveFinished,
}: DhAncestryFormProps) {
  const t = useTranslations("dhAncestries.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhAncestry>
      pageType={PageType.DhAncestry}
      formData={formData}
      mutations={{ create: createDhAncestry, update: updateDhAncestry }}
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
            <div>{field(DhAncestryMetaField.name)}</div>
            <div>{field(DhAncestryMetaField.origin)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(DhAncestryMetaField.description)}</div>
          </FormSection>
          <FormSection title={s("features")}>
            <div>{field(DhAncestryMetaField.featureAName)}</div>
            <div>{field(DhAncestryMetaField.featureAText)}</div>
            <div>{field(DhAncestryMetaField.featureBName)}</div>
            <div>{field(DhAncestryMetaField.featureBText)}</div>
          </FormSection>
          <FormSection title={s("image")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field(DhAncestryMetaField.imageId)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
