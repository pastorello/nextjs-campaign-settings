import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhAdversaryForm from "@/app/ui/dhAdversaries/DhAdversaryForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/adversaries">
      <DhAdversaryForm />
    </NewRecordPage>
  );
}
