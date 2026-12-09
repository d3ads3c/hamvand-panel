import { NextRequest, NextResponse } from "next/server";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import pool from "@/lib/db";
import {
  buildTransactionWhere,
  parseTransactionFilters,
  transactionStatusLabel,
} from "@/lib/transaction-reporting";
import { formatJalaliDate } from "@/lib/formatters";

type ExportRow = {
  id: string;
  amount: string;
  donor_name: string | null;
  donor_phone: string | null;
  payment_method: string | null;
  tracking_code: string | null;
  status: string;
  created_at: Date;
  paid_at: Date | null;
  campaign_name: string | null;
  poyesh_title: string | null;
};

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!hasPanelPermission(user, "payments")) {
    return NextResponse.json({ error: "دسترسی دریافت گزارش پرداخت‌ها را ندارید." }, { status: 403 });
  }

  const parsed = parseTransactionFilters(request.nextUrl.searchParams);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { clause, values } = buildTransactionWhere(parsed.filters);
  try {
    const result = await pool.query<ExportRow>(
      `SELECT t.id, t.amount::text, t.donor_name, t.donor_phone, t.payment_method,
              t.tracking_code, t.status, t.created_at, t.paid_at,
              c.name AS campaign_name, p.title AS poyesh_title
       FROM transactions t
       LEFT JOIN campaigns c ON c.id = t.campaign_id
       LEFT JOIN poyesh p ON p.id = t.poyesh_id
       ${clause}
       ORDER BY t.created_at DESC`,
      values,
    );
    const headers = [
      "شناسه",
      "مبلغ",
      "پرداخت‌کننده",
      "شماره تماس",
      "کمپین",
      "پویش",
      "روش پرداخت",
      "کد پیگیری",
      "وضعیت",
      "تاریخ ثبت",
      "تاریخ پرداخت",
    ];
    const rows = result.rows.map((row) =>
      [
        row.id,
        row.amount,
        row.donor_name,
        row.donor_phone,
        row.campaign_name,
        row.poyesh_title,
        row.payment_method,
        row.tracking_code,
        transactionStatusLabel(row.status),
        formatJalaliDate(row.created_at),
        formatJalaliDate(row.paid_at),
      ]
        .map(csvCell)
        .join(","),
    );
    return new Response(`\uFEFF${[headers.map(csvCell).join(","), ...rows].join("\r\n")}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hamvand-transactions.csv"',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[Export transaction report]:", error);
    return NextResponse.json({ error: "خروجی گزارش تراکنش‌ها ساخته نشد." }, { status: 500 });
  }
}
