"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhLootMetaField from "@/app/lib/definitions/enums/daggerheart/DhLootMetaField";
import DhLoot from "@/app/lib/definitions/interfaces/daggerheart/DhLoot";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";
import DhLootCard from "./DhLootCard";

/**
 * The loot list (SPEC-029 T4): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhLootLibrary(props: { items: DhLoot[] }) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));
  const show = (field: DhLootMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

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
              <LibraryRow
                record={{ domain: "dhLoot", id: item.id }}
                pin={{ domain: PageType.DhLoot, id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={item.rollValue ?? "—"}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>{show(DhLootMetaField.kind, item.lootKind)}</span>
                    <span>{show(DhLootMetaField.rarity, item.lootRarity)}</span>
                    <span>{show(DhLootMetaField.origin, item.origin)}</span>
                  </span>
                }
              >
                <DhLootCard loot={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
