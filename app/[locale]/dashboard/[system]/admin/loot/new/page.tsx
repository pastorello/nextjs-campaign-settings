import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhLootForm from "@/app/features/daggerheart/loot/DhLootForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/loot">
      <DhLootForm />
    </NewRecordPage>
  );
}
