"use client";

import { useSearchParams } from "next/navigation";

import DhArmor from "@/app/lib/definitions/interfaces/daggerheart/DhArmor";
import DhArmorRow from "./DhArmorRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhArmorCard from "./DhArmorCard";

/**
 * The armor list (SPEC-029 T3): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhArmorLibrary(props: { items: DhArmor[] }) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {props.items.map((item) => (
            <DhArmorCard key={item.id} armor={item} headingLevel="h2" />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-armor-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <DhArmorRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
