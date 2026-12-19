import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Metadata } from "next";

import fetchAdventureWithScenes from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import getBudgetTotals from "@/app/lib/data/campaigns/getBudgetTotals";
import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import tierOfLevel from "@/app/lib/utils/daggerheart/tierOfLevel";
import AdventureHeader from "@/app/features/campaigns/AdventureHeader";
import BudgetPanel from "@/app/features/campaigns/BudgetPanel";
import SceneList from "@/app/features/campaigns/SceneList";
import EncounterAdjustmentsProvider from "@/app/features/campaigns/EncounterAdjustmentsProvider";
import PartySizeControl from "@/app/features/campaigns/PartySizeControl";
import { dashboardPath } from "@/i18n/dashboardPath";
import { redirect } from "@/i18n/navigation";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("adventure.page");
  return { title: t("title") };
}

/**
 * The adventure page (SPEC-013 §5.3/§5.4, T8): the adventure's own
 * information plus its scenes, each with its own creatures and loot, all
 * in position order. Outside the metadata layer (ADR-0011) — bespoke
 * components under `app/features/campaigns/`, same shape as the campaign page
 * (T7). The budget panel (`BudgetPanel`, T9) reads `getBudgetTotals` fresh
 * on every render — `CheckOffControl`'s `router.refresh()` re-runs this
 * server component, which is what makes the panel update without a full
 * page reload.
 *
 * An adventure of a campaign opens under that campaign's system (SPEC-018
 * T3): under any other system's URL it redirects to its own, keeping the
 * locale. A standalone adventure has no system and opens under any.
 */
export default async function AdventurePage({
  params,
}: PageProps<"/[locale]/dashboard/[system]/adventure/[adventureId]">) {
  const { adventureId, system, locale } = await params;
  const id = Number(adventureId);

  if (!Number.isInteger(id) || id <= 0) notFound();

  const adventure = await fetchAdventureWithScenes(id);
  if (!adventure) notFound();

  const { campaignSystem } = adventure;
  if (campaignSystem !== null && campaignSystem !== system) {
    redirect({
      href: dashboardPath(campaignSystem, `/adventure/${id}`),
      locale,
    });
  }

  const isDaggerheart = adventure.rulesSystem === "daggerheart";
  const [
    zoneOptions,
    npcOptions,
    magicItemOptions,
    treasureOptions,
    adversaryOptions,
    weaponOptions,
    armorOptions,
    lootOptions,
    totals,
  ] = await Promise.all([
    fetchFieldOptions("zone"),
    fetchFieldOptions("npc"),
    fetchFieldOptions("magicitems"),
    fetchFieldOptions("treasure"),
    // SPEC-030 T3: a 5e adventure has no adversaries to pick.
    isDaggerheart ? fetchFieldOptions("dhAdversary") : Promise.resolve([]),
    // SPEC-030 T4: nor equipment for its loot.
    isDaggerheart ? fetchFieldOptions("dhWeapon") : Promise.resolve([]),
    isDaggerheart ? fetchFieldOptions("dhArmor") : Promise.resolve([]),
    isDaggerheart ? fetchFieldOptions("dhLoot") : Promise.resolve([]),
    getBudgetTotals(id),
  ]);

  const currencyUnit = (adventure.currencyUnit ?? "silver") as CurrencyUnit;

  return (
    <ResolvedRecordLinks
      values={[
        adventure.synopsis,
        ...adventure.scenes.map(({ description }) => description),
      ]}
      system={system}
    >
      <div>
        <AdventureHeader
          adventure={adventure}
          rulesSystem={adventure.rulesSystem}
        />
        <BudgetPanel
          rulesSystem={adventure.rulesSystem}
          totals={totals}
          currencyUnit={currencyUnit}
          xpTarget={adventure.xpTarget}
          currencyTarget={adventure.currencyTarget}
          permanentItemTarget={adventure.permanentItemTarget}
          consumableTarget={adventure.consumableTarget}
          goldTarget={adventure.goldTarget ?? null}
        />
        {/* SPEC-031 §5.C: the party size and counts every fight on the page
            is priced with, kept in this browser only. */}
        <EncounterAdjustmentsProvider
          adventureId={adventure.id}
          defaultPartySize={adventure.partySize}
          creatureIds={adventure.scenes.flatMap((scene) =>
            scene.creatures.map((creature) => creature.id)
          )}
        >
          <PartySizeControl />
          <SceneList
            rulesSystem={adventure.rulesSystem}
            adventureId={adventure.id}
            scenes={adventure.scenes}
            currencyUnit={currencyUnit}
            zoneOptions={zoneOptions}
            npcOptions={npcOptions}
            magicItemOptions={magicItemOptions}
            treasureOptions={treasureOptions}
            adversaryOptions={adversaryOptions}
            equipmentOptions={{
              weapons: weaponOptions,
              armor: armorOptions,
              loot: lootOptions,
            }}
            partySize={adventure.partySize}
            adventureTier={tierOfLevel(adventure.targetLevel)}
            targetLevel={adventure.targetLevel}
          />
        </EncounterAdjustmentsProvider>
      </div>
    </ResolvedRecordLinks>
  );
}
