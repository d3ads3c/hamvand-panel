import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import {
  getPanelUser,
  hashPassword,
  isRecord,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "@/lib/panel-auth";
import { isPanelPermission, type PanelPermission } from "@/lib/panel-permissions";

type RouteContext = { params: Promise<{ id: string }> };
type PanelUserRow = {
  id: string;
  email: string;
  full_name: string;
  permissions: string[];
  is_active: boolean;
  is_super_admin: boolean;
  created_at: Date;
};

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}

function parsePermissions(value: unknown): PanelPermission[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every((permission) => typeof permission === "string" && isPanelPermission(permission))
  ) {
    return null;
  }
  return [...new Set(value)] as PanelPermission[];
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const actor = await getPanelUser();
  if (!actor) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!actor.isSuperAdmin) {
    return NextResponse.json({ error: "دسترسی مدیریت کاربران را ندارید." }, { status: 403 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "کاربر پیدا نشد." }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "اطلاعات کاربر نامعتبر است." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: "اطلاعات کاربر نامعتبر است." }, { status: 400 });
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const permissions = parsePermissions(body.permissions);
  if (fullName.length < 2 || fullName.length > 120 || !isValidEmail(email)) {
    return NextResponse.json({ error: "نام یا ایمیل معتبر نیست." }, { status: 400 });
  }
  if (!permissions) {
    return NextResponse.json(
      { error: "حداقل یک دسترسی معتبر انتخاب کنید." },
      { status: 400 },
    );
  }
  if (typeof body.isActive !== "boolean") {
    return NextResponse.json({ error: "وضعیت کاربر معتبر نیست." }, { status: 400 });
  }
  if (id === actor.id && !body.isActive) {
    return NextResponse.json(
      { error: "امکان غیرفعال‌کردن حساب خودتان وجود ندارد." },
      { status: 400 },
    );
  }

  const password =
    typeof body.password === "string" && body.password.length > 0
      ? body.password
      : null;
  if (password && !isValidPassword(password)) {
    return NextResponse.json(
      { error: "گذرواژه باید بین ۱۲ تا ۲۵۶ نویسه باشد." },
      { status: 400 },
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<PanelUserRow>(
      `UPDATE panel_users
       SET email = $2,
           full_name = $3,
           permissions = $4,
           is_active = $5,
           password_hash = COALESCE($6, password_hash),
           updated_at = now()
       WHERE id = $1
         AND (is_super_admin = false OR id = $7)
       RETURNING id, email, full_name, permissions, is_active, is_super_admin, created_at`,
      [
        id,
        email,
        fullName,
        permissions,
        body.isActive,
        password ? await hashPassword(password) : null,
        actor.id,
      ],
    );
    if (!result.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "کاربر پیدا نشد." }, { status: 404 });
    }
    if (password || !body.isActive) {
      await client.query(
        "UPDATE panel_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
        [id],
      );
    }
    await client.query("COMMIT");
    const row = result.rows[0];
    return NextResponse.json({
      user: {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        permissions: row.permissions,
        isActive: row.is_active,
        isSuperAdmin: row.is_super_admin,
        createdAt: row.created_at,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json({ error: "این ایمیل قبلاً ثبت شده است." }, { status: 409 });
    }
    console.error("[Update panel user]:", error);
    return NextResponse.json({ error: "به‌روزرسانی کاربر انجام نشد." }, { status: 500 });
  } finally {
    client.release();
  }
}
