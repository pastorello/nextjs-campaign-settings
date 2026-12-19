import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("credits");
  return { title: t("title") };
}

// `wrap-anywhere`: the licence URLs are shown in full and are longer than
// a phone is wide.
const linkClassName =
  "text-accent underline wrap-anywhere hover:text-accent-strong";

/**
 * The credits view: the attribution the SRD 5.2.1's licence asks for wherever
 * its material is used (`docs/domain/licensing.md` §3, `NOTICE.md`).
 *
 * Shared by every system and open to a player (`PLAYER_PAGES`) — it reads
 * nothing from the database. The statement is the licence's own wording, so
 * it is the same English text in both catalogues; `credits.test.tsx` holds it
 * equal to `NOTICE.md`'s.
 */
export default async function CreditsPage() {
  const t = await getTranslations("credits");

  return (
    <div className="w-full">
      <PageHeader className="mb-6">{t("title")}</PageHeader>
      <section aria-labelledby="credits-srd" className="max-w-2xl">
        <h2
          id="credits-srd"
          className="mb-2 font-display text-lg font-semibold"
        >
          {t("srd.heading")}
        </h2>
        <p className="mb-4 text-ink-muted">{t("srd.usedFor")}</p>
        <blockquote lang="en" className="border-l-4 border-rule pl-4 text-ink">
          <p>
            {t.rich("srd.statement", {
              source: (chunks) => (
                <a
                  href="https://www.dndbeyond.com/srd"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  {chunks}
                </a>
              ),
              licence: (chunks) => (
                <a
                  href="https://creativecommons.org/licenses/by/4.0/legalcode"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  {chunks}
                </a>
              ),
            })}
          </p>
        </blockquote>
      </section>
    </div>
  );
}
