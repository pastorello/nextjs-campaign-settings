"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDeity from "@/app/lib/data/deities/createDeity";
import updateDeity from "@/app/lib/data/deities/updateDeity";
import PageType from "@/app/lib/definitions/types/PageType";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";

interface DeityFormProps {
  formData?: Deity;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: Deity) => void) | undefined;
  /** The campaigns a record can be revealed to (SPEC-022 T6). */
  optionBundle?: OptionBundle | undefined;
}

export default function DeityForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: DeityFormProps) {
  const t = useTranslations("deities.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<Deity>
      pageType={PageType.Deity}
      formData={formData}
      optionBundle={optionBundle}
      mutations={{ create: createDeity, update: updateDeity }}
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
            <div className="sm:col-span-2">{field(DeityMetaField.name)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div>{field(DeityMetaField.deityTitle)}</div>
            <div>{field(DeityMetaField.deityRank)}</div>
            <div>{field(DeityMetaField.deityType)}</div>
            <div>{field(DeityMetaField.deityClass)}</div>
            <div>{field(DeityMetaField.alignment)}</div>
            <div>{field(DeityMetaField.alignmentDomain)}</div>
          </FormSection>
          <FormSection title={s("symbols")} columns={2}>
            <div>{field(DeityMetaField.celestialBody)}</div>
            <div>{field(DeityMetaField.tarotCard)}</div>
            <div>{field(DeityMetaField.color)}</div>
            <div>{field(DeityMetaField.element)}</div>
            <div className="sm:col-span-2">{field(DeityMetaField.meaning)}</div>
            <div className="sm:col-span-2">
              {field(DeityMetaField.holidays)}
            </div>
            <div className="sm:col-span-2">
              {field(DeityMetaField.tradition)}
            </div>
          </FormSection>
          <FormSection title={s("media")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field("imageId")}</div>
            {/* The campaigns that see this record (SPEC-022 T6). */}
            <div>{field("revealedTo")}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
