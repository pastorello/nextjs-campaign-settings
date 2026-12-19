import PageType from "@/app/lib/definitions/types/PageType";
import { useTranslations } from "next-intl";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhAdversaryMetaField from "@/app/lib/definitions/enums/daggerheart/DhAdversaryMetaField";
import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import DhAdversaryStatBlock from "./DhAdversaryStatBlock";

/**
 * One adversary as a compendium row (SPEC-028 T2): the list's row view draws it, and
 * so does the quick-reference panel (SPEC-040 §5.3), so a pinned record reads
 * exactly as on its list page. Its card sits one heading level below the row.
 */
export default function DhAdversaryRow({
  item,
  headingLevel,
}: {
  item: DhAdversary;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations();
  const show = (field: DhAdversaryMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

  return (
    <LibraryRow
      record={{ domain: "dhAdversaries", id: item.id }}
      pin={{ domain: PageType.DhAdversary, id: item.id }}
      name={item.name}
      image={item.image}
      headingLevel={headingLevel}
      subtitle={show(DhAdversaryMetaField.tier, item.tier)}
      meta={
        <span className="flex flex-wrap justify-end gap-x-3">
          <span>
            {show(DhAdversaryMetaField.adversaryType, item.adversaryType)}
          </span>
          <span>
            {t("daggerheart.fields.difficulty.label")} {item.difficulty}
          </span>
          <span>{show(DhAdversaryMetaField.origin, item.origin)}</span>
        </span>
      }
    >
      <DhAdversaryStatBlock
        adversary={item}
        headingLevel={headingLevel === "h2" ? "h3" : "h4"}
      />
    </LibraryRow>
  );
}
