import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhEnvironmentForm from "@/app/features/daggerheart/environments/DhEnvironmentForm";

// Server component so the adversary and place selects are populated on
// first paint, as the new-community page does (SPEC-006 §7, decision 10).
export default async function Page() {
  const [dhAdversary, zone] = await Promise.all([
    fetchFieldOptions("dhAdversary"),
    fetchFieldOptions("zone"),
  ]);

  return (
    <NewRecordPage listPath="/admin/environments">
      <DhEnvironmentForm optionBundle={{ dhAdversary, zone }} />
    </NewRecordPage>
  );
}
