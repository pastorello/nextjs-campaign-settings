"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createTreasure from "@/app/lib/data/treasure/createTreasure";
import updateTreasure from "@/app/lib/data/treasure/updateTreasure";
import Treasure from "@/app/lib/definitions/interfaces/treasure/Treasure";
import TreasureMetaField from "@/app/lib/definitions/enums/treasure/TreasureMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

interface TreasureFormProps {
  formData?: Treasure;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: Treasure) => void) | undefined;
}

export default function TreasureForm({
  formData,
  onCancel,
  onSaveFinished,
}: TreasureFormProps) {
  const t = useTranslations("treasure.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<Treasure>
      pageType={PageType.Treasure}
      formData={formData}
      mutations={{ create: createTreasure, update: updateTreasure }}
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
            <div className="sm:col-span-2">{field(TreasureMetaField.name)}</div>
            <div>{field(TreasureMetaField.category)}</div>
            <div>{field(TreasureMetaField.value)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(TreasureMetaField.description)}</div>
          </FormSection>
          <FormSection title={s("image")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field("imageId")}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
