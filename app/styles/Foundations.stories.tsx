import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import Ornament from "@/app/components/typography/Ornament";

/**
 * SPEC-035's foundations: the semantic colour tokens (ADR-0022), the two type
 * faces and the ornament. The contrast figures are the spec's §5.1 table,
 * measured against `surface` / `surface-raised` / `surface-sunken`.
 */
const meta = {
  title: "Foundations/Overview",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLOURS = [
  { token: "surface", swatch: "bg-surface", use: "Page ground" },
  {
    token: "surface-raised",
    swatch: "bg-surface-raised",
    use: "Cards, tables, inputs, modals",
  },
  {
    token: "surface-sunken",
    swatch: "bg-surface-sunken",
    use: "Sidebar, wells",
  },
  {
    token: "surface-alt",
    swatch: "bg-surface-alt",
    use: "Zebra rows, placeholders, DM-only callouts",
  },
  {
    token: "ink",
    swatch: "bg-ink",
    use: "Text and headings — 13.4 / 14.6 / 11.7",
  },
  {
    token: "ink-muted",
    swatch: "bg-ink-muted",
    use: "Labels, secondary text — 6.8 / 7.4 / 5.9",
  },
  {
    token: "accent",
    swatch: "bg-accent",
    use: "Rubric red: primary action, links — 8.7 / 9.5 / 7.6",
  },
  {
    token: "accent-strong",
    swatch: "bg-accent-strong",
    use: "Hover and pressed state of accent",
  },
  {
    token: "on-accent",
    swatch: "bg-on-accent",
    use: "Text on an accent fill — 9.5 on accent",
  },
  {
    token: "ornament",
    swatch: "bg-ornament",
    use: "Gilt: eyebrows, tags, ornaments — 5.3 / 5.8 / 4.6",
  },
  { token: "rule", swatch: "bg-rule", use: "Decorative borders only (1.75:1)" },
  {
    token: "rule-strong",
    swatch: "bg-rule-strong",
    use: "Control borders — 3.5 / 3.9 / 3.1",
  },
  {
    token: "danger",
    swatch: "bg-danger",
    use: "Destructive actions, errors — 5.7 / 6.2 / 5.0",
  },
  {
    token: "danger-strong",
    swatch: "bg-danger-strong",
    use: "Hover and pressed state of danger",
  },
  {
    token: "success",
    swatch: "bg-success",
    use: "Success states — 6.4 / 7.0 / 5.6",
  },
  { token: "focus", swatch: "bg-focus", use: "Focus ring" },
  {
    token: "fear",
    swatch: "bg-fear",
    use: "Daggerheart's Fear marker — 9.7 / 10.6 / 8.5",
  },
  {
    token: "milestone",
    swatch: "bg-milestone",
    use: "Daggerheart's scene milestone — 6.5 / 7.0 / 5.6",
  },
  {
    token: "event-campaign",
    swatch: "bg-event-campaign",
    use: "A campaign's own event on a calendar, indigo ink — 8.3 / 9.0 / 7.2",
  },
  {
    token: "event-history",
    swatch: "bg-event-history",
    use: "A world-history event on a calendar, umber, dashed — 6.7 / 7.3 / 5.9",
  },
  {
    token: "landmark-food-drink",
    swatch: "bg-landmark-food-drink",
    use: "A landmark's category on the map, burnt orange — 4.8 / 5.2 / 4.2",
  },
  {
    token: "landmark-shopping",
    swatch: "bg-landmark-shopping",
    use: "A landmark's category on the map, plum — 6.8 / 7.4 / 5.9",
  },
  {
    token: "landmark-transport",
    swatch: "bg-landmark-transport",
    use: "A landmark's category on the map, woad blue — 6.1 / 6.6 / 5.3",
  },
  {
    token: "landmark-lodging",
    swatch: "bg-landmark-lodging",
    use: "A landmark's category on the map, teal — 4.8 / 5.3 / 4.2",
  },
  {
    token: "landmark-health",
    swatch: "bg-landmark-health",
    use: "A landmark's category on the map, madder red — 5.4 / 5.8 / 4.7",
  },
  {
    token: "landmark-entertainment",
    swatch: "bg-landmark-entertainment",
    use: "A landmark's category on the map, ochre — 4.7 / 5.1 / 4.1",
  },
  {
    token: "landmark-nature",
    swatch: "bg-landmark-nature",
    use: "A landmark's category on the map, forest green — 5.3 / 5.8 / 4.6",
  },
  {
    token: "landmark-services",
    swatch: "bg-landmark-services",
    use: "A landmark's category on the map, slate indigo — 8.4 / 9.2 / 7.3",
  },
  {
    token: "landmark-education",
    swatch: "bg-landmark-education",
    use: "A landmark's category on the map, sea green — 5.1 / 5.6 / 4.5",
  },
  {
    token: "landmark-religion",
    swatch: "bg-landmark-religion",
    use: "A landmark's category on the map, umber — 6.7 / 7.3 / 5.8",
  },
  {
    token: "landmark-business",
    swatch: "bg-landmark-business",
    use: "A landmark's category on the map, stone grey — 5.9 / 6.4 / 5.1",
  },
  {
    token: "landmark-tourism",
    swatch: "bg-landmark-tourism",
    use: "A landmark's category on the map, rose madder — 5.4 / 5.9 / 4.7",
  },
  {
    token: "landmark-emergency",
    swatch: "bg-landmark-emergency",
    use: "A landmark's category on the map, vermilion — 4.8 / 5.3 / 4.2",
  },
  {
    token: "landmark-utilities",
    swatch: "bg-landmark-utilities",
    use: "A landmark's category on the map, charcoal — 10.3 / 11.2 / 9.0",
  },
];

export const Colours: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4 p-8">
      {COLOURS.map(({ token, swatch, use }) => (
        <figure
          key={token}
          className="m-0 overflow-hidden rounded-lg border border-rule bg-surface-raised"
        >
          <div className={`h-16 border-b border-rule ${swatch}`} />
          <figcaption className="flex flex-col gap-1 p-3">
            <code className="text-sm font-semibold text-ink">{token}</code>
            <span className="text-sm text-ink-muted">{use}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("rule-strong")).toBeVisible();
  },
};

export const Type: Story = {
  render: () => (
    <div className="flex flex-col gap-4 p-8">
      <p className="font-display text-sm font-bold tracking-widest text-ornament uppercase">
        Cinzel · eyebrow
      </p>
      <h1 className="font-display text-4xl font-bold">
        Cinzel · titolo di pagina
      </h1>
      <h2 className="font-display text-xl font-bold">
        Cinzel · titolo di sezione
      </h2>
      <Ornament />
      <p className="max-w-prose text-lg">
        EB Garamond · testo. Cresciuta tra i copisti di Varnhal, Maelis entrò
        nella Torre Cinerea come apprendista cartografa.
      </p>
      <p className="max-w-prose text-lg text-ink-muted italic">
        EB Garamond corsivo · epigrafe di una scheda.
      </p>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Cinzel"
    );
  },
};
