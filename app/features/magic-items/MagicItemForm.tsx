"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createMagicItem from "@/app/lib/data/magicitems/createMagicItem";
import updateMagicItem from "@/app/lib/data/magicitems/updateMagicItem";
import MagicItem from "@/app/lib/definitions/interfaces/magicitem/MagicItem";
import MagicItemMetaField from "@/app/lib/definitions/enums/magicitem/MagicItemMetaField";
import PageType from "@/app/lib/definitions/types/PageType";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface MagicItemFormProps {
  formData?: MagicItem;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: MagicItem) => void) | undefined;
  /** The campaigns a record can be revealed to (SPEC-022 T6). */
  optionBundle?: OptionBundle | undefined;
}

export default function MagicItemForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: MagicItemFormProps) {
  const t = useTranslations("magicItems.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<MagicItem>
      pageType={PageType.MagicItem}
      formData={formData}
      optionBundle={optionBundle}
      mutations={{ create: createMagicItem, update: updateMagicItem }}
      copy={{
        createTitle: t("createTitle"),
        editTitle: t("editTitle"),
        createButton: t("createButton"),
        editButton: t("editButton"),
      }}
      onCancel={onCancel}
      onSaveFinished={onSaveFinished}
      // Alone among the four forms, this one has always allowed submitting an
      // untouched form. Preserved rather than quietly aligned — see
      // EntityForm's prop.
      isDisabledUntilEdited={false}
    >
      {(field) => (
        <Fieldset className="flex flex-col gap-5">
          <FormSection title={s("identity")} columns={2}>
            <div className="sm:col-span-2">
              {field(MagicItemMetaField.name)}
            </div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div>{field(MagicItemMetaField.type)}</div>
            <div>{field(MagicItemMetaField.rarity)}</div>
            <div>{field(MagicItemMetaField.attuned)}</div>
            <div>{field(MagicItemMetaField.consumable)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(MagicItemMetaField.description)}</div>
          </FormSection>
          <FormSection title={s("media")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field("imageId")}</div>
            {/* The campaigns that see this record (SPEC-022 T6). */}
            <div>{field("revealedToDnd5e")}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
