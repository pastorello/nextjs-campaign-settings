"use client";

import { useTranslations } from "next-intl";

import zoneMeta from "@/app/lib/config/geography/zoneMeta";
import ZoneMetaField from "@/app/lib/definitions/enums/geography/ZoneMetaField";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import TextareaInput from "@/app/features/records/forms/inputs/TextareaInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import ImageInput from "@/app/features/records/forms/inputs/ImageInput";
import ClientResolvedRecordLinks from "@/app/features/richText/ClientResolvedRecordLinks";
import type { ZoneDraft } from "./zoneDraft";

interface ZoneDetailsFieldsProps {
  draft: ZoneDraft;
  onChange: (draft: ZoneDraft) => void;
  /** The stored description, whose links are resolved (SPEC-019 T5). */
  storedDescription: string | null;
}

/** A place's name, other names, description and picture, from `zoneMeta`. */
export default function ZoneDetailsFields({
  draft,
  onChange,
  storedDescription,
}: ZoneDetailsFieldsProps) {
  const t = useTranslations();
  const label = (field: ZoneMetaField) => t(zoneMeta[field].labelKey ?? "");
  const aliasesMeta = zoneMeta[ZoneMetaField.searchAliases];
  const set = (patch: Partial<ZoneDraft>) => onChange({ ...draft, ...patch });
  return (
    <>
      <TextInput
        label={label(ZoneMetaField.title)}
        value={draft.name}
        onChange={(value) => set({ name: String(value) })}
      />
      <TextareaInput
        label={t(aliasesMeta.labelKey)}
        placeholder={t(aliasesMeta.placeholderKey)}
        help={t(aliasesMeta.helpKey)}
        value={draft.aliases}
        onChange={(value) => set({ aliases: String(value) })}
      />
      <ClientResolvedRecordLinks values={[storedDescription]}>
        <RichTextInput
          label={label(ZoneMetaField.description)}
          value={draft.notes}
          onChange={(value) => set({ notes: String(value) })}
        />
      </ClientResolvedRecordLinks>
      <ImageInput
        label={label(ZoneMetaField.imageId)}
        value={draft.image}
        onChange={(value) =>
          set({ image: typeof value === "number" ? value : null })
        }
      />
    </>
  );
}
