import listConfig from "@/app/lib/config/listConfig";
import type PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import LocationFilterControl from "@/app/features/geography/LocationFilterControl";
import EmptyState from "@/app/components/feedback/EmptyState";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";

/** Nothing at all: an empty section, which a DM fills from here. */
export default function EmptyEntityList({
  pageType,
  hasLocationFilter,
  newItemHref,
  t,
}: {
  pageType: PageType;
  hasLocationFilter: boolean;
  newItemHref: string | undefined;
  t: ServerTranslator;
}) {
  const { pageMessagesKey } = listConfig[pageType];
  return (
    <div className="mt-6 flow-root">
      {hasLocationFilter && <LocationFilterControl />}
      <EmptyState
        title={t(`${pageMessagesKey}.emptyTitle`)}
        description={t(`${pageMessagesKey}.emptyDescription`)}
        action={
          newItemHref && (
            <ButtonLink href={newItemHref}>
              {t(`${pageMessagesKey}.createFirst`)}
            </ButtonLink>
          )
        }
      />
    </div>
  );
}
