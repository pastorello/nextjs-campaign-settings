import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import NpcForm from "@/app/features/npc/NpcForm";

// Server component so the faction select is populated on first paint
// (SPEC-006 §7, decision 10) — this route has no other server ancestor to
// resolve the bundle from, unlike the admin list's edit modal.
export default async function Page() {
  const [faction, campaign] = await Promise.all([
    fetchFieldOptions("faction"),
    // SPEC-022 T6: the campaigns a new NPC can be revealed to.
    fetchFieldOptions("campaign"),
  ]);
  const optionBundle = { faction, campaign };

  return (
    <NewRecordPage listPath="/admin/npc">
      <NpcForm optionBundle={optionBundle} />
    </NewRecordPage>
  );
}
