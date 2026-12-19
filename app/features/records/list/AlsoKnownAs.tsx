import clsx from "clsx";
import { useTranslations } from "next-intl";

import pageMetaFields from "@/app/lib/config/pageMetaFields";

/**
 * A record's other names under its title (SPEC-041 §5.2): "Noto anche come:
 * Fireball, Boule de feu". The list is the `searchAliases` meta's `getDatum`
 * — the stored lines normalised and joined — so the page shows exactly what
 * search matches. A record with no aliases draws nothing, not an empty label.
 *
 * Muted ink by default; a view that draws it on a dark band passes its own
 * colour, since muted ink on the band would fail contrast.
 */
export default function AlsoKnownAs({
  aliases,
  className = "text-sm text-ink-muted",
}: {
  aliases: string | null | undefined;
  className?: string;
}) {
  const t = useTranslations("common.fields.searchAliases");
  const list = pageMetaFields.searchAliases.getDatum(aliases ?? null);
  if (typeof list !== "string" || list === "") return null;

  return (
    <p className={clsx(className)} data-testid="also-known-as">
      {t("alsoKnownAs", { aliases: list })}
    </p>
  );
}
