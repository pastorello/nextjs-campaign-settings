import Card from "./Card";
import { dataLabelClass } from "./DataCard";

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
  <Card as="nav" compact aria-label={title} className="flex flex-col gap-2">
    <h2 className={dataLabelClass}>{title}</h2>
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
