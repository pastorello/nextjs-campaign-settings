import PageType from "@/app/lib/definitions/types/PageType";
import { useTranslations } from "next-intl";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhArmorMetaField from "@/app/lib/definitions/enums/daggerheart/DhArmorMetaField";
import DhArmor from "@/app/lib/definitions/interfaces/daggerheart/DhArmor";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import DhArmorCard from "./DhArmorCard";

/**
 * One armor as a compendium row (SPEC-029 T3): the list's row view draws it, and
 * so does the quick-reference panel (SPEC-040 §5.3), so a pinned record reads
 * exactly as on its list page. Its card sits one heading level below the row.
 */
export default function DhArmorRow({
  item,
  headingLevel,
}: {
  item: DhArmor;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations();
  const show = (field: DhArmorMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

  return (
    <LibraryRow
      record={{ domain: "dhArmor", id: item.id }}
      pin={{ domain: PageType.DhArmor, id: item.id }}
      name={item.name}
      image={item.image}
      headingLevel={headingLevel}
      subtitle={show(DhArmorMetaField.tier, item.tier)}
      meta={
        <span className="flex flex-wrap justify-end gap-x-3">
          <span>
            {item.armorMajor}/{item.armorSevere}
          </span>
          <span>
            {t("dhArmor.fields.armorScore.label")} {item.armorScore}
          </span>
          <span>{show(DhArmorMetaField.origin, item.origin)}</span>
        </span>
      }
    >
      <DhArmorCard
        armor={item}
        headingLevel={headingLevel === "h2" ? "h3" : "h4"}
      />
    </LibraryRow>
  );
}
