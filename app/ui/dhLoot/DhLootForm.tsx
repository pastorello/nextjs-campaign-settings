"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhLoot from "@/app/lib/data/dhLoot/createDhLoot";
import updateDhLoot from "@/app/lib/data/dhLoot/updateDhLoot";
import DhLoot from "@/app/lib/definitions/interfaces/daggerheart/DhLoot";
import DhLootMetaField from "@/app/lib/definitions/enums/daggerheart/DhLootMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

const F = DhLootMetaField;

/** Creates or edits a piece of Daggerheart loot (SPEC-029 §5.3). */
export default function DhLootForm({
  formData,
  onCancel,
  onSaveFinished,
}: {
  formData?: DhLoot;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhLoot) => void) | undefined;
}) {
  const t = useTranslations("dhLoot.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhLoot>
      pageType={PageType.DhLoot}
      formData={formData}
      mutations={{ create: createDhLoot, update: updateDhLoot }}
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
            <div>{field(F.kind)}</div>
            <div>{field(F.rarity)}</div>
            <div>{field(F.rollValue)}</div>
            <div>{field(F.origin)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(F.effectText)}</div>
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
