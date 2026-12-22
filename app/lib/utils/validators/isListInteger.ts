import { MAX_INT4 } from "../../config/constants";

/**
 * A whole number from 0 to `int4`'s top: what a list's integer filters and
 * ids may hold (TD-189). Anything else from the URL reached Prisma or
 * Postgres and failed the page.
 */
const isListInteger = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= MAX_INT4;

export default isListInteger;
