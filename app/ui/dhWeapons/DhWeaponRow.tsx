import PageType from "@/app/lib/definitions/types/PageType";
import { useTranslations } from "next-intl";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhWeaponMetaField from "@/app/lib/definitions/enums/daggerheart/DhWeaponMetaField";
import DhWeapon from "@/app/lib/definitions/interfaces/daggerheart/DhWeapon";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import DhWeaponCard from "./DhWeaponCard";

/**
 * One weapon as a compendium row (SPEC-029 T2): the list's row view draws it, and
 * so does the quick-reference panel (SPEC-040 §5.3), so a pinned record reads
 * exactly as on its list page. Its card sits one heading level below the row.
 */
export default function DhWeaponRow({
  item,
  headingLevel,
}: {
  item: DhWeapon;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations();
  const show = (field: DhWeaponMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

  return (
    <LibraryRow
      record={{ domain: "dhWeapons", id: item.id }}
      pin={{ domain: PageType.DhWeapon, id: item.id }}
      name={item.name}
      image={item.image}
      headingLevel={headingLevel}
      subtitle={show(DhWeaponMetaField.tier, item.tier)}
      meta={
        <span className="flex flex-wrap justify-end gap-x-3">
          <span>{show(DhWeaponMetaField.slot, item.weaponSlot)}</span>
          <span>{show(DhWeaponMetaField.trait, item.weaponTrait)}</span>
          <span>{show(DhWeaponMetaField.range, item.weaponRange)}</span>
          <span>{show(DhWeaponMetaField.origin, item.origin)}</span>
        </span>
      }
    >
      <DhWeaponCard
        weapon={item}
        headingLevel={headingLevel === "h2" ? "h3" : "h4"}
      />
    </LibraryRow>
  );
}
