import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import SpellForm from "@/app/features/spells/SpellForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/spells">
      <SpellForm />
    </NewRecordPage>
  );
}
