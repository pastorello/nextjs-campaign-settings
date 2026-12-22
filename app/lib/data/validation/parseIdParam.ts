import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_INT4 } from "@/app/lib/config/constants";

// Record ids are positive integers. `parseInt` was accepting anything: "abc"
// became NaN and went straight into a Prisma `where`, and "1.5" silently became
// 1. Anything that is not a whole positive number is a client error, not a
// lookup that happens to miss.
// Every record id is an `int4` (TD-189): a larger one was a Postgres P2020,
// so a 500, rather than the 400 it is.
const idSchema = z.coerce.number().int().positive().max(MAX_INT4);

/**
 * Validates a route's `:id` segment. Returns the parsed number, or the 400
 * response the handler should return:
 *
 * ```ts
 * const id = parseIdParam(theParams.id);
 * if (id instanceof NextResponse) return id;
 * ```
 */
export default function parseIdParam(raw: string): number | NextResponse {
  const parsed = idSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid id", details: parsed.error.flatten().formErrors },
      { status: 400 }
    );
  }
  return parsed.data;
}
