"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhArmorMetaField from "@/app/lib/definitions/enums/daggerheart/DhArmorMetaField";
import DhArmor from "@/app/lib/definitions/interfaces/daggerheart/DhArmor";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";
import DhArmorCard from "./DhArmorCard";

/**
 * The armor list (SPEC-029 T3): rows by default, or the cards with
 * `?view=cards`.
 */
export default function DhArmorLibrary(props: { items: DhArmor[] }) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));
  const show = (field: DhArmorMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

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
              <LibraryRow
                record={{ domain: "dhArmor", id: item.id }}
                pin={{ domain: PageType.DhArmor, id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={show(DhArmorMetaField.tier, item.tier)}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>
                      {item.armorMajor}/{item.armorSevere}
                    </span>
                    <span>
                      {t("dhArmor.fields.armorScore.label")} {item.armorScore}
                    </span>
                    <span>{show(DhArmorMetaField.origin, item.origin)}</span>
                  </span>
                }
              >
                <DhArmorCard armor={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
