"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhEnvironment from "@/app/lib/data/dhEnvironments/createDhEnvironment";
import updateDhEnvironment from "@/app/lib/data/dhEnvironments/updateDhEnvironment";
import DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import DhEnvironmentMetaField from "@/app/lib/definitions/enums/daggerheart/DhEnvironmentMetaField";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

import DhEnvironmentFeatureList from "./DhEnvironmentFeatureList";

const F = DhEnvironmentMetaField;

/**
 * Creates or edits a Daggerheart environment (SPEC-028 §5.2): its stat
 * block's fields, the adversaries it may bring and the places it
 * describes. Its features are ADR-0011's inline rows, shown under the
 * form once the environment exists.
 */
export default function DhEnvironmentForm({
  formData,
  optionBundle,
  onCancel,
  onSaveFinished,
}: {
  formData?: DhEnvironment;
  /** The adversaries and places it may link to (`dhAdversary`, `zone`). */
  optionBundle?: OptionBundle | undefined;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhEnvironment) => void) | undefined;
}) {
  const t = useTranslations("dhEnvironments.form");
  const s = useTranslations("common.form.sections");

  return (
    <>
      <EntityForm<DhEnvironment>
        pageType={PageType.DhEnvironment}
        formData={formData}
        mutations={{
          create: createDhEnvironment,
          update: updateDhEnvironment,
        }}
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
              <div className="sm:col-span-2">{field(F.name)}</div>
              <div className="sm:col-span-2">{field("searchAliases")}</div>
              <div>{field(F.tier)}</div>
              <div>{field(F.environmentType)}</div>
              <div>{field(F.difficulty)}</div>
              <div>{field(F.origin)}</div>
            </FormSection>
            <FormSection title={s("description")}>
              <div>{field(F.description)}</div>
              <div>{field(F.impulses)}</div>
            </FormSection>
            <FormSection title={s("links")}>
              <div>{field(F.adversaryIds)}</div>
              <div>{field(F.otherAdversaries)}</div>
              <div>{field(F.placeIds)}</div>
            </FormSection>
            <FormSection title={s("image")}>
              {/* The record's one image (SPEC-020 T3). */}
              <div>{field(F.imageId)}</div>
            </FormSection>
          </Fieldset>
        )}
      </EntityForm>
      {formData !== undefined && (
        <DhEnvironmentFeatureList
          environmentId={formData.id}
          features={formData.features ?? []}
        />
      )}
    </>
  );
}
