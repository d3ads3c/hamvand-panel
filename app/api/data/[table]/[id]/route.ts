import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getPanelUser, hasPanelPermission, isRecord } from "@/lib/panel-auth";
import {
  MANAGED_TABLE_BY_NAME,
  type ManagedField,
  type ManagedTable,
} from "@/lib/data-management";
import { isSameOriginRequest } from "@/lib/request-origin";

type RouteContext = { params: Promise<{ table: string; id: string }> };

function getRecordId(table: ManagedTable, id: string): number | string | null {
  if (table.idType === "integer") {
    if (!/^\d+$/.test(id)) return null;
    const value = Number(id);
    return Number.isSafeInteger(value) ? value : null;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

function parseValue(field: ManagedField, value: unknown): { value: unknown } | { error: string } {
  if (value === null || value === "") {
    if (field.nullable) return { value: null };
    if (!field.required) return { value: null };
    return { error: `مقدار «${field.label}» الزامی است.` };
  }
  switch (field.type) {
    case "text":
      if (typeof value !== "string") return { error: `مقدار «${field.label}» باید متن باشد.` };
      if (
        field.choices &&
        !field.choices.some((choice) => choice.value === value.trim())
      ) {
        return { error: `مقدار «${field.label}» معتبر نیست.` };
      }
      return field.required && !value.trim()
        ? { error: `مقدار «${field.label}» الزامی است.` }
        : { value: value.trim() };
    case "number": {
      const parsed = typeof value === "number" ? value : Number(value);
      return Number.isFinite(parsed) ? { value: parsed } : { error: `مقدار «${field.label}» باید عدد معتبر باشد.` };
    }
    case "boolean":
      return typeof value === "boolean" ? { value } : { error: `مقدار «${field.label}» معتبر نیست.` };
    case "datetime":
      return typeof value === "string" && Number.isFinite(Date.parse(value))
        ? { value: new Date(value).toISOString() }
        : { error: `تاریخ «${field.label}» معتبر نیست.` };
    case "json":
      if (typeof value !== "string" && typeof value !== "object") {
        return { error: `مقدار «${field.label}» باید JSON معتبر باشد.` };
      }
      try {
        return { value: typeof value === "string" ? JSON.parse(value) : value };
      } catch {
        return { error: `مقدار «${field.label}» باید JSON معتبر باشد.` };
      }
  }
}

function parseRecord(table: ManagedTable, body: Record<string, unknown>) {
  const editableFields = table.fields.filter((field) => !field.readOnly && field.name !== "id");
  const values: Record<string, unknown> = {};
  for (const key of Object.keys(body)) {
    if (!editableFields.some((field) => field.name === key)) {
      return { error: "یکی از فیلدهای ارسالی قابل ویرایش نیست." } as const;
    }
  }
  for (const field of editableFields) {
    if (!(field.name in body)) {
      if (field.required) return { error: `مقدار «${field.label}» الزامی است.` } as const;
      continue;
    }
    if (
      (body[field.name] === null || body[field.name] === "") &&
      !field.required &&
      !field.nullable
    ) {
      continue;
    }
    const parsed = parseValue(field, body[field.name]);
    if ("error" in parsed) return parsed;
    values[field.name] = parsed.value;
  }
  if (
    (table.name === "transactions" || table.name === "reviews") &&
    "campaign_id" in body &&
    "poyesh_id" in body &&
    Boolean(values.campaign_id) === Boolean(values.poyesh_id)
  ) {
    return { error: "یک کمپین یا یک پویش را انتخاب کنید." };
  }
  return { values } as const;
}

function databaseError(error: unknown, action: string) {
  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "این مقدار با یک رکورد دیگر تکراری است." }, { status: 409 });
    }
    if (["23502", "23503", "23514", "22P02", "22001", "22003", "22007"].includes(String(error.code))) {
      return NextResponse.json({ error: "مقادیر با محدودیت‌های پایگاه‌داده سازگار نیستند." }, { status: 400 });
    }
  }
  console.error(`[${action} managed data]:`, error);
  return NextResponse.json({ error: "عملیات پایگاه‌داده انجام نشد." }, { status: 500 });
}

async function getAuthorizedTable(params: RouteContext) {
  const user = await getPanelUser();
  if (!user) return { error: NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 }) };
  const { table: name, id } = await params.params;
  const table = MANAGED_TABLE_BY_NAME.get(name);
  if (!table) return { error: NextResponse.json({ error: "بخش پیدا نشد." }, { status: 404 }) };
  if (!hasPanelPermission(user, table.permission)) {
    return { error: NextResponse.json({ error: "دسترسی به این بخش را ندارید." }, { status: 403 }) };
  }
  const recordId = getRecordId(table, id);
  if (recordId === null) return { error: NextResponse.json({ error: "رکورد پیدا نشد." }, { status: 404 }) };
  return { table, recordId };
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const authorized = await getAuthorizedTable(context);
  if ("error" in authorized) return authorized.error;
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });

  const { table, recordId } = authorized;
  const parsed = parseRecord(table, body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const entries = Object.entries(parsed.values);
  if (entries.length === 0) return NextResponse.json({ error: "تغییری برای ذخیره وجود ندارد." }, { status: 400 });

  const assignments = entries.map(([column], index) => `"${column}" = $${index + 1}`).join(", ");
  try {
    const result = await pool.query(
      `UPDATE "${table.name}" SET ${assignments}
       WHERE "${table.fields[0].name}" = $${entries.length + 1} RETURNING *`,
      [...entries.map(([, value]) => value), recordId],
    );
    if (!result.rows[0]) return NextResponse.json({ error: "رکورد پیدا نشد." }, { status: 404 });
    return NextResponse.json({ row: result.rows[0] });
  } catch (error) {
    return databaseError(error, "Update");
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const authorized = await getAuthorizedTable(context);
  if ("error" in authorized) return authorized.error;
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { table, recordId } = authorized;
  try {
    const result = await pool.query(
      `DELETE FROM "${table.name}" WHERE "${table.fields[0].name}" = $1 RETURNING "${table.fields[0].name}"`,
      [recordId],
    );
    if (!result.rows[0]) return NextResponse.json({ error: "رکورد پیدا نشد." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return databaseError(error, "Delete");
  }
}
