import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import clsx from "clsx";
import { useTranslations } from "next-intl";

import Icon from "../components/Icon";
import IconType from "../buttons/BaseButton/IconType";
import RecordThumbnail from "../components/RecordThumbnail";
import RecordDisplayImage from "../components/RecordDisplayImage";
import ItemMeta from "../components/ItemMeta";
import AssignLocationButton from "../buttons/AssignLocationButton";
import PlaceMapLink from "@/app/ui/geography/PlaceMapLink";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import DeityRank from "@/app/lib/definitions/enums/deities/DeityRank";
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
  return (
    <Disclosure>
      {/* `Card`'s surface, but not `Card` itself: the frame's width and
          colour would fight `Card`'s own border class for the same
          properties. The colour is the deity's magic colour — campaign
          content, not chrome — so it stays a palette class, declared in
          `magicColors` rather than here (SPEC-035 T3). */}
      <div
        className={clsx(
          "my-2 w-full rounded-lg bg-surface-raised text-sm text-ink",
          `border-8 ${getOptionColorClass(
            magicColors,
            props.cardItem[DeityMetaField.color]
          )}`
        )}
      >
        {/* Beside the button, not inside it: the thumbnail's alt text
            would otherwise join the button's accessible name. */}
        <div className="flex w-full items-center gap-1 pl-2">
          <RecordThumbnail
            image={props.cardItem.image}
            name={props.cardItem.name}
            size="md"
          />
          <DisclosureButton className="m-2 flex min-w-0 flex-1 group">
            <div
              className={clsx(
                "w-[50px] items-center flex justify-center rounded-full text-2xl",
                {
                  "bg-ink p-2 text-surface-raised":
                    props.cardItem[DeityMetaField.deityRank] ===
                    DeityRank.Divinità,
                }
              )}
            >
              {props.cardItem[DeityMetaField.tarotCard]}
            </div>
            <div className="flex-1">
              <div>
                <div className="font-display text-xl font-bold">
                  {pageMetaFields[DeityMetaField.name].getDatum?.(
                    props.cardItem[DeityMetaField.name]
                  )}
                  {", "}
                  <span className="font-text text-sm font-normal text-ink-muted">
                    {pageMetaFields[DeityMetaField.deityTitle].getDatum?.(
                      props.cardItem[DeityMetaField.deityTitle]
                    )}
                  </span>
                </div>
              </div>
              {/* resolveFieldValue is typed ReactNode (it can fall back to a
                genuinely-rich getDatum); these calls are all option-backed
                fields, which resolveFieldValue always resolves through
                getDataLabel to a plain string. */}
              <div>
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
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center">
              <Icon
                iconType={IconType.chevronDown}
                className="transition-transform group-data-open:rotate-180"
              />
            </div>
          </DisclosureButton>
        </div>
        <DisclosurePanel>
          <hr className="my-2 border-rule" />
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
        </DisclosurePanel>
      </div>
    </Disclosure>
  );
};

export default DeityCard;
