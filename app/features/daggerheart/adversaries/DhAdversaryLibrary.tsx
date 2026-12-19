"use client";

import { useSearchParams } from "next/navigation";

import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import DhAdversaryRow from "./DhAdversaryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhAdversaryStatBlock from "./DhAdversaryStatBlock";

/**
 * The adversary list (SPEC-028 T2): rows by default, or the stat blocks
 * with `?view=cards`, as SPEC-027's catalogues do.
 */
export default function DhAdversaryLibrary(props: { items: DhAdversary[] }) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {props.items.map((item) => (
            <DhAdversaryStatBlock
              key={item.id}
              adversary={item}
              headingLevel="h2"
            />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-adversary-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <DhAdversaryRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
