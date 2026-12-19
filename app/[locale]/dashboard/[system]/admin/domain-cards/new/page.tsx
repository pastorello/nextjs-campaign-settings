import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhDomainCardForm from "@/app/features/daggerheart/domain-cards/DhDomainCardForm";

// Server component so the domain select is populated on first paint, as the
// new-NPC page does for factions (SPEC-006 §7, decision 10).
export default async function Page() {
  const optionBundle = { dhDomain: await fetchFieldOptions("dhDomain") };

  return (
    <NewRecordPage listPath="/admin/domain-cards">
      <DhDomainCardForm optionBundle={optionBundle} />
    </NewRecordPage>
  );
}
