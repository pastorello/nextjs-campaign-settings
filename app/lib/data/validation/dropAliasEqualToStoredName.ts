import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import { aliasesWithoutName } from "./withSearchAliasesResolved";

/**
 * An update payload's search aliases checked against the record's stored
 * name (SPEC-041 §5.1), for the one case the schema cannot settle: the
 * payload carries `searchAliases` but not `name`, because only the aliases
 * were edited (an update posts only what changed). `readName` is the
 * domain's own lookup by id, called only then; `entity` names the record in
 * the error when that read fails.
 */
export default async function dropAliasEqualToStoredName<
  T extends Record<string, unknown>,
>(
  data: T,
  entity: string,
  readName: (id: number) => Promise<string | null | undefined>
): Promise<T> {
  const { id, name: postedName, searchAliases } = data;
  if (
    typeof searchAliases !== "string" ||
    postedName !== undefined ||
    typeof id !== "number"
  ) {
    return data;
  }
  let name: string | null | undefined;
  try {
    name = await readName(id);
  } catch (error) {
    throw toDatabaseError(`reading the ${entity}'s name`, error);
  }
  return {
    ...data,
    searchAliases: aliasesWithoutName(searchAliases, name ?? undefined),
  };
}
