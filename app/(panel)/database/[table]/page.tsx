import { notFound, redirect } from "next/navigation";
import DataTableManager from "@/components/data-table-manager";
import PageTemplate from "@/components/pageTemplate";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import { MANAGED_TABLE_BY_NAME } from "@/lib/data-management";

export default async function ManagedDataPage({
  params,
}: {
  params: Promise<{ table: string }>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");

  const { table: name } = await params;
  const table = MANAGED_TABLE_BY_NAME.get(name);
  if (!table || !hasPanelPermission(user, table.permission)) notFound();

  return (
    <PageTemplate title={table.label} desc={table.description}>
      <DataTableManager table={table} />
    </PageTemplate>
  );
}
