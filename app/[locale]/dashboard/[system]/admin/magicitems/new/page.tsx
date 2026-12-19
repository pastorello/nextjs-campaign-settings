import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import MagicItemForm from "@/app/features/magic-items/MagicItemForm";

// A server component so the campaigns a new record can be revealed to
// (SPEC-022 T6) are in the select on first paint, as the NPC page does for
// factions.
export default async function Page() {
  const optionBundle = {
    dnd5eCampaign: await fetchFieldOptions("dnd5eCampaign"),
  };

  return (
    <NewRecordPage listPath="/admin/magicitems">
      <MagicItemForm optionBundle={optionBundle} />
    </NewRecordPage>
  );
}
