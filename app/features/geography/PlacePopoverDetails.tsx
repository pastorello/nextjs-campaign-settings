"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import Ornament from "@/app/components/typography/Ornament";
import AlsoKnownAs from "@/app/features/records/list/AlsoKnownAs";
import PlaceSessionMentions from "@/app/features/sessionMentions/PlaceSessionMentions";
import PlaceEntityList, {
  type EntityListTarget,
} from "@/app/features/geography/PlaceEntityList";
import PlaceCatalogueList from "@/app/features/geography/PlaceCatalogueList";
import ClientResolvedRecordLinks from "@/app/features/richText/ClientResolvedRecordLinks";
import fetchCommunitiesAtPlace from "@/app/lib/data/dhCommunities/fetchCommunitiesAtPlace";
import fetchEnvironmentsAtPlace from "@/app/lib/data/dhEnvironments/fetchEnvironmentsAtPlace";
import PageType from "@/app/lib/definitions/types/PageType";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import { recordImageByIdUrl } from "@/app/lib/utils/images/recordImageUrls";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";

/** The popover's title, the place's other names (SPEC-043 §5.2), and close. */
export function PlacePopoverHeader({
  title,
  aliases,
  onClose,
}: {
  title: string;
  aliases: string | null | undefined;
  onClose: () => void;
}) {
  const t = useTranslations("geography.popover");
  return (
    <div className="mb-2 flex items-start justify-between gap-2">
      <div>
        <h3 className="font-display text-base font-bold">{title}</h3>
        <AlsoKnownAs aliases={aliases} />
        <Ornament className="mt-1" />
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("close")}
        className="rounded p-1 text-ink-muted hover:bg-surface-alt"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/**
 * What the place popover shows about its place: picture, description, the
 * characters present, and for a zone the diary entries, communities and
 * environments that point at it. Landmarks carry no picture and are linked
 * from none of those three.
 */
export default function PlacePopoverDetails({
  place,
  title,
  description,
  entityListTarget,
  entitiesRefreshKey,
  readOnly,
}: {
  /** The zone, or `null` for a landmark. */
  place: NavigableChild | null;
  title: string;
  description: string | null;
  entityListTarget: EntityListTarget;
  entitiesRefreshKey: number;
  readOnly: boolean;
}) {
  return (
    <>
      {/* By id: one request for the one place shown. A fixed box, so the
          popover never jumps when the bytes land; `unoptimized`, see
          `RecordThumbnail`. */}
      {place?.imageId != null && (
        <Image
          src={recordImageByIdUrl(place.imageId, "display")}
          alt={title}
          width={264}
          height={160}
          unoptimized
          className="mb-2 h-40 w-full rounded-lg bg-surface-alt object-contain"
        />
      )}

      {description && (
        // Loaded client-side with the map, so its record links resolve
        // through a Server Action (SPEC-019 T5).
        <ClientResolvedRecordLinks values={[description]}>
          <div className="mb-3 text-sm italic text-ink-muted">
            {renderRichText(description)}
          </div>
        </ClientResolvedRecordLinks>
      )}

      <PlaceEntityList
        target={entityListTarget}
        refreshKey={entitiesRefreshKey}
        readOnly={readOnly}
      />

      {place && (
        <>
          <PlaceSessionMentions zoneId={place.id} />
          <PlaceCatalogueList
            zoneId={place.id}
            page={PageType.DhCommunity}
            load={fetchCommunitiesAtPlace}
            titleKey="dhCommunities.world.title"
          />
          {/* The DM's alone (SPEC-028 §5.5): a player's loader returns none. */}
          <PlaceCatalogueList
            zoneId={place.id}
            page={PageType.DhEnvironment}
            load={fetchEnvironmentsAtPlace}
            titleKey="dhEnvironments.world.title"
          />
        </>
      )}
    </>
  );
}
