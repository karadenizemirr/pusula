import { PageHeader } from "@/components/ui";
import { NewMemberForm } from "./form";

export default function YeniUye() {
  return (
    <>
      <PageHeader title="Yeni üye" sub="Üyeler › Yeni üye" />
      <NewMemberForm />
    </>
  );
}
