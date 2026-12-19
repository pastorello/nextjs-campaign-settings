import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";
import DhClassMetaField from "@/app/lib/definitions/enums/daggerheart/DhClassMetaField";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import DhClassPage from "@/app/lib/definitions/interfaces/daggerheart/DhClassPage";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";
import { displayFont } from "@/app/styles/fonts";
import PageHeader from "@/app/components/typography/PageHeader";
import AlsoKnownAs from "@/app/features/records/list/AlsoKnownAs";
import { splitSearchAliases } from "@/app/lib/utils/validators/searchAliasesValidator";
import DetailLayout from "@/app/components/layout/DetailLayout";
import DataCard from "@/app/components/cards/DataCard";
import OnThisPage from "@/app/components/navigation/OnThisPage";
import DhDomainCardsByLevel from "@/app/features/daggerheart/domain-cards/DhDomainCardsByLevel";
import DhSubclassOnClassPage from "./DhSubclassOnClassPage";
import SessionMentions from "@/app/features/sessionMentions/SessionMentions";

/** A titled section of the class page, named by its `h2`. */
function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      id={id}
      className="flex scroll-mt-4 flex-col gap-3"
    >
      <h2 id={`${id}-title`} className={`${displayFont.className} text-xl`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * A class's page (SPEC-021 §5.4, T6; laid out per SPEC-037 §5.7): the class's
 * description, then its features
 * in order, its Hope feature at its fixed cost of 3 Hope, its subclasses with
 * their features by tier, then every card of its two domains grouped by
 * level as card views. Its numbers, domains, origin and items sit in a side
 * data card, with links to the sections under it.
 *
 * Not async: the route reads the data and mounts the record-link targets
 * above it (SPEC-019 T5), so every formatted text here renders its links,
 * and the session mentions of the class and its subclasses (SPEC-039 T4).
 */
export default function DhClassPageView({
  page,
  system,
}: {
  page: DhClassPage;
  system: GameSystem;
}) {
  const t = useTranslations();
  const { dhClass, domains, subclasses, cards } = page;

  const sections = [
    { id: "class-features", title: t("dhClasses.features.title") },
    { id: "hope-feature", title: t("dhClasses.hopeFeature.legend") },
    { id: "subclasses", title: t("dhSubclasses.page.title") },
    { id: "domain-cards", title: t("dhClasses.classPage.domainCards") },
  ];

  const aside = (
    <>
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
      <OnThisPage title={t("common.detail.onThisPage")} sections={sections} />
    </>
  );

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader
        subtitle={
          splitSearchAliases(dhClass.searchAliases ?? "").length > 0 && (
            <AlsoKnownAs aliases={dhClass.searchAliases} className="" />
          )
        }
      >
        {dhClass.name}
      </PageHeader>
      <DetailLayout
        aside={aside}
        asideLabel={t("dhClasses.classPage.dataCard")}
      >
        {dhClass.description && (
          <div className="text-lg">
            {pageMetaFields.description.getDatum(dhClass.description)}
          </div>
        )}
        {/* SPEC-039 T4: the diary entries linking to the class. */}
        <SessionMentions domain="dhClasses" id={dhClass.id} headingLevel="h2" />

        <Section id="class-features" title={t("dhClasses.features.title")}>
          <ul className="flex flex-col gap-3">
            {dhClass.features.map((feature) => (
              <li key={feature.id}>
                <h3 className="font-semibold">{feature.name}</h3>
                <div className="text-sm">{renderRichText(feature.text)}</div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="hope-feature" title={t("dhClasses.hopeFeature.legend")}>
          <div>
            <h3 className="font-semibold">{dhClass.hopeFeatureName}</h3>
            <p className="text-sm text-ink-muted">
              {t("dhClasses.hopeFeature.cost")}
            </p>
            <div className="text-sm">
              {pageMetaFields[DhClassMetaField.hopeFeatureText].getDatum(
                dhClass.hopeFeatureText
              )}
            </div>
          </div>
        </Section>

        <Section id="subclasses" title={t("dhSubclasses.page.title")}>
          {subclasses.length === 0 ? (
            <p className="text-ink-muted">
              {t("dhClasses.classPage.noSubclasses")}
            </p>
          ) : (
            subclasses.map((subclass) => (
              <DhSubclassOnClassPage key={subclass.id} subclass={subclass} />
            ))
          )}
        </Section>

        <Section id="domain-cards" title={t("dhClasses.classPage.domainCards")}>
          <DhDomainCardsByLevel cards={cards} levelHeading="h3" />
        </Section>
      </DetailLayout>
    </div>
  );
}
