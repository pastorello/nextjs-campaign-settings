import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { fightScene } from "@/.storybook/fixtures/campaigns";
import type { SceneCreatureWithAdversary } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import type { EncounterAdjustmentsApi } from "@/app/lib/hooks/useEncounterAdjustments";
import CreatureCountControls from "./CreatureCountControls";

const creature = fightScene.creatures[0] as SceneCreatureWithAdversary;

function adjustments(
  counted: ReturnType<EncounterAdjustmentsApi["counted"]>
): EncounterAdjustmentsApi {
  return {
    partySize: 4,
    defaultPartySize: 4,
    partySizeOverridden: false,
    setPartySize: fn(),
    resetPartySize: fn(),
    counted: () => counted,
    countedRows: (rows) => [...rows],
    isAdjusted: () => false,
    setExcluded: fn(),
    setCountedQuantity: fn(),
    resetCreatures: fn(),
  };
}

const meta = {
  component: CreatureCountControls,
  args: {
    creature,
    adjustments: adjustments({ excluded: false, quantity: 3 }),
  },
} satisfies Meta<typeof CreatureCountControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Counted: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: 'Conta un "Predone del passo" in più',
      })
    );
    await expect(args.adjustments.setCountedQuantity).toHaveBeenCalledWith(
      creature,
      4
    );
  },
};

export const CountedFewer: Story = {
  args: { adjustments: adjustments({ excluded: false, quantity: 2 }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("contati 2 di 3")).toBeVisible();
  },
};

export const Excluded: Story = {
  args: { adjustments: adjustments({ excluded: true, quantity: 3 }) },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /in più/ })
    ).not.toBeInTheDocument();
  },
};
