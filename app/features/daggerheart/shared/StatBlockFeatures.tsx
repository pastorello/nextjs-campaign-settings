import StatBlockFeatureLine from "./StatBlockFeatureLine";

type Feature = Parameters<typeof StatBlockFeatureLine>[0]["feature"] & {
  id: number;
};

/** A stat block's features under their heading; nothing when there are none. */
export default function StatBlockFeatures({
  title,
  features,
}: {
  title: string;
  features: readonly Feature[];
}) {
  if (features.length === 0) return null;
  return (
    <section className="border-t border-rule pt-2">
      <p className="mb-1 font-semibold uppercase">{title}</p>
      <ul className="space-y-2">
        {features.map((feature) => (
          <li key={feature.id}>
            <StatBlockFeatureLine feature={feature} />
          </li>
        ))}
      </ul>
    </section>
  );
}
