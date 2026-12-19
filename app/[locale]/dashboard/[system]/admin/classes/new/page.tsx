import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhClassForm from "@/app/features/daggerheart/classes/DhClassForm";

// Server component so the domain selects are populated on first paint, as
// the new-NPC page does for its faction (SPEC-006 §7, decision 10).
export default async function Page() {
  const optionBundle = { dhDomain: await fetchFieldOptions("dhDomain") };

  return (
    <NewRecordPage listPath="/admin/classes">
      <DhClassForm optionBundle={optionBundle} />
    </NewRecordPage>
  );
}
