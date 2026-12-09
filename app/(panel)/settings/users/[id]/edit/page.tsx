import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import PanelUserForm from "@/components/panel-user-form";
import { getPanelUser } from "@/lib/panel-auth";
import { isPanelPermission, type PanelPermission } from "@/lib/panel-permissions";
import pool from "@/lib/db";

export default async function EditPanelUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getPanelUser();
  if (!actor) redirect("/login");
  if (!actor.isSuperAdmin) notFound();

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  let user:
    | { id: string; email: string; fullName: string; permissions: PanelPermission[]; isActive: boolean; isSuperAdmin: boolean }
    | undefined;
  try {
    const result = await pool.query<{
      id: string;
      email: string;
      full_name: string;
      permissions: string[];
      is_active: boolean;
      is_super_admin: boolean;
    }>(
      `SELECT id, email, full_name, permissions, is_active, is_super_admin
       FROM panel_users WHERE id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (row) {
      user = {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        permissions: row.permissions.filter(isPanelPermission),
        isActive: row.is_active,
        isSuperAdmin: row.is_super_admin,
      };
    }
  } catch (error) {
    console.error("[Load panel user for edit]:", error);
    throw new Error("دریافت کاربر برای ویرایش انجام نشد.");
  }
  if (!user || (user.isSuperAdmin && user.id !== actor.id)) notFound();

  return (
    <PageTemplate title="ویرایش کاربر" desc={`مدیریت دسترسی‌های ${user.fullName}`}>
      <PanelUserForm
        currentUserId={actor.id}
        user={{
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          permissions: user.permissions,
          isActive: user.isActive,
        }}
      />
    </PageTemplate>
  );
}
