import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import requireDmPage from "@/app/lib/auth/requireDmPage";
import listConfig from "@/app/lib/config/listConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import importSetting from "@/app/lib/data/import/importSetting";
import previewSettingImport from "@/app/lib/data/import/previewSettingImport";
import {
  EXPORT_DOMAINS,
  type ExportDomain,
} from "@/app/lib/utils/export/exportManifest";
import ImportSettingForm from "@/app/features/import/ImportSettingForm";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.import");
  return { title: t("title") };
}

/**
 * Imports a setting archive (SPEC-033 T6): the DM's alone. Players never
 * reach it — the proxy lets them into an allow-list of pages only — and
 * `requireDmPage` is the second layer, as on every DM page (ADR-0020).
 */
export default async function ImportPage() {
  await requireDmPage();
  const t = await getTranslations();
  const pageTypes = new Set<string>(Object.values(PageType));
  const domainLabels = Object.fromEntries(
    EXPORT_DOMAINS.map((domain) => [
      domain,
      pageTypes.has(domain)
        ? t(`${listConfig[domain as PageType].pageMessagesKey}.title`)
        : t(`common.export.${domain === "places" ? "places" : "landmarks"}`),
    ])
  ) as Record<ExportDomain, string>;

  return (
    <div className="w-full">
      <PageHeader className="mb-6">{t("common.import.title")}</PageHeader>
      <ImportSettingForm
        preview={previewSettingImport}
        run={importSetting}
        domainLabels={domainLabels}
      />
    </div>
  );
}
