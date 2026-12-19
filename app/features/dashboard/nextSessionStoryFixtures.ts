import { today } from "@/.storybook/fixtures/calendar";
import AdventureStatus from "@/app/lib/definitions/enums/campaign/AdventureStatus";
import type { NextSession } from "@/app/lib/data/campaigns/fetchNextSession";

export const nextSession: NextSession = {
  campaignId: 1,
  campaignTitle: "La Corona di Cenere",
  currentDay: today,
  currentHour: null,
  adventure: {
    id: 3,
    title: "Le miniere di Valleferro",
    status: AdventureStatus.Active,
    position: 3,
    sceneCount: 4,
  },
  adventureCount: 3,
  partySize: 4,
  playerCount: 3,
};
