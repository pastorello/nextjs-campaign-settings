"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhCommunity from "@/app/lib/data/dhCommunities/createDhCommunity";
import updateDhCommunity from "@/app/lib/data/dhCommunities/updateDhCommunity";
import DhCommunity from "@/app/lib/definitions/interfaces/daggerheart/DhCommunity";
import DhCommunityMetaField from "@/app/lib/definitions/enums/daggerheart/DhCommunityMetaField";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface DhCommunityFormProps {
  formData?: DhCommunity;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhCommunity) => void) | undefined;
  /** The places and factions it may link to (`zone`, `faction`). */
  optionBundle?: OptionBundle | undefined;
}

/**
 * A Daggerheart community's form (SPEC-027 T3): its feature, and the places
 * and factions of the shared world it belongs to.
 */
export default function DhCommunityForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: DhCommunityFormProps) {
  const t = useTranslations("dhCommunities.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhCommunity>
      pageType={PageType.DhCommunity}
      formData={formData}
      mutations={{ create: createDhCommunity, update: updateDhCommunity }}
      copy={{
        createTitle: t("createTitle"),
        editTitle: t("editTitle"),
        createButton: t("createButton"),
        editButton: t("editButton"),
      }}
      optionBundle={optionBundle}
      onCancel={onCancel}
      onSaveFinished={onSaveFinished}
    >
      {(field) => (
        <Fieldset className="flex flex-col gap-5">
          <FormSection title={s("identity")} columns={2}>
            <div>{field(DhCommunityMetaField.name)}</div>
            <div>{field(DhCommunityMetaField.origin)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div className="sm:col-span-2">
              {field(DhCommunityMetaField.adjectives)}
            </div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(DhCommunityMetaField.description)}</div>
          </FormSection>
          <FormSection title={s("features")}>
            <div>{field(DhCommunityMetaField.featureName)}</div>
            <div>{field(DhCommunityMetaField.featureText)}</div>
          </FormSection>
          <FormSection title={s("links")}>
            <div>{field(DhCommunityMetaField.placeIds)}</div>
            <div>{field(DhCommunityMetaField.factionIds)}</div>
          </FormSection>
          <FormSection title={s("image")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field(DhCommunityMetaField.imageId)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
