import { useTranslations } from "next-intl";

import LibraryRow from "@/app/features/records/list/LibraryRow";
import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import ItemMeta from "@/app/components/data-display/ItemMeta";
import AssignLocationButton from "@/app/features/geography/AssignLocationButton";
import PlaceMapLink from "@/app/features/geography/PlaceMapLink";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import PageType from "@/app/lib/definitions/types/PageType";
import magicColors from "@/app/lib/config/deity/magicColors";
import getOptionColorClass from "@/app/lib/utils/data/getOptionColorClass";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

const DeityCard = (props: {
  cardItem: Deity;
  /** Absent while nobody has pinned this deity anywhere (SPEC-004 T5a). */
  placement?: DerivedPlacement | undefined;
}) => {
  const t = useTranslations();
  // "Paradiso, Cieli" when both are known, "Sconosciuta" when nobody has
  // pinned this deity yet (SPEC-007 T3) — the clickable trigger for the
  // residence line below, not just its display text.
  const residenceLabel =
    [props.placement?.place, props.placement?.plane]
      .filter(Boolean)
      .join(", ") || t("common.location.unknown");
  const colorClass = getOptionColorClass(
    magicColors,
    props.cardItem[DeityMetaField.color]
  );
  return (
    <LibraryRow
      record={{ domain: "deities", id: props.cardItem.id }}
      pin={{ domain: PageType.Deity, id: props.cardItem.id }}
      aliases={props.cardItem.searchAliases}
      name={props.cardItem.name}
      image={props.cardItem.image}
      // The magic colour is the portrait's border, no longer the card's
      // frame (SPEC-038 T3): campaign content, not chrome, so it stays a
      // palette class declared in `magicColors` (ADR-0022).
      leading={(thumbnail) => (
        <span
          data-testid="deity-portrait"
          className={`rounded-lg border-[3px] p-px ${colorClass}`}
        >
          {thumbnail}
        </span>
      )}
      subtitle={pageMetaFields[DeityMetaField.deityTitle].getDatum?.(
        props.cardItem[DeityMetaField.deityTitle]
      )}
      meta={
        <>
          <span className="block">
            {
              resolveFieldValue(
                pageMetaFields[DeityMetaField.deityRank],
                props.cardItem[DeityMetaField.deityRank],
                t
              ) as string
            }
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            {/* A dot in the same border class: one palette entry per
                magic, whatever it is drawn on. */}
            <span
              aria-hidden="true"
              data-testid="deity-magic-dot"
              className={`inline-block size-3 rounded-full border-[6px] ${colorClass}`}
            />
            {resolveFieldValue(
              pageMetaFields[DeityMetaField.color],
              props.cardItem[DeityMetaField.color],
              t
            )}
          </span>
        </>
      }
    >
      <p className="p-2 text-base">
        {`${
          resolveFieldValue(
            pageMetaFields[DeityMetaField.deityRank],
            props.cardItem[DeityMetaField.deityRank],
            t
          ) as string
        } ${
          resolveFieldValue(
            pageMetaFields[DeityMetaField.deityType],
            props.cardItem[DeityMetaField.deityType],
            t
          ) as string
        }, ${
          resolveFieldValue(
            pageMetaFields[DeityMetaField.alignmentDomain],
            props.cardItem[DeityMetaField.alignmentDomain],
            t
          ) as string
        }/
                ${
                  resolveFieldValue(
                    pageMetaFields[DeityMetaField.alignment],
                    props.cardItem[DeityMetaField.alignment],
                    t
                  ) as string
                } (${
                  resolveFieldValue(
                    pageMetaFields[DeityMetaField.deityClass],
                    props.cardItem[DeityMetaField.deityClass],
                    t
                  ) as string
                })`}
      </p>
      {props.cardItem.image && (
        <div className="flex justify-center p-2">
          <RecordDisplayImage
            image={props.cardItem.image}
            name={props.cardItem.name}
          />
        </div>
      )}
      <div className="flex w-full p-2">
        <div className="w-[50%] p-1">
          {/* Both halves derived from the deity's single pin (SPEC-004
                  §6): the place it sits in, and the nearest `plane` above
                  it. The two stored columns could disagree — Paradiso with
                  a residence of Inferi was accepted and displayed — which
                  one pin makes unrepresentable. */}
          <ItemMeta
            label={t("deities.card.residence")}
            value={
              <span className="inline-flex items-center gap-2">
                <AssignLocationButton
                  pageType={PageType.Deity}
                  entityId={props.cardItem.id}
                  currentZoneId={props.placement?.zoneId ?? null}
                  currentPoiId={props.placement?.poiId ?? null}
                  currentLocationLabel={residenceLabel}
                  variant="text"
                />
                {/* SPEC-026: the shortcut to the place itself. */}
                {props.placement?.zoneId != null && (
                  <PlaceMapLink
                    zoneId={props.placement.zoneId}
                    placeLabel={props.placement.place ?? residenceLabel}
                  />
                )}
              </span>
            }
          />
          <ItemMeta
            label={t("deities.card.celestialBody")}
            value={resolveFieldValue(
              pageMetaFields[DeityMetaField.celestialBody],
              props.cardItem[DeityMetaField.celestialBody],
              t
            )}
          />
          <ItemMeta
            label={t("deities.card.holidays")}
            value={pageMetaFields[DeityMetaField.holidays].getDatum?.(
              props.cardItem[DeityMetaField.holidays]
            )}
          />
        </div>
        <div className="w-[50%] p-1">
          <ItemMeta
            label={t("deities.card.tarotCard")}
            value={
              resolveFieldValue(
                pageMetaFields[DeityMetaField.tarotCard],
                props.cardItem[DeityMetaField.tarotCard],
                t
              ) as string
            }
          />
          <ItemMeta
            label={t("deities.card.meaning")}
            value={pageMetaFields[DeityMetaField.meaning].getDatum?.(
              props.cardItem[DeityMetaField.meaning]
            )}
          />
          <ItemMeta
            label={t("deities.card.element")}
            value={`${
              resolveFieldValue(
                pageMetaFields[DeityMetaField.element],
                props.cardItem[DeityMetaField.element],
                t
              ) as string
            } (${
              resolveFieldValue(
                pageMetaFields[DeityMetaField.tradition],
                props.cardItem[DeityMetaField.tradition],
                t
              ) as string
            })`}
          />
        </div>
      </div>
    </LibraryRow>
  );
};

export default DeityCard;
