import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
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
