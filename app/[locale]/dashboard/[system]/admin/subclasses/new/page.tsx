import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhSubclassForm from "@/app/features/daggerheart/subclasses/DhSubclassForm";

// Server component so the class select is populated on first paint, as the
// new-NPC page does for its faction (SPEC-006 §7, decision 10).
export default async function Page() {
  const optionBundle = { dhClass: await fetchFieldOptions("dhClass") };

  return (
    <NewRecordPage listPath="/admin/subclasses">
      <DhSubclassForm optionBundle={optionBundle} />
    </NewRecordPage>
  );
}
