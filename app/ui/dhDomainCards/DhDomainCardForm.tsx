"use client";

import { Fieldset } from "@headlessui/react";
import { useTranslations } from "next-intl";

import EntityForm from "@/app/features/records/forms/EntityForm";
import FormSection from "@/app/components/forms/FormSection";
import createDhDomainCard from "@/app/lib/data/dhDomainCards/createDhDomainCard";
import updateDhDomainCard from "@/app/lib/data/dhDomainCards/updateDhDomainCard";
import DhDomainCard from "@/app/lib/definitions/interfaces/daggerheart/DhDomainCard";
import DhDomainCardMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainCardMetaField";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import PageType from "@/app/lib/definitions/types/PageType";

interface DhDomainCardFormProps {
  formData?: DhDomainCard;
  onCancel?: (() => void) | undefined;
  onSaveFinished?: ((page: DhDomainCard) => void) | undefined;
  /** Resolves the domain select — absent renders it empty. */
  optionBundle?: OptionBundle | undefined;
}

/** A Daggerheart domain card's form (SPEC-021 T3). */
export default function DhDomainCardForm({
  formData,
  onCancel,
  onSaveFinished,
  optionBundle,
}: DhDomainCardFormProps) {
  const t = useTranslations("dhDomainCards.form");
  const s = useTranslations("common.form.sections");

  return (
    <EntityForm<DhDomainCard>
      pageType={PageType.DhDomainCard}
      formData={formData}
      mutations={{ create: createDhDomainCard, update: updateDhDomainCard }}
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
            <div className="sm:col-span-2">
              {field(DhDomainCardMetaField.name)}
            </div>
            <div className="sm:col-span-2">{field("searchAliases")}</div>
            <div>{field(DhDomainCardMetaField.domainId)}</div>
            <div>{field(DhDomainCardMetaField.cardType)}</div>
            <div>{field(DhDomainCardMetaField.cardLevel)}</div>
            <div>{field(DhDomainCardMetaField.recallCost)}</div>
            <div>{field(DhDomainCardMetaField.origin)}</div>
          </FormSection>
          <FormSection title={s("features")}>
            <div>{field(DhDomainCardMetaField.featureText)}</div>
          </FormSection>
        </Fieldset>
      )}
    </EntityForm>
  );
}
