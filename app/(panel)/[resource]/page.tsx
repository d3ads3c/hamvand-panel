import { notFound, redirect } from "next/navigation";
import DataTableManager from "@/components/data-table-manager";
import PageTemplate from "@/components/pageTemplate";
import { MANAGED_TABLE_BY_ROUTE } from "@/lib/data-management";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";

export default async function ManagedResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");

  const { resource } = await params;
  const table = MANAGED_TABLE_BY_ROUTE.get(resource);
  if (!table || !hasPanelPermission(user, table.permission)) notFound();

  return (
    <PageTemplate title={table.label} desc={table.description}>
      <DataTableManager table={table} />
    </PageTemplate>
  );
}
