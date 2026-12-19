"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createLoot from "@/app/lib/data/campaigns/createLoot";
import updateLoot from "@/app/lib/data/campaigns/updateLoot";
import lootMeta from "@/app/lib/config/campaigns/lootMeta";
import LootMetaField from "@/app/lib/definitions/enums/campaign/LootMetaField";
import Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { FormActions } from "@/app/components/forms/FormActions";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

import { lootFields, toLootDraft } from "./lootDraft";
import LootSystemFields, { type DhEquipmentOptions } from "./LootSystemFields";

export type { DhEquipmentOptions };

const NO_EQUIPMENT: DhEquipmentOptions = { weapons: [], armor: [], loot: [] };

interface LootFormProps {
  /** SPEC-030 T4: Daggerheart trades silver and 5e's links for gold and gear. */
  rulesSystem?: GameSystem;
  equipmentOptions?: DhEquipmentOptions;
  sceneId: number;
  nextPosition: number;
  currencyUnit: CurrencyUnit;
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  loot?: Loot | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Adds or edits a loot row on a scene (SPEC-013 §5/§6, T8). `value` is
 * entered and displayed in the adventure's `currencyUnit` and converted to
 * stored silver at the submit boundary, same as `AdventureInfoForm`'s
 * `currencyTarget`. `magicItemId`/`treasureId` are mutually exclusive
 * (§5's edge case) — picking one clears the other client-side, and
 * `createLoot`/`updateLoot` re-enforce it server-side regardless.
 *
 * Under Daggerheart the row holds gold, a whole number of handfuls, and at
 * most one of a weapon, an armor or a piece of loot — the same one-link
 * rule, across three selects.
 */
export default function LootForm({
  rulesSystem = "dnd5e",
  equipmentOptions = NO_EQUIPMENT,
  sceneId,
  nextPosition,
  currencyUnit,
  magicItemOptions,
  treasureOptions,
  loot,
  onCancel,
  onSaved,
}: LootFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const [draft, setDraft] = useState(() => toLootDraft(loot, currencyUnit));
  const isDaggerheart = rulesSystem === "daggerheart";
  const { errors, isSaving, submit } = useMutationSubmit();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      ...(loot ? { id: loot.id } : { sceneId }),
      position: loot?.position ?? nextPosition,
      ...lootFields(draft, isDaggerheart, currencyUnit),
    } as Loot;

    const saved = await submit(() =>
      loot ? updateLoot(payload) : createLoot(payload)
    );
    if (!saved) return;
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <FormErrorSummary errors={errors} meta={lootMeta} />
      <TextInput
        label={t(lootMeta[LootMetaField.description].labelKey)}
        value={draft.description}
        onChange={(value) => setDraft({ ...draft, description: String(value) })}
      />
      <TextInput
        label={t(lootMeta[LootMetaField.quantity].labelKey)}
        value={draft.quantity}
        onChange={(value) => setDraft({ ...draft, quantity: String(value) })}
      />
      <LootSystemFields
        draft={draft}
        onChange={setDraft}
        isDaggerheart={isDaggerheart}
        currencyUnit={currencyUnit}
        magicItemOptions={magicItemOptions}
        treasureOptions={treasureOptions}
        equipmentOptions={equipmentOptions}
      />
      <FormActions
        submitLabel={t(
          loot ? "loot.form.editButton" : "loot.form.createButton"
        )}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
