"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhDomainCardMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainCardMetaField";
import DhDomainCard from "@/app/lib/definitions/interfaces/daggerheart/DhDomainCard";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import SelectButtonery from "../buttons/SelectButtonery";
import FilterBar from "../containers/FilterBar";
import DhDomainCardView from "./DhDomainCardView";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";

/**
 * The public domain card list (SPEC-021 T3): level and type filters, and a
 * switch between compact rows and a grid of card views, kept in the URL.
 */
export default function DhDomainCardLibrary(props: { items: DhDomainCard[] }) {
  const t = useTranslations();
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
              <LibraryRow
                record={{ domain: "dhDomainCards", id: item.id }}
                pin={{ domain: PageType.DhDomainCard, id: item.id }}
                name={item.name}
                headingLevel="h2"
                subtitle={item.domain?.name}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>
                      {t("dhDomainCards.card.level", { level: item.cardLevel })}
                    </span>
                    <span>
                      {resolveFieldValue(
                        pageMetaFields[DhDomainCardMetaField.cardType],
                        item.cardType,
                        t
                      )}
                    </span>
                    <span>
                      {t("dhDomainCards.fields.recallCost.label")}:{" "}
                      {item.recallCost}
                    </span>
                  </span>
                }
              >
                {item.domain && (
                  <DhDomainCardView
                    card={item}
                    domain={item.domain}
                    headingLevel="h3"
                  />
                )}
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
