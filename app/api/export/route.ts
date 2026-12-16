import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";
import requireApiDm from "@/app/lib/auth/requireApiDm";
import toErrorResponse from "@/app/lib/errors/toErrorResponse";
import fetchSettingData from "@/app/lib/data/export/fetchSettingData";
import buildSettingArchive from "@/app/lib/export/buildSettingArchive";
import defaultRecordImageStore from "@/app/lib/storage/defaultRecordImageStore";
import defaultMapImageStore from "@/app/lib/storage/defaultMapImageStore";
import type ImageStore from "@/app/lib/storage/ImageStore";

const reader = (store: ImageStore) => async (key: string) => {
  const image = await store.get(key);
  return image === null ? null : new Uint8Array(image.data);
};

/**
 * The whole setting as one zip (SPEC-033 T3), DM only: every record of
 * every domain, the places and landmarks, their images, the Markdown and
 * the manifest. `locale` picks the catalogue the Markdown is written in; it
 * defaults like the app does. Campaign material, users and reveals are not
 * in it (§3).
 */
export async function GET(request: Request) {
  const unauthorized = await requireApiDm();
  if (unauthorized) return unauthorized;

  const requestedLocale = new URL(request.url).searchParams.get("locale");
  const locale = hasLocale(routing.locales, requestedLocale)
    ? requestedLocale
    : routing.defaultLocale;

  try {
    const exportedAt = new Date();
    const [data, t] = await Promise.all([
      fetchSettingData(),
      getTranslations({ locale }),
    ]);
    const archive = await buildSettingArchive({
      data,
      t,
      exportedAt,
      readRecordImage: reader(defaultRecordImageStore),
      readMapImage: reader(defaultMapImageStore),
    });
    const day = exportedAt.toISOString().slice(0, 10);
    return new Response(Buffer.from(archive), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="setting-${day}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
