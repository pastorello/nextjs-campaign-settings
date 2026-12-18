import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import SpellForm from "@/app/ui/spells/SpellForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/spells">
      <SpellForm />
    </NewRecordPage>
  );
}
