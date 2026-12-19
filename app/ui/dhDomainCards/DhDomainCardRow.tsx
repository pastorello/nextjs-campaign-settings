import PageType from "@/app/lib/definitions/types/PageType";
import { useTranslations } from "next-intl";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhDomainCardMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainCardMetaField";
import DhDomainCard from "@/app/lib/definitions/interfaces/daggerheart/DhDomainCard";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import DhDomainCardView from "./DhDomainCardView";
import LibraryRow from "@/app/features/records/list/LibraryRow";

/**
 * One domain card as a compendium row (SPEC-021): the list's row view draws it, and
 * so does the quick-reference panel (SPEC-040 §5.3), so a pinned record reads
 * exactly as on its list page. Its card sits one heading level below the row.
 */
export default function DhDomainCardRow({
  item,
  headingLevel,
}: {
  item: DhDomainCard;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations();

  return (
    <LibraryRow
      record={{ domain: "dhDomainCards", id: item.id }}
      pin={{ domain: PageType.DhDomainCard, id: item.id }}
      name={item.name}
      headingLevel={headingLevel}
      subtitle={item.domain?.name}
      meta={
        <span className="flex flex-wrap justify-end gap-x-3">
          <span>
            {t("dhDomainCards.card.level", { level: item.cardLevel })}
          </span>
          <span>
            {resolveFieldValue(
              pageMetaFields[DhDomainCardMetaField.cardType],
              item.cardType,
              t
            )}
          </span>
          <span>
            {t("dhDomainCards.fields.recallCost.label")}: {item.recallCost}
          </span>
        </span>
      }
    >
      {item.domain && (
        <DhDomainCardView
          card={item}
          domain={item.domain}
          headingLevel={headingLevel === "h2" ? "h3" : "h4"}
        />
      )}
    </LibraryRow>
  );
}
