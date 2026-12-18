import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhArmorForm from "@/app/ui/dhArmor/DhArmorForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/armor">
      <DhArmorForm />
    </NewRecordPage>
  );
}
