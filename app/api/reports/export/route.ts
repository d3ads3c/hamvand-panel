import { NextResponse } from "next/server";
import { MANAGED_TABLES } from "@/lib/data-management";
import { getPanelUser } from "@/lib/panel-auth";
import pool from "@/lib/db";

export async function GET() {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!user.isSuperAdmin) {
    return NextResponse.json({ error: "دسترسی دریافت گزارش کامل را ندارید." }, { status: 403 });
  }

  try {
    const tables = await Promise.all(
      MANAGED_TABLES.map(async (table) => {
        const result = await pool.query(`SELECT * FROM "${table.name}"`);
        return { name: table.name, label: table.label, rows: result.rows };
      }),
    );
    const users = await pool.query(
      `SELECT id, email, full_name, permissions, is_active, is_super_admin, created_at, updated_at
       FROM panel_users`,
    );
    tables.push({
      name: "panel_users",
      label: "کاربران پنل",
      rows: users.rows,
    });
    return new Response(
      JSON.stringify({ generatedAt: new Date().toISOString(), tables }),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="hamvand-full-report.json"',
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (error) {
    console.error("[Export full report]:", error);
    return NextResponse.json({ error: "ساخت خروجی گزارش انجام نشد." }, { status: 500 });
  }
}
