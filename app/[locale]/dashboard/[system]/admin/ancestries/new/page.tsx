import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhAncestryForm from "@/app/ui/dhAncestries/DhAncestryForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/ancestries">
      <DhAncestryForm />
    </NewRecordPage>
  );
}
