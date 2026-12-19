import { useTranslations } from "next-intl";

/**
 * The other name a search result was found by (SPEC-041 §5.3), drawn beside
 * the record's name — "Palla di fuoco · _Fireball_" — so an alias-only match
 * explains itself. Screen readers hear "found as Fireball" instead of the dot.
 * Shared by the search page and the record-link picker.
 */
export default function MatchedAliasHint({ alias }: { alias: string }) {
  const t = useTranslations("common.fields.searchAliases");

  return (
    <span className="text-sm text-ink-muted" data-testid="search-result-alias">
      <span aria-hidden="true">· </span>
      <span className="sr-only">{t("matched")} </span>
      <em>{alias}</em>
    </span>
  );
}
