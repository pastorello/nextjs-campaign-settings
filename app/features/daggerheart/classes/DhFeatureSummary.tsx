import renderRichText from "@/app/lib/utils/data/renderRichText";

/** A class or subclass feature as read: its name over its formatted text. */
export default function DhFeatureSummary({
  feature,
}: {
  feature: { name: string; text: string };
}) {
  return (
    <>
      <p className="font-medium">{feature.name}</p>
      <div>{renderRichText(feature.text)}</div>
    </>
  );
}
