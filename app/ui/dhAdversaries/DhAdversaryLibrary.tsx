"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhAdversaryMetaField from "@/app/lib/definitions/enums/daggerheart/DhAdversaryMetaField";
import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";
import DhAdversaryStatBlock from "./DhAdversaryStatBlock";

/**
 * The adversary list (SPEC-028 T2): rows by default, or the stat blocks
 * with `?view=cards`, as SPEC-027's catalogues do.
 */
export default function DhAdversaryLibrary(props: { items: DhAdversary[] }) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));
  const show = (field: DhAdversaryMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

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
              <LibraryRow
                record={{ domain: "dhAdversaries", id: item.id }}
                pin={{ domain: PageType.DhAdversary, id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={show(DhAdversaryMetaField.tier, item.tier)}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>
                      {show(
                        DhAdversaryMetaField.adversaryType,
                        item.adversaryType
                      )}
                    </span>
                    <span>
                      {t("daggerheart.fields.difficulty.label")}{" "}
                      {item.difficulty}
                    </span>
                    <span>
                      {show(DhAdversaryMetaField.origin, item.origin)}
                    </span>
                  </span>
                }
              >
                <DhAdversaryStatBlock adversary={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
