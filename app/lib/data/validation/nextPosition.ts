/**
 * The place at the end of an ordered collection, from a Prisma aggregate of
 * its positions: one past the highest, or 1 for an empty one. Never the row
 * count plus one, which a delete's gap makes a position already taken
 * (TD-180).
 */
export default function nextPosition(aggregate: {
  _max: { position: number | null };
}): number {
  return (aggregate._max.position ?? 0) + 1;
}
