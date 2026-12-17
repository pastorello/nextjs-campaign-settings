import { z } from "zod";

import { GAME_SYSTEMS } from "@/app/lib/definitions/GameSystem";
import { PINNABLE_DOMAINS } from "@/app/lib/definitions/types/PinnableDomain";

/**
 * What a pin or unpin names (SPEC-040 §7): the system whose list it is in,
 * a domain from the closed pinnable list, and the record's id. Whether the
 * domain belongs to the system is checked by the caller (`isPinnableIn`), so
 * the refusal lands on `domain` with its own key.
 */
const pinTargetSchema = z.object({
  system: z.enum(GAME_SYSTEMS),
  domain: z.enum(PINNABLE_DOMAINS),
  recordId: z.coerce.number().int().positive(),
});

export default pinTargetSchema;
