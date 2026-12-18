import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import TreasureForm from "@/app/ui/treasures/TreasureForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/treasures">
      <TreasureForm />
    </NewRecordPage>
  );
}
