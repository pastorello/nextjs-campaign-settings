import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhArmorForm from "@/app/features/daggerheart/armor/DhArmorForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/armor">
      <DhArmorForm />
    </NewRecordPage>
  );
}
