"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createFaction from "@/app/lib/data/faction/createFaction";
import updateFaction from "@/app/lib/data/faction/updateFaction";
import Faction from "@/app/lib/definitions/interfaces/faction/Faction";
import PageType from "@/app/lib/definitions/types/PageType";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface FactionFormProps {
  formData?: Faction;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: Faction) => void) | undefined;
  /** The campaigns a record can be revealed to (SPEC-022 T6). */
  optionBundle?: OptionBundle | undefined;
}

export default function FactionForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: FactionFormProps) {
  const t = useTranslations("factions.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<Faction>
      pageType={PageType.Faction}
      formData={formData}
      optionBundle={optionBundle}
      mutations={{ create: createFaction, update: updateFaction }}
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
          <FormSection title={s("identity")}>
            <div>{field("name")}</div>
            <div>{field("searchAliases")}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field("description")}</div>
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
