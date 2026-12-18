import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhWeaponForm from "@/app/ui/dhWeapons/DhWeaponForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/weapons">
      <DhWeaponForm />
    </NewRecordPage>
  );
}
