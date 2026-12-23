import { useTranslations } from "next-intl";

import DescriptionItem from "@/app/components/data-display/DescriptionItem";
import PlacementControls from "@/app/features/geography/PlacementControls";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import PageType from "@/app/lib/definitions/types/PageType";
import useFieldDisplay from "@/app/lib/hooks/useFieldDisplay";

/** A deity card's opened body: residence, sky, holidays, tarot and element. */
export default function DeityCardDetails({
  deity,
  placement,
}: {
  deity: Deity;
  placement?: DerivedPlacement | undefined;
}) {
  const t = useTranslations();
  const show = useFieldDisplay(deity);
  const text = (field: DeityMetaField) => show(field) as string;
  // "Paradiso, Cieli" when both are known, "Sconosciuta" when nobody has
  // pinned this deity yet (SPEC-007 T3).
  const residenceLabel =
    [placement?.place, placement?.plane].filter(Boolean).join(", ") ||
    t("common.location.unknown");
  return (
    <div className="flex w-full p-2">
      <div className="w-[50%] p-1">
        {/* Both halves derived from the deity's single pin (SPEC-004 §6):
              the place it sits in, and the nearest `plane` above it. */}
        <DescriptionItem
          label={t("deities.card.residence")}
          value={
            <span className="inline-flex items-center gap-2">
              <PlacementControls
                pageType={PageType.Deity}
                entityId={deity.id}
                placement={placement}
                label={residenceLabel}
                placeLabel={placement?.place ?? residenceLabel}
              />
            </span>
          }
        />
        <DescriptionItem
          label={t("deities.card.celestialBody")}
          value={show(DeityMetaField.celestialBody)}
        />
        <DescriptionItem
          label={t("deities.card.holidays")}
          value={show(DeityMetaField.holidays)}
        />
      </div>
      <div className="w-[50%] p-1">
        <DescriptionItem
          label={t("deities.card.tarotCard")}
          value={text(DeityMetaField.tarotCard)}
        />
        <DescriptionItem
          label={t("deities.card.meaning")}
          value={show(DeityMetaField.meaning)}
        />
        <DescriptionItem
          label={t("deities.card.element")}
          value={`${text(DeityMetaField.element)} (${text(DeityMetaField.tradition)})`}
        />
      </div>
    </div>
  );
}
