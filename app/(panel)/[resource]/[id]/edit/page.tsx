import { notFound, redirect } from "next/navigation";
import DataRecordForm from "@/components/data-record-form";
import PageTemplate from "@/components/pageTemplate";
import { MANAGED_TABLE_BY_ROUTE } from "@/lib/data-management";
import {
  getManagedRelationOptions,
  parseManagedRecordId,
} from "@/lib/managed-records";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import pool from "@/lib/db";

export default async function EditManagedRecordPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  const { resource, id } = await params;
  const table = MANAGED_TABLE_BY_ROUTE.get(resource);
  if (!table || !hasPanelPermission(user, table.permission)) notFound();
  const recordId = parseManagedRecordId(table, id);
  if (recordId === null) notFound();

  let row: Record<string, unknown> | undefined;
  let relationOptions;
  try {
    const [result, options] = await Promise.all([
      pool.query(
        `SELECT * FROM "${table.name}" WHERE "${table.fields[0].name}" = $1`,
        [recordId],
      ),
      getManagedRelationOptions(table),
    ]);
    row = result.rows[0];
    relationOptions = options;
  } catch (error) {
    console.error("[Load managed record for edit]:", error);
    throw new Error("دریافت رکورد برای ویرایش انجام نشد.");
  }
  if (!row) notFound();

  return (
    <PageTemplate title={`ویرایش ${table.label}`} desc={table.description}>
      <DataRecordForm
        table={table}
        row={row}
        relationOptions={relationOptions}
      />
    </PageTemplate>
  );
}
