/**
 * Pathfinder 2e's environments (GM Core, "Environment"): the eight common
 * ones, then the five extreme ones (SPEC-036 §5.5). Identifiers, not
 * display strings: names are UI copy in the message catalogues.
 */
export const COMMON_ENVIRONMENTS = [
  "aquatic",
  "arctic",
  "desert",
  "forest",
  "mountain",
  "plains",
  "swamp",
  "urban",
] as const;

export const EXTREME_ENVIRONMENTS = [
  "aerial",
  "glacier",
  "volcanic",
  "undersea",
  "underground",
] as const;

export const WORLD_ENVIRONMENTS = [
  ...COMMON_ENVIRONMENTS,
  ...EXTREME_ENVIRONMENTS,
] as const;

type WorldEnvironment = (typeof WORLD_ENVIRONMENTS)[number];

export default WorldEnvironment;

/** A campaign that never picked one reads as this. */
export const DEFAULT_WORLD_ENVIRONMENT: WorldEnvironment = "plains";

export function isWorldEnvironment(value: unknown): value is WorldEnvironment {
  return (WORLD_ENVIRONMENTS as readonly unknown[]).includes(value);
}

/** Below the waves or the ground: there is no sky, so no weather as such. */
export function isSheltered(environment: WorldEnvironment): boolean {
  return environment === "undersea" || environment === "underground";
}
