import Card from "@/app/components/cards/Card";
import { Eyebrow } from "@/app/components/typography/Eyebrow";

/**
 * "In questa pagina" (SPEC-037 §5.7): links to a long record page's own
 * sections, by their ids, in the side column under the data card.
 */
const OnThisPage = ({
  title,
  sections,
}: {
  title: string;
  sections: { id: string; title: string }[];
}) => (
  <Card as="nav" isCompact aria-label={title} className="flex flex-col gap-2">
    <Eyebrow as="h2">{title}</Eyebrow>
    <ul className="flex flex-col gap-1">
      {sections.map(({ id, title: label }) => (
        <li key={id}>
          <a href={`#${id}`} className="text-accent hover:underline">
            {label}
          </a>
        </li>
      ))}
    </ul>
  </Card>
);

export default OnThisPage;
