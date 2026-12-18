import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const refresh = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

const createLoot = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/campaigns/createLoot", () => ({
  default: (...args: unknown[]) => createLoot(...args),
}));

const updateLoot = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/campaigns/updateLoot", () => ({
  default: (...args: unknown[]) => updateLoot(...args),
}));

import LootForm from "./LootForm";
import chooseOption from "@/app/lib/test/chooseOption";

const magicItemOptions = [{ value: 21, label: "Cloak of Elvenkind" }];
const treasureOptions = [{ value: 42, label: "Silver Tharun" }];

// Headless UI's Listbox measures itself with ResizeObserver on selection,
// which jsdom does not implement — same gap and same fix as
// `SortableHeader.test.tsx`. This suite actually chooses an option.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe("LootForm (SPEC-013 T8)", () => {
  const onCancel = vi.fn();
  const onSaved = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("converts a value entered in gold to stored silver", async () => {
    createLoot.mockResolvedValue({ ok: true });
    render(
      <LootForm
        sceneId={9}
        nextPosition={1}
        currencyUnit="gold"
        magicItemOptions={[]}
        treasureOptions={[]}
        onCancel={onCancel}
        onSaved={onSaved}
      />
    );

    fireEvent.change(screen.getByLabelText("loot.fields.description.label"), {
      target: { value: "A silver coin" },
    });
    fireEvent.change(screen.getByLabelText(/loot.fields.value.label/), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByText("loot.form.createButton"));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(createLoot).toHaveBeenCalledWith(
      expect.objectContaining({
        sceneId: 9,
        description: "A silver coin",
        value: 30,
        magicItemId: null,
        treasureId: null,
      })
    );
  });

  it("clears the treasure link when a magic item is picked, client-side", () => {
    render(
      <LootForm
        sceneId={9}
        nextPosition={1}
        currencyUnit="silver"
        magicItemOptions={magicItemOptions}
        treasureOptions={treasureOptions}
        onCancel={onCancel}
        onSaved={onSaved}
      />
    );

    const selects = screen.getAllByRole("combobox");
    // Field order: magicItemId, then treasureId.
    chooseOption(selects[1]!, "Silver Tharun");
    chooseOption(selects[0]!, "Cloak of Elvenkind");

    // The treasure select now shows its "not linked" option.
    expect(selects[1]).toHaveDisplayValue("loot.fields.treasureId.noneOption");
  });

  it("surfaces the server's mutual-exclusion rejection", async () => {
    createLoot.mockResolvedValue({
      ok: false,
      errors: {
        treasureId: [{ key: "lootLinksBoth" }],
      },
    });
    render(
      <LootForm
        sceneId={9}
        nextPosition={1}
        currencyUnit="silver"
        magicItemOptions={[]}
        treasureOptions={[]}
        onCancel={onCancel}
        onSaved={onSaved}
      />
    );

    fireEvent.click(screen.getByText("loot.form.createButton"));

    await vi.waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "common.fieldErrors.lootLinksBoth"
      )
    );
    expect(onSaved).not.toHaveBeenCalled();
  });

  // SPEC-030 T4: a Daggerheart row holds gold and one piece of equipment.
  it("saves a Daggerheart row's gold and its one equipment link", async () => {
    createLoot.mockResolvedValue({ ok: true });
    render(
      <LootForm
        rulesSystem="daggerheart"
        equipmentOptions={{
          weapons: [{ value: 3, label: "Hooked Spear" }],
          armor: [{ value: 4, label: "Reed Mail" }],
          loot: [],
        }}
        sceneId={9}
        nextPosition={1}
        currencyUnit="silver"
        magicItemOptions={magicItemOptions}
        treasureOptions={treasureOptions}
        onCancel={onCancel}
        onSaved={onSaved}
      />
    );

    expect(screen.queryByLabelText(/loot.fields.value.label/)).toBeNull();
    fireEvent.change(screen.getByLabelText("loot.fields.description.label"), {
      target: { value: "The ferryman's chest" },
    });
    fireEvent.change(screen.getByLabelText("loot.fields.gold.label"), {
      target: { value: "12" },
    });
    const selects = screen.getAllByRole("combobox");
    // Field order: weapon, armor, loot. Picking the armor clears the weapon.
    chooseOption(selects[0]!, "Hooked Spear");
    chooseOption(selects[1]!, "Reed Mail");
    expect(selects[0]).toHaveDisplayValue("loot.fields.dhWeaponId.noneOption");

    fireEvent.click(screen.getByText("loot.form.createButton"));

    await vi.waitFor(() => expect(createLoot).toHaveBeenCalled());
    const [payload] = createLoot.mock.lastCall as [Record<string, unknown>];
    expect(payload).toMatchObject({
      gold: 12,
      dhWeaponId: null,
      dhArmorId: 4,
      dhLootId: null,
    });
    expect(payload).not.toHaveProperty("value");
    expect(payload).not.toHaveProperty("magicItemId");
    expect(payload).not.toHaveProperty("treasureId");
  });
});
