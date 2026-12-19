"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createSpell from "@/app/lib/data/spells/createSpell";
import updateSpell from "@/app/lib/data/spells/updateSpell";
import PageType from "@/app/lib/definitions/types/PageType";
import Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";

interface SpellFormProps {
  formData?: Spell;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: Spell) => void) | undefined;
}

export default function SpellForm({
  formData,
  onCancel,
  onSaveFinished,
}: SpellFormProps) {
  const t = useTranslations("spells.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<Spell>
      pageType={PageType.Spell}
      formData={formData}
      mutations={{ create: createSpell, update: updateSpell }}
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
            <div className="sm:col-span-2">{field(SpellMetaField.name)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div>{field(SpellMetaField.level)}</div>
            <div>{field(SpellMetaField.classes)}</div>
            <div className="sm:col-span-2">{field(SpellMetaField.circle)}</div>
          </FormSection>
          <FormSection title={s("casting")} columns={2}>
            <div>{field(SpellMetaField.castingTime)}</div>
            <div>{field(SpellMetaField.range)}</div>
            <div>{field(SpellMetaField.components)}</div>
            <div>{field(SpellMetaField.duration)}</div>
            <div className="sm:col-span-2">{field(SpellMetaField.ritual)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(SpellMetaField.description)}</div>
            <div>{field(SpellMetaField.upcast)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
