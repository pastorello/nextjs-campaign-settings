import type { getTranslations } from "next-intl/server";

/** The unscoped translator a server component gets from `getTranslations()`. */
type ServerTranslator = Awaited<ReturnType<typeof getTranslations>>;

export default ServerTranslator;
