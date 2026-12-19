import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import AssignLocationButton from "@/app/features/geography/AssignLocationButton";
import PlaceMapLink from "@/app/features/geography/PlaceMapLink";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import NpcItem from "@/app/lib/definitions/interfaces/npc/NpcItem";
import NpcMetaField from "@/app/lib/definitions/enums/npc/NpcMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

const NpcCard = (props: {
  cardItem: NpcItem;
  /** Absent while nobody has pinned this NPC anywhere (SPEC-004 T5a). */
  placement?: DerivedPlacement | undefined;
  /** Resolves the faction name below — absent renders an em dash. */
  optionBundle?: OptionBundle | undefined;
}) => {
  const t = useTranslations();
  const system = useGameSystem();
  const locationLabel = props.placement?.place ?? t("common.location.unknown");
  // Resolved directly from the bundle rather than through `resolveFieldValue`:
  // the link needs the same name the label displays, and building both from
  // one lookup is simpler than deriving the href from a rendered ReactNode.
  const faction = props.optionBundle?.faction?.find(
    (option) => option.value === props.cardItem[NpcMetaField.faction]
  );

  return (
    <LibraryRow
      record={{ domain: "npc", id: props.cardItem.id }}
      pin={{ domain: PageType.Npc, id: props.cardItem.id }}
      aliases={props.cardItem.searchAliases}
      name={props.cardItem.name}
      image={props.cardItem.image}
      subtitle={[
        props.cardItem[NpcMetaField.title],
        props.cardItem[NpcMetaField.position],
      ]
        .filter((part) => typeof part === "string" && part.length > 0)
        .join(" · ")}
      actions={
        <>
          {/* A link, so — like `AssignLocationButton` below it — a sibling of
              `DisclosureButton` rather than nested inside it: an `<a>` inside
              a `<button>` is invalid HTML, and its click would also toggle
              the disclosure (SPEC-006 T8). An em dash for no faction
              (decision 8), not a link to nowhere. */}
          <div className="self-center text-base md:w-[150px]">
            {faction ? (
              <Link
                href={dashboardPath(
                  system,
                  `/factions?query=${encodeURIComponent(faction.label)}`
                )}
                className="text-accent hover:underline"
              >
                {faction.label}
              </Link>
            ) : (
              "—"
            )}
          </div>
          {/* Derived from the NPC's pin in the world tree, not from the
              `location` column beside it — see SPEC-004 §5 point 6.
              "Sconosciuta" and clickable rather than blank when nobody has
              placed them yet (SPEC-007 T3) — a sibling of `DisclosureButton`,
              not nested inside it, since it is its own button. */}
          {/* Was text-xl — the same size as the NPC's own name above, so the
              eye went to the place first (TD-118). */}
          <div className="flex items-center gap-2 text-sm md:w-[200px]">
            <AssignLocationButton
              pageType={PageType.Npc}
              entityId={props.cardItem.id}
              currentZoneId={props.placement?.zoneId ?? null}
              currentPoiId={props.placement?.poiId ?? null}
              currentLocationLabel={locationLabel}
              variant="text"
            />
            {/* SPEC-026: the shortcut to the place itself. */}
            {props.placement?.zoneId != null && (
              <PlaceMapLink
                zoneId={props.placement.zoneId}
                placeLabel={locationLabel}
              />
            )}
          </div>
        </>
      }
    >
      {/* The appearance was a column of the row; a row now holds the
              name, its subtitle and the metadata (SPEC-038 T3), so it opens
              the card instead. */}
      <div className="w-full p-2 italic text-ink-muted">
        {pageMetaFields[NpcMetaField.appearance].getDatum(
          props.cardItem[NpcMetaField.appearance]
        )}
      </div>
      {props.cardItem.image && (
        <div className="flex justify-center p-2">
          <RecordDisplayImage
            image={props.cardItem.image}
            name={props.cardItem.name}
          />
        </div>
      )}
      <div className="flex w-full p-2">
        {pageMetaFields[NpcMetaField.personality].getDatum(
          props.cardItem[NpcMetaField.personality]
        )}
      </div>
      <div className="flex w-full p-2">
        <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
          {pageMetaFields.description.getDatum(
            props.cardItem.description ?? ""
          )}
        </div>
      </div>
    </LibraryRow>
  );
};

export default NpcCard;
