"use client";

import { useSearchParams } from "next/navigation";

import DhDomainCardMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainCardMetaField";
import DhDomainCard from "@/app/lib/definitions/interfaces/daggerheart/DhDomainCard";
import SelectButtonery from "@/app/features/records/filters/SelectButtonery";
import FilterBar from "@/app/features/records/filters/FilterBar";
import DhDomainCardView from "./DhDomainCardView";
import DhDomainCardRow from "./DhDomainCardRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";

/**
 * The public domain card list (SPEC-021 T3): level and type filters, and a
 * switch between compact rows and a grid of card views, kept in the URL.
 */
export default function DhDomainCardLibrary(props: { items: DhDomainCard[] }) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <FilterBar>
        <SelectButtonery fieldKey={DhDomainCardMetaField.cardLevel} />
        <SelectButtonery fieldKey={DhDomainCardMetaField.cardType} />
      </FilterBar>
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {props.items.map(
            (item) =>
              item.domain && (
                <DhDomainCardView
                  key={item.id}
                  card={item}
                  domain={item.domain}
                  headingLevel="h2"
                />
              )
          )}
        </div>
      ) : (
        <ul data-testid="dh-domain-card-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <DhDomainCardRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
