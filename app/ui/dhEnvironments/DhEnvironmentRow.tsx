import PageType from "@/app/lib/definitions/types/PageType";
import { useTranslations } from "next-intl";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhEnvironmentMetaField from "@/app/lib/definitions/enums/daggerheart/DhEnvironmentMetaField";
import DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import DhEnvironmentStatBlock from "./DhEnvironmentStatBlock";

/**
 * One environment as a compendium row (SPEC-028 T3): the list's row view draws it, and
 * so does the quick-reference panel (SPEC-040 §5.3), so a pinned record reads
 * exactly as on its list page. Its card sits one heading level below the row.
 */
export default function DhEnvironmentRow({
  item,
  headingLevel,
}: {
  item: DhEnvironment;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations();
  const show = (field: DhEnvironmentMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

  return (
    <LibraryRow
      record={{ domain: "dhEnvironments", id: item.id }}
      pin={{ domain: PageType.DhEnvironment, id: item.id }}
      name={item.name}
      image={item.image}
      headingLevel={headingLevel}
      subtitle={show(DhEnvironmentMetaField.tier, item.tier)}
      meta={
        <span className="flex flex-wrap justify-end gap-x-3">
          <span>
            {show(DhEnvironmentMetaField.environmentType, item.environmentType)}
          </span>
          <span>
            {t("daggerheart.fields.difficulty.label")} {item.difficulty}
          </span>
          <span>{show(DhEnvironmentMetaField.origin, item.origin)}</span>
        </span>
      }
    >
      <DhEnvironmentStatBlock
        environment={item}
        headingLevel={headingLevel === "h2" ? "h3" : "h4"}
      />
    </LibraryRow>
  );
}
