import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import DhSubclassFeatureTier from "@/app/lib/definitions/enums/daggerheart/DhSubclassFeatureTier";
import type Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import type Scene from "@/app/lib/definitions/interfaces/campaign/Scene";
import type SceneCreature from "@/app/lib/definitions/interfaces/campaign/SceneCreature";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/lib/data/campaigns/fetchRulesSystem", () => ({
  default: () => Promise.resolve("dnd5e"),
}));

// Every collection's highest position is 3, though a delete may have left
// fewer rows than that.
const { create, aggregate } = vi.hoisted(() => ({
  create: vi.fn<(args: { data: { position: number } }) => Promise<object>>(),
  aggregate: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => {
  const model = { create, aggregate };
  return {
    default: {
      scene: model,
      sceneCreature: model,
      loot: model,
      dhAdversaryExperience: model,
      dhAdversaryFeature: model,
      dhClassFeature: model,
      dhEnvironmentFeature: model,
      dhSubclassFeature: model,
    },
  };
});

import createLoot from "@/app/lib/data/campaigns/createLoot";
import createScene from "@/app/lib/data/campaigns/createScene";
import createSceneCreature from "@/app/lib/data/campaigns/createSceneCreature";
import createDhAdversaryExperience from "@/app/lib/data/dhAdversaries/createDhAdversaryExperience";
import createDhAdversaryFeature from "@/app/lib/data/dhAdversaries/createDhAdversaryFeature";
import createDhClassFeature from "@/app/lib/data/dhClasses/createDhClassFeature";
import createDhEnvironmentFeature from "@/app/lib/data/dhEnvironments/createDhEnvironmentFeature";
import createDhSubclassFeature from "@/app/lib/data/dhSubclasses/createDhSubclassFeature";
import nextPosition from "./nextPosition";

const words = { name: "New row", text: "<p>Words.</p>" };

const creates = {
  scene: {
    where: { adventureId: 5 },
    run: () =>
      createScene({
        adventureId: 5,
        kind: SceneKind.Fight,
        title: "Ford",
        description: null,
        xpAward: null,
        grantsHeroPoint: false,
        zoneId: null,
      } as Scene),
  },
  "scene creature": {
    where: { sceneId: 5 },
    run: () =>
      createSceneCreature({
        sceneId: 5,
        name: "Bandit",
        level: null,
        xpEach: 50,
        quantity: 1,
        note: null,
        npcId: null,
      } as SceneCreature),
  },
  loot: {
    where: { sceneId: 5 },
    run: () =>
      createLoot({
        sceneId: 5,
        description: "Pendant",
        quantity: 1,
        value: null,
        magicItemId: null,
        treasureId: null,
      } as Loot),
  },
  "adversary experience": {
    where: { adversaryId: 5 },
    run: () =>
      createDhAdversaryExperience({
        adversaryId: 5,
        name: "Old haunts",
        bonus: 2,
      }),
  },
  "adversary feature": {
    where: { adversaryId: 5 },
    run: () =>
      createDhAdversaryFeature({
        adversaryId: 5,
        kind: "action",
        fear: false,
        ...words,
      }),
  },
  "class feature": {
    where: { classId: 5 },
    run: () => createDhClassFeature({ classId: 5, ...words }),
  },
  "environment feature": {
    where: { environmentId: 5 },
    run: () =>
      createDhEnvironmentFeature({
        environmentId: 5,
        kind: "action",
        questions: null,
        ...words,
      }),
  },
  "subclass feature": {
    where: { subclassId: 5, tier: "mastery" },
    run: () =>
      createDhSubclassFeature({
        subclassId: 5,
        tier: DhSubclassFeatureTier.Mastery,
        ...words,
      }),
  },
};

describe("a new inline row's position (TD-180)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
    create.mockResolvedValue({});
    aggregate.mockResolvedValue({ _max: { position: 3 } });
  });

  it.each(Object.entries(creates))(
    "puts a new %s after the last one of its parent",
    async (_name, { where, run }) => {
      expect(await run()).toEqual({ ok: true });

      expect(aggregate).toHaveBeenCalledWith({
        where,
        _max: { position: true },
      });
      expect(create.mock.calls[0]?.[0].data.position).toBe(4);
    }
  );

  it("starts an empty collection at 1", () => {
    expect(nextPosition({ _max: { position: null } })).toBe(1);
  });
});
