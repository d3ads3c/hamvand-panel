import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import pool from "@/lib/db";
import {
  hashSessionToken,
  PANEL_SESSION_COOKIE,
} from "@/lib/panel-auth";
import { isSameOriginRequest } from "@/lib/request-origin";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const token = (await cookies()).get(PANEL_SESSION_COOKIE)?.value;
  try {
    if (token) {
      await pool.query(
        "UPDATE panel_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL",
        [hashSessionToken(token)],
      );
    }
  } catch (error) {
    console.error("[Panel logout]:", error);
    return NextResponse.json(
      { error: "خروج انجام نشد. دوباره تلاش کنید." },
      { status: 500 },
    );
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(PANEL_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
