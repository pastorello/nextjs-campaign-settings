import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhWeaponForm from "@/app/features/daggerheart/weapons/DhWeaponForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/weapons">
      <DhWeaponForm />
    </NewRecordPage>
  );
}
