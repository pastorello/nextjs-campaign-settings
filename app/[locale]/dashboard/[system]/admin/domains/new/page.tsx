import { NewRecordPage } from "@/app/features/records/NewRecordPage";
import DhDomainForm from "@/app/features/daggerheart/domains/DhDomainForm";

export default function Page() {
  return (
    <NewRecordPage listPath="/admin/domains">
      <DhDomainForm />
    </NewRecordPage>
  );
}
