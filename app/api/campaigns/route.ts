import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import { isSameOriginRequest } from "@/lib/request-origin";

export async function GET() {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!hasPanelPermission(user, "campaigns")) {
    return NextResponse.json({ success: false, message: "دسترسی ندارید." }, { status: 403 });
  }

  try {
    const result = await pool.query("SELECT * FROM campaigns");

    return Response.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Database error:", error);

    return NextResponse.json(
      { success: false, message: "Database connection failed" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!hasPanelPermission(user, "campaigns")) {
    return NextResponse.json({ success: false, message: "دسترسی ندارید." }, { status: 403 });
  }
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ success: false, message: "درخواست نامعتبر است." }, { status: 403 });
  }

  try {
    const data = await request.json();
    console.log(data);
    return NextResponse.json(
      {
        success: true,
        message: "Campaign created",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[Submit Campaign]:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create campaign" },
      { status: 500 },
    );
  }
}
