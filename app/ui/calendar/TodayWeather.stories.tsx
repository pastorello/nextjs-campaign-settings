import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import TodayWeather from "./TodayWeather";

/** A generated weather report, as sentences (SPEC-036 §5.4). */
const meta = {
  component: TodayWeather,
  args: {
    report: {
      sky: "overcast",
      precipitation: "thunderstorm",
      wind: "strong",
      phenomena: [],
      isNight: false,
    },
  },
} satisfies Meta<typeof TodayWeather>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Storm: Story = {};

export const ArcticNight: Story = {
  args: {
    report: {
      sky: "clear",
      precipitation: null,
      wind: "calm",
      phenomena: ["aurora"],
      isNight: true,
    },
  },
};

export const Underground: Story = {
  args: {
    report: {
      sky: null,
      precipitation: null,
      wind: null,
      phenomena: ["dripping"],
      isNight: false,
    },
  },
};
