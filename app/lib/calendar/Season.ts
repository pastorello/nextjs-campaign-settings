/** The four seasons of the world's year, northern-hemisphere style (SPEC-036 §5.4). */
export const SEASONS = ["winter", "spring", "summer", "autumn"] as const;

type Season = (typeof SEASONS)[number];

export default Season;
