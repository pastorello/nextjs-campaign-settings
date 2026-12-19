import { Link } from "@/i18n/navigation";

/** Named links in a row, comma-separated. */
export default function StatBlockLinks({
  links,
}: {
  links: readonly { id: number; name: string; href: string }[];
}) {
  return links.map((link, index) => (
    <span key={link.id}>
      {index > 0 && ", "}
      <Link href={link.href} className="text-accent underline">
        {link.name}
      </Link>
    </span>
  ));
}
