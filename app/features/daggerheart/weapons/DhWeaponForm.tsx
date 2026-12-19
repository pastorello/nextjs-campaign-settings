"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhWeapon from "@/app/lib/data/dhWeapons/createDhWeapon";
import updateDhWeapon from "@/app/lib/data/dhWeapons/updateDhWeapon";
import DhWeapon from "@/app/lib/definitions/interfaces/daggerheart/DhWeapon";
import DhWeaponMetaField from "@/app/lib/definitions/enums/daggerheart/DhWeaponMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

const F = DhWeaponMetaField;

/** Creates or edits a Daggerheart weapon (SPEC-029 §5.1). */
export default function DhWeaponForm({
  formData,
  onCancel,
  onSaveFinished,
}: {
  formData?: DhWeapon;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhWeapon) => void) | undefined;
}) {
  const t = useTranslations("dhWeapons.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhWeapon>
      pageType={PageType.DhWeapon}
      formData={formData}
      mutations={{ create: createDhWeapon, update: updateDhWeapon }}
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
            <div>{field(F.slot)}</div>
            <div>{field(F.trait)}</div>
            <div>{field(F.range)}</div>
            <div>{field(F.burden)}</div>
            <div>{field(F.damageDie)}</div>
            <div>{field(F.damageBonus)}</div>
            <div className="sm:col-span-2">{field(F.damageType)}</div>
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
