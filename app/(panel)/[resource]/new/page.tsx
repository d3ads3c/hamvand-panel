import { notFound, redirect } from "next/navigation";
import DataRecordForm from "@/components/data-record-form";
import PageTemplate from "@/components/pageTemplate";
import { MANAGED_TABLE_BY_ROUTE } from "@/lib/data-management";
import { getManagedRelationOptions } from "@/lib/managed-records";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";

export default async function NewManagedRecordPage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  const { resource } = await params;
  const table = MANAGED_TABLE_BY_ROUTE.get(resource);
  if (!table || !hasPanelPermission(user, table.permission)) notFound();

  const relationOptions = await getManagedRelationOptions(table);
  return (
    <PageTemplate title={`افزودن ${table.label}`} desc={table.description}>
      <DataRecordForm table={table} relationOptions={relationOptions} />
    </PageTemplate>
  );
}
