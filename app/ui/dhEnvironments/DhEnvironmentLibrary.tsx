"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhEnvironmentMetaField from "@/app/lib/definitions/enums/daggerheart/DhEnvironmentMetaField";
import DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "../components/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "../daggerheart/CardListViewSwitch";
import DhEnvironmentStatBlock from "./DhEnvironmentStatBlock";

/**
 * The environment list (SPEC-028 T3): rows by default, or the stat blocks
 * with `?view=cards`.
 */
export default function DhEnvironmentLibrary(props: {
  items: DhEnvironment[];
}) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));
  const show = (field: DhEnvironmentMetaField, value: string | number) =>
    resolveFieldValue(pageMetaFields[field], value, t);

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
              <LibraryRow
                record={{ domain: "dhEnvironments", id: item.id }}
                pin={{ domain: PageType.DhEnvironment, id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={show(DhEnvironmentMetaField.tier, item.tier)}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>
                      {show(
                        DhEnvironmentMetaField.environmentType,
                        item.environmentType
                      )}
                    </span>
                    <span>
                      {t("daggerheart.fields.difficulty.label")}{" "}
                      {item.difficulty}
                    </span>
                    <span>
                      {show(DhEnvironmentMetaField.origin, item.origin)}
                    </span>
                  </span>
                }
              >
                <DhEnvironmentStatBlock environment={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
