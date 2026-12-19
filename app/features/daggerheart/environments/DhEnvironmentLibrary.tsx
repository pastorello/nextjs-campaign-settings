"use client";

import { useSearchParams } from "next/navigation";

import DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import DhEnvironmentRow from "./DhEnvironmentRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhEnvironmentStatBlock from "./DhEnvironmentStatBlock";

/**
 * The environment list (SPEC-028 T3): rows by default, or the stat blocks
 * with `?view=cards`.
 */
export default function DhEnvironmentLibrary(props: {
  items: DhEnvironment[];
}) {
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {props.items.map((item) => (
            <DhEnvironmentStatBlock
              key={item.id}
              environment={item}
              headingLevel="h2"
            />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-environment-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <DhEnvironmentRow item={item} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
