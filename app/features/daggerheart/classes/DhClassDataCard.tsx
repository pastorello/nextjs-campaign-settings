import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhClassMetaField from "@/app/lib/definitions/enums/daggerheart/DhClassMetaField";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import DhClassPage from "@/app/lib/definitions/interfaces/daggerheart/DhClassPage";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";
import DataCard from "@/app/components/cards/DataCard";

/** A class's numbers, domains, origin and items: the class page's side card. */
export default function DhClassDataCard({
  dhClass,
  domains,
  system,
}: {
  dhClass: DhClassPage["dhClass"];
  domains: DhClassPage["domains"];
  system: GameSystem;
}) {
  const t = useTranslations();
  return (
    <DataCard
      title={t("dhClasses.classPage.dataCard")}
      entries={[
        {
          label: t("dhClasses.fields.startingEvasion.label"),
          value: dhClass.startingEvasion,
          isFigure: true,
        },
        {
          label: t("dhClasses.fields.startingHp.label"),
          value: dhClass.startingHp,
          isFigure: true,
        },
        {
          label: t("dhClasses.classPage.domains"),
          value: (
            <ul className="flex flex-wrap gap-2">
              {domains.map((domain) => (
                <li key={domain.id}>
                  <Link
                    href={dashboardPath(system, `/domains/${domain.id}`)}
                    className="inline-flex min-h-9 items-center rounded-full border border-rule bg-surface px-3 text-accent hover:underline"
                  >
                    {domain.name}
                  </Link>
                </li>
              ))}
            </ul>
          ),
        },
        {
          label: t("daggerheart.fields.origin.label"),
          value: resolveFieldValue(
            pageMetaFields[DhClassMetaField.origin],
            dhClass.origin,
            t
          ),
        },
        {
          label: t("dhClasses.fields.classItems.label"),
          value:
            dhClass.classItems &&
            pageMetaFields[DhClassMetaField.classItems].getDatum(
              dhClass.classItems
            ),
        },
      ]}
    />
  );
}
