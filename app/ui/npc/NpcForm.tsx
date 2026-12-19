"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createNpc from "@/app/lib/data/npc/createNpc";
import updateNpc from "@/app/lib/data/npc/updateNpc";
import PageType from "@/app/lib/definitions/types/PageType";
import NpcItem from "@/app/lib/definitions/interfaces/npc/NpcItem";
import NpcMetaField from "@/app/lib/definitions/enums/npc/NpcMetaField";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface NpcFormProps {
  formData?: NpcItem;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: NpcItem) => void) | undefined;
  /** Resolves `NpcMetaField.faction`'s select — absent renders it empty. */
  optionBundle?: OptionBundle | undefined;
}

export default function NpcForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: NpcFormProps) {
  const t = useTranslations("npc.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<NpcItem>
      pageType={PageType.Npc}
      formData={formData}
      mutations={{ create: createNpc, update: updateNpc }}
      copy={{
        createTitle: t("createTitle"),
        editTitle: t("editTitle"),
        createButton: t("createButton"),
        editButton: t("editButton"),
      }}
      onCancel={onCancel}
      onSaveFinished={onSaveFinished}
      optionBundle={optionBundle}
    >
      {(field) => (
        <Fieldset className="flex flex-col gap-5">
          <FormSection title={s("identity")} columns={2}>
            <div>{field(NpcMetaField.name)}</div>
            <div>{field(NpcMetaField.title)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div className="sm:col-span-2">{field(NpcMetaField.position)}</div>
          </FormSection>
          <FormSection title={s("allegiance")} columns={2}>
            <div>{field(NpcMetaField.alignment)}</div>
            <div>{field(NpcMetaField.alignmentDomain)}</div>
            <div className="sm:col-span-2">{field(NpcMetaField.faction)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(NpcMetaField.appearance)}</div>
            <div>{field(NpcMetaField.personality)}</div>
            <div>{field(NpcMetaField.motivations)}</div>
            <div>{field(NpcMetaField.secrets)}</div>
            <div>{field(NpcMetaField.description)}</div>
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
