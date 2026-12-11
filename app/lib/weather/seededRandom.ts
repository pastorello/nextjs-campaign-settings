/**
 * A small deterministic PRNG (mulberry32) seeded from a list of integers,
 * so the same campaign, day, part of the day and re-roll count always
 * describe the same weather (SPEC-036 §5.4). Not for anything secret.
 */
export function seededRandom(...parts: number[]): () => number {
  // FNV-1a over the parts' 32-bit words.
  let seed = 0x811c9dc5;
  for (const part of parts) {
    seed ^= part | 0;
    seed = Math.imul(seed, 0x01000193);
  }
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
