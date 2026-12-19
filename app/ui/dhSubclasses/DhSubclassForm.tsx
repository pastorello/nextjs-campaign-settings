"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhSubclass from "@/app/lib/data/dhSubclasses/createDhSubclass";
import updateDhSubclass from "@/app/lib/data/dhSubclasses/updateDhSubclass";
import DhSubclass from "@/app/lib/definitions/interfaces/daggerheart/DhSubclass";
import DhSubclassMetaField from "@/app/lib/definitions/enums/daggerheart/DhSubclassMetaField";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

import DhSubclassFeatureList from "./DhSubclassFeatureList";

interface DhSubclassFormProps {
  formData?: DhSubclass;
  optionBundle?: OptionBundle | undefined;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhSubclass) => void) | undefined;
}

/**
 * Creates or edits a Daggerheart subclass (SPEC-021 §5.5). Its tiered
 * features are ADR-0011's inline collection, shown under the form when
 * editing — each feature saves on its own.
 */
export default function DhSubclassForm({
  formData,
  optionBundle,
  onCancel,
  onSaveFinished,
}: DhSubclassFormProps) {
  const t = useTranslations("dhSubclasses.form");
  const s = useTranslations("common.form.sections");

  return (
    <>
      <EntityForm<DhSubclass>
        pageType={PageType.DhSubclass}
        formData={formData}
        mutations={{ create: createDhSubclass, update: updateDhSubclass }}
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
              <div className="sm:col-span-2">
                {field(DhSubclassMetaField.name)}
              </div>
              <div className="sm:col-span-2">{field("searchAliases")}</div>
              <div>{field(DhSubclassMetaField.classId)}</div>
              <div>{field(DhSubclassMetaField.spellcastTrait)}</div>
              <div>{field(DhSubclassMetaField.origin)}</div>
            </FormSection>
            <FormSection title={s("description")}>
              <div>{field(DhSubclassMetaField.description)}</div>
            </FormSection>
          </Fieldset>
        )}
      </EntityForm>
      {formData !== undefined && (
        <DhSubclassFeatureList
          subclassId={formData.id}
          features={formData.features ?? []}
        />
      )}
    </>
  );
}
