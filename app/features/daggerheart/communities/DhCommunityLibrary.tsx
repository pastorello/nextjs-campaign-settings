"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhCommunityMetaField from "@/app/lib/definitions/enums/daggerheart/DhCommunityMetaField";
import DhCommunity from "@/app/lib/definitions/interfaces/daggerheart/DhCommunity";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import CardListViewSwitch, {
  cardListView,
  VIEW_PARAM,
} from "@/app/features/daggerheart/shared/CardListViewSwitch";
import DhCommunityCardView from "./DhCommunityCardView";

/**
 * The public community list (SPEC-027 T3): rows by default, or a grid of
 * card views with `?view=cards`.
 */
export default function DhCommunityLibrary(props: { items: DhCommunity[] }) {
  const t = useTranslations();
  const view = cardListView(useSearchParams().get(VIEW_PARAM));

  return (
    <div className="w-full pt-5">
      <div className="mb-4 flex justify-end">
        <CardListViewSwitch />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {props.items.map((item) => (
            <DhCommunityCardView
              key={item.id}
              community={item}
              headingLevel="h2"
            />
          ))}
        </div>
      ) : (
        <ul data-testid="dh-community-rows" className="list-none">
          {props.items.map((item) => (
            <li key={item.id}>
              <LibraryRow
                record={{ domain: "dhCommunities", id: item.id }}
                name={item.name}
                image={item.image}
                headingLevel="h2"
                subtitle={item.communityFeatureName}
                meta={
                  <span className="flex flex-wrap justify-end gap-x-3">
                    <span>
                      {(item.places ?? [])
                        .map((place) => place.name)
                        .join(", ")}
                    </span>
                    <span>
                      {resolveFieldValue(
                        pageMetaFields[DhCommunityMetaField.origin],
                        item.origin,
                        t
                      )}
                    </span>
                  </span>
                }
              >
                <DhCommunityCardView community={item} headingLevel="h3" />
              </LibraryRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
