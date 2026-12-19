"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhDomain from "@/app/lib/data/dhDomains/createDhDomain";
import updateDhDomain from "@/app/lib/data/dhDomains/updateDhDomain";
import DhDomain from "@/app/lib/definitions/interfaces/daggerheart/DhDomain";
import DhDomainMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainMetaField";
import PageType from "@/app/lib/definitions/types/PageType";

interface DhDomainFormProps {
  formData?: DhDomain;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhDomain) => void) | undefined;
}

/** A Daggerheart domain's form (SPEC-021 T2). */
export default function DhDomainForm({
  formData,
  onCancel,
  onSaveFinished,
}: DhDomainFormProps) {
  const t = useTranslations("dhDomains.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhDomain>
      pageType={PageType.DhDomain}
      formData={formData}
      mutations={{ create: createDhDomain, update: updateDhDomain }}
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
            <div className="sm:col-span-2">{field(DhDomainMetaField.name)}</div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div>{field(DhDomainMetaField.colour)}</div>
            <div>{field(DhDomainMetaField.origin)}</div>
          </FormSection>
          <FormSection title={s("description")}>
            <div>{field(DhDomainMetaField.description)}</div>
          </FormSection>
          <FormSection title={s("image")}>
            {/* The record's one image (SPEC-020 T3). */}
            <div>{field(DhDomainMetaField.imageId)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
