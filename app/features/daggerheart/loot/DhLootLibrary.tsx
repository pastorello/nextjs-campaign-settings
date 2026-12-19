"use client";

import { useSearchParams } from "next/navigation";

import DhLoot from "@/app/lib/definitions/interfaces/daggerheart/DhLoot";
import DhLootRow from "./DhLootRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhLootCard from "./DhLootCard";

/**
 * The loot list (SPEC-029 T4): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhLootLibrary(props: { items: DhLoot[] }) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {props.items.map((item) => (
            <DhLootCard key={item.id} loot={item} headingLevel="h2" />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-loot-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <DhLootRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
