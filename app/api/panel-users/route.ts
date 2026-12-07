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

type PanelUserListRow = {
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

function publicUser(row: PanelUserListRow) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    permissions: row.permissions,
    isActive: row.is_active,
    isSuperAdmin: row.is_super_admin,
    createdAt: row.created_at,
  };
}

export async function GET() {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!user.isSuperAdmin) {
    return NextResponse.json({ error: "دسترسی مدیریت کاربران را ندارید." }, { status: 403 });
  }

  try {
    const result = await pool.query<PanelUserListRow>(
      `SELECT id, email, full_name, permissions, is_active, is_super_admin, created_at
       FROM panel_users
       ORDER BY created_at DESC`,
    );
    return NextResponse.json({ users: result.rows.map(publicUser) });
  } catch (error) {
    console.error("[List panel users]:", error);
    return NextResponse.json(
      { error: "دریافت کاربران انجام نشد." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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
  const password = typeof body.password === "string" ? body.password : "";
  const permissions = parsePermissions(body.permissions);
  if (fullName.length < 2 || fullName.length > 120 || !isValidEmail(email)) {
    return NextResponse.json({ error: "نام یا ایمیل معتبر نیست." }, { status: 400 });
  }
  if (!isValidPassword(password)) {
    return NextResponse.json(
      { error: "گذرواژه باید بین ۱۲ تا ۲۵۶ نویسه باشد." },
      { status: 400 },
    );
  }
  if (!permissions) {
    return NextResponse.json(
      { error: "حداقل یک دسترسی معتبر انتخاب کنید." },
      { status: 400 },
    );
  }

  try {
    const result = await pool.query<PanelUserListRow>(
      `INSERT INTO panel_users (email, full_name, password_hash, permissions)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, full_name, permissions, is_active, is_super_admin, created_at`,
      [email, fullName, await hashPassword(password), permissions],
    );
    return NextResponse.json({ user: publicUser(result.rows[0]) }, { status: 201 });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json({ error: "این ایمیل قبلاً ثبت شده است." }, { status: 409 });
    }
    console.error("[Create panel user]:", error);
    return NextResponse.json({ error: "ساخت کاربر انجام نشد." }, { status: 500 });
  }
}
