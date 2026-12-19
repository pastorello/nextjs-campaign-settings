"use client";

import { useContext } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import recordHref, {
  RECORD_LIST_PATH,
} from "@/app/lib/utils/search/recordHref";
import type {
  SearchAllDomainsResult,
  SearchDomain,
  SearchDomainGroup,
} from "@/app/lib/data/search/searchAllDomains";
import { PIN_DOMAIN_OF_SEARCH } from "@/app/lib/config/pins/pinnableDomains";
import PinsContext from "@/app/features/pins/PinsContext";
import SEARCH_DOMAIN_ICONS from "./searchDomainIcons";
import MatchedAliasHint from "./MatchedAliasHint";

/**
 * One entry per domain, in the spec's fixed render order (SPEC-011 §5.3):
 * Spells, Magic Items, NPCs, Deities, Factions, Places, then the Daggerheart
 * catalogues (SPEC-021 T7). Where each result and
 * each "see all" link lead is `recordHref`/`RECORD_LIST_PATH`, shared with
 * formatted-text record links (SPEC-019).
 */
const DOMAIN_ORDER: {
  domain: SearchDomain;
  headingNamespace: string;
  headingKey: string;
}[] = [
  {
    domain: "spells",
    headingNamespace: "common.cards",
    headingKey: "spells",
  },
  {
    domain: "magicItems",
    headingNamespace: "common.cards",
    headingKey: "magicItems",
  },
  {
    domain: "npc",
    headingNamespace: "common.cards",
    headingKey: "npc",
  },
  {
    domain: "deities",
    headingNamespace: "common.cards",
    headingKey: "deities",
  },
  {
    domain: "factions",
    headingNamespace: "common.nav",
    headingKey: "factions",
  },
  {
    // No list page to cap against (§5.4) — a Places group is never capped
    // in practice at this DM's current tree size, but the cap/UI still
    // apply uniformly rather than special-casing this one group.
    domain: "places",
    headingNamespace: "search.page.groups",
    headingKey: "places",
  },
  // SPEC-021 T7 — searched under `daggerheart` alone, so under `dnd5e`
  // these groups are always empty and hidden.
  ...(
    [
      "dhDomains",
      "dhDomainCards",
      "dhClasses",
      "dhSubclasses",
      "dhAncestries",
      "dhCommunities",
      "dhAdversaries",
      "dhEnvironments",
      "dhWeapons",
      "dhArmor",
      "dhLoot",
    ] as const
  ).map((domain) => ({
    domain,
    headingNamespace: "common.cards",
    headingKey: domain,
  })),
];

function DomainGroup({
  domain,
  group,
  heading,
  term,
}: {
  domain: SearchDomain;
  group: SearchDomainGroup;
  heading: string;
  term: string;
}) {
  const t = useTranslations("search.page");
  const system = useGameSystem();
  const listPath = RECORD_LIST_PATH[domain];
  const Icon = SEARCH_DOMAIN_ICONS[domain];
  // SPEC-040 §5.2.3: a DM's result of a pinnable domain carries the pin
  // toggle; the context is absent for a player (§5.5).
  const renderPin = useContext(PinsContext);
  const pinDomain = PIN_DOMAIN_OF_SEARCH[domain];

  if (group.total === 0) return null;

  return (
    <section className="mb-6">
      <h2 className="mb-2 font-display text-lg font-semibold">
        {heading} (<span role="status">{group.total}</span>)
      </h2>
      <ul
        data-testid={`search-group-${domain}`}
        className="divide-y divide-rule rounded-lg border border-rule bg-surface-raised"
      >
        {group.items.map((item) => (
          <li key={item.id} className="flex gap-3 px-4 py-3">
            <Icon
              aria-hidden="true"
              data-testid="search-result-icon"
              className="mt-0.5 size-5 shrink-0 text-ornament"
            />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                {/* Only the name is the link, so its accessible name stays
                    the record's name, as before the row grew. */}
                <Link
                  href={recordHref(system, domain, item)}
                  className="font-display font-semibold text-accent hover:underline"
                >
                  {item.name}
                </Link>
                {item.matchedAlias !== undefined && (
                  <MatchedAliasHint alias={item.matchedAlias} />
                )}
                <span className="text-sm text-ink-muted">{heading}</span>
              </p>
              {item.excerpt !== undefined && (
                <p
                  className="text-sm text-ink-muted"
                  data-testid="search-result-excerpt"
                >
                  {item.excerpt}
                </p>
              )}
            </div>
            {pinDomain && renderPin && (
              <div className="shrink-0">{renderPin(pinDomain, item.id)}</div>
            )}
          </li>
        ))}
      </ul>
      {listPath && group.total > group.items.length && (
        <Link
          href={dashboardPath(
            system,
            `${listPath}?query=${encodeURIComponent(term)}`
          )}
          className="mt-1 inline-block text-sm text-accent hover:underline"
        >
          {t("seeAll", { count: group.total, domain: heading })}
        </Link>
      )}
    </section>
  );
}

export default function CrossEntitySearchResults({
  term,
  results,
}: {
  term: string;
  results: SearchAllDomainsResult;
}) {
  const t = useTranslations("search.page");
  const tCards = useTranslations("common.cards");
  const tNav = useTranslations("common.nav");
  const tGroups = useTranslations("search.page.groups");

  const headingFor = (namespace: string, key: string) => {
    switch (namespace) {
      case "common.cards":
        return tCards(key);
      case "common.nav":
        return tNav(key);
      default:
        return tGroups(key);
    }
  };

  if (!term) {
    return <p className="text-ink-muted">{t("prompt")}</p>;
  }

  const hasAnyMatch = DOMAIN_ORDER.some(
    ({ domain }) => results[domain].total > 0
  );

  if (!hasAnyMatch) {
    return <p className="text-ink-muted">{t("noMatches", { term })}</p>;
  }

  return (
    <div>
      {DOMAIN_ORDER.map(({ domain, headingNamespace, headingKey }) => (
        <DomainGroup
          key={domain}
          domain={domain}
          group={results[domain]}
          heading={headingFor(headingNamespace, headingKey)}
          term={term}
        />
      ))}
    </div>
  );
}
