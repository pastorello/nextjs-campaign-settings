import clsx from "clsx";
import { useTranslations } from "next-intl";

import { dhDomainColourOf } from "@/app/lib/config/daggerheart/dhDomainColours";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhDomainMetaField from "@/app/lib/definitions/enums/daggerheart/DhDomainMetaField";
import DhDomain from "@/app/lib/definitions/interfaces/daggerheart/DhDomain";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import { displayFont } from "@/app/styles/fonts";
import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import AlsoKnownAs from "@/app/features/records/list/AlsoKnownAs";
import Ornament from "@/app/components/typography/Ornament";

/**
 * The top of a domain's page (SPEC-021 §5.2; SPEC-037 §5.7): a raised card
 * edged in the domain's colour, with its emblem (or a diamond on a swatch
 * of the colour when it has none), its name as the page heading over the
 * ornament, its origin and its formatted description.
 */
export default function DhDomainHeader({ domain }: { domain: DhDomain }) {
  const t = useTranslations();
  const colour = dhDomainColourOf(domain.colour);

  return (
    <header className="flex overflow-hidden rounded-lg border border-rule bg-surface-raised text-ink">
      {/* The domain's colour as an edge: the band class is a checked
          background, and the edge carries no text. */}
      <span
        aria-hidden="true"
        className={clsx("w-2 flex-none", colour.bandClass)}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-5 p-6 sm:flex-row sm:items-start">
        {domain.image ? (
          <div className="w-full flex-none sm:w-40">
            <RecordDisplayImage
              image={domain.image}
              name={t("dhDomains.emblemAlt", { domain: domain.name })}
            />
          </div>
        ) : (
          <span
            aria-hidden="true"
            className={clsx(
              "grid size-16 flex-none place-items-center rounded-lg text-2xl",
              colour.bandClass
            )}
          >
            ◆
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className={`${displayFont.className} text-3xl/tight font-bold`}>
            {domain.name}
          </h1>
          <AlsoKnownAs
            aliases={domain.searchAliases}
            className="text-ink-muted"
          />
          <Ornament />
          <p className="text-ink-muted">
            {t("daggerheart.fields.origin.label")}:{" "}
            {resolveFieldValue(
              pageMetaFields[DhDomainMetaField.origin],
              domain.origin,
              t
            )}
          </p>
          <div className="text-lg">
            {pageMetaFields.description.getDatum(domain.description ?? "")}
          </div>
        </div>
      </div>
    </header>
  );
}
