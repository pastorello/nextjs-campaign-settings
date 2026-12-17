"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhWeaponMetaField from "@/app/lib/definitions/enums/daggerheart/DhWeaponMetaField";
import DhWeapon from "@/app/lib/definitions/interfaces/daggerheart/DhWeapon";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";
import DhWeaponCard from "./DhWeaponCard";

/**
 * The weapon list (SPEC-029 T2): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhWeaponLibrary(props: { items: DhWeapon[] }) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));
  const show = (field: DhWeaponMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {props.items.map((item) => (
            <DhWeaponCard key={item.id} weapon={item} headingLevel="h2" />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-weapon-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <LibraryRow
                record={{ domain: "dhWeapons", id: item.id }}
                pin={{ domain: PageType.DhWeapon, id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={show(DhWeaponMetaField.tier, item.tier)}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>{show(DhWeaponMetaField.slot, item.weaponSlot)}</span>
                    <span>
                      {show(DhWeaponMetaField.trait, item.weaponTrait)}
                    </span>
                    <span>
                      {show(DhWeaponMetaField.range, item.weaponRange)}
                    </span>
                    <span>{show(DhWeaponMetaField.origin, item.origin)}</span>
                  </span>
                }
              >
                <DhWeaponCard weapon={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
