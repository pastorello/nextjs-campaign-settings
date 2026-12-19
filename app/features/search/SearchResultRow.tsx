"use client";

import { useContext } from "react";

import { Link } from "@/i18n/navigation";
import type {
  SearchDomain,
  SearchDomainGroup,
} from "@/app/lib/data/search/searchAllDomains";
import { PIN_DOMAIN_OF_SEARCH } from "@/app/lib/config/pins/pinnableDomains";
import PinsContext from "@/app/features/pins/PinsContext";
import SEARCH_DOMAIN_ICONS from "./searchDomainIcons";
import MatchedAliasHint from "./MatchedAliasHint";

interface SearchResultRowProps {
  domain: SearchDomain;
  item: SearchDomainGroup["items"][number];
  heading: string;
  href: string;
}

/**
 * One result: icon, the record's name as the only link (so its accessible
 * name stays the record's name), the alias it matched, an excerpt, and the
 * pin toggle a DM gets on a pinnable domain (SPEC-040 §5.2.3; the context is
 * absent for a player, §5.5).
 */
export default function SearchResultRow({
  domain,
  item,
  heading,
  href,
}: SearchResultRowProps) {
  const renderPin = useContext(PinsContext);
  const pinDomain = PIN_DOMAIN_OF_SEARCH[domain];
  const Icon = SEARCH_DOMAIN_ICONS[domain];
  return (
    <li className="flex gap-3 px-4 py-3">
      <Icon
        aria-hidden="true"
        data-testid="search-result-icon"
        className="mt-0.5 size-5 shrink-0 text-ornament"
      />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <Link
            href={href}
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
  );
}
