import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhLootForm from "@/app/ui/dhLoot/DhLootForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/loot">
      <DhLootForm />
    </NewRecordPage>
  );
}
