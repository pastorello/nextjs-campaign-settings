"use client";

import { useSearchParams } from "next/navigation";

import DhWeapon from "@/app/lib/definitions/interfaces/daggerheart/DhWeapon";
import DhWeaponRow from "./DhWeaponRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhWeaponCard from "./DhWeaponCard";

/**
 * The weapon list (SPEC-029 T2): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhWeaponLibrary(props: { items: DhWeapon[] }) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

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
              <DhWeaponRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
