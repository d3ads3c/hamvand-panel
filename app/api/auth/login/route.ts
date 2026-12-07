import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import {
  hashPassword,
  hashSessionToken,
  isRecord,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  PANEL_SESSION_COOKIE,
  PANEL_SESSION_DURATION_SECONDS,
  verifyPassword,
} from "@/lib/panel-auth";
import { PANEL_PERMISSION_KEYS } from "@/lib/panel-permissions";

type LoginRow = {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  is_active: boolean;
  is_super_admin: boolean;
  permissions: string[];
};

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}

async function ensureInitialAdministrator(): Promise<void> {
  const email = process.env.PANEL_ADMIN_EMAIL
    ? normalizeEmail(process.env.PANEL_ADMIN_EMAIL)
    : "";
  const password = process.env.PANEL_ADMIN_PASSWORD;
  const fullName = process.env.PANEL_ADMIN_NAME?.trim() || "مدیر پنل";

  if (
    !isValidEmail(email) ||
    !password ||
    !isValidPassword(password)
  ) {
    throw new Error(
      "Set PANEL_ADMIN_EMAIL and a PANEL_ADMIN_PASSWORD of at least 12 characters to initialize the panel administrator.",
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(74555201::bigint)");
    const countResult = await client.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM panel_users",
    );

    if (countResult.rows[0]?.count === "0") {
      await client.query(
        `INSERT INTO panel_users
          (email, full_name, password_hash, permissions, is_super_admin)
         VALUES ($1, $2, $3, $4, true)`,
        [
          email,
          fullName,
          await hashPassword(password),
          [...PANEL_PERMISSION_KEYS],
        ],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "اطلاعات ورود نامعتبر است." }, { status: 400 });
  }

  if (
    !isRecord(body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return NextResponse.json({ error: "ایمیل و گذرواژه را وارد کنید." }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  if (!isValidEmail(email) || body.password.length > 256) {
    return NextResponse.json({ error: "ایمیل یا گذرواژه نادرست است." }, { status: 401 });
  }

  try {
    let result = await pool.query<LoginRow>(
      `SELECT id, email, full_name, password_hash, is_active, is_super_admin, permissions
       FROM panel_users
       WHERE lower(email) = $1`,
      [email],
    );

    if (result.rowCount === 0) {
      const count = await pool.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM panel_users",
      );
      if (count.rows[0]?.count === "0") {
        await ensureInitialAdministrator();
        result = await pool.query<LoginRow>(
          `SELECT id, email, full_name, password_hash, is_active, is_super_admin, permissions
           FROM panel_users
           WHERE lower(email) = $1`,
          [email],
        );
      }
    }

    const user = result.rows[0];
    if (
      !user ||
      !user.is_active ||
      !(await verifyPassword(body.password, user.password_hash))
    ) {
      return NextResponse.json({ error: "ایمیل یا گذرواژه نادرست است." }, { status: 401 });
    }

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(
      Date.now() + PANEL_SESSION_DURATION_SECONDS * 1000,
    );
    await pool.query(
      `INSERT INTO panel_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, hashSessionToken(token), expiresAt],
    );

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        permissions: user.is_super_admin
          ? PANEL_PERMISSION_KEYS
          : user.permissions,
        isSuperAdmin: user.is_super_admin,
      },
    });
    response.cookies.set(PANEL_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
    return response;
  } catch (error) {
    console.error("[Panel login]:", error);
    return NextResponse.json(
      { error: "ورود انجام نشد. اتصال پایگاه‌داده و تنظیمات مدیر را بررسی کنید." },
      { status: 500 },
    );
  }
}
