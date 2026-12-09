import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getPanelUser, hasPanelPermission, isRecord } from "@/lib/panel-auth";
import {
  getManagedField,
  MANAGED_TABLE_BY_NAME,
  type ManagedField,
  type ManagedTable,
} from "@/lib/data-management";

type RouteContext = { params: Promise<{ table: string }> };

function getTable(name: string): ManagedTable | null {
  return MANAGED_TABLE_BY_NAME.get(name) ?? null;
}

function parseValue(field: ManagedField, value: unknown): { value: unknown } | { error: string } {
  if (value === null || value === "") {
    if (field.nullable) return { value: null };
    if (!field.required) return { value: null };
    return { error: `مقدار «${field.label}» الزامی است.` };
  }

  switch (field.type) {
    case "text": {
      if (typeof value !== "string") return { error: `مقدار «${field.label}» باید متن باشد.` };
      const trimmed = value.trim();
      if (field.choices && !field.choices.some((choice) => choice.value === trimmed)) {
        return { error: `مقدار «${field.label}» معتبر نیست.` };
      }
      return field.required && !trimmed
        ? { error: `مقدار «${field.label}» الزامی است.` }
        : { value: trimmed };
    }
    case "number": {
      const parsed = typeof value === "number" ? value : Number(value);
      return Number.isFinite(parsed)
        ? { value: parsed }
        : { error: `مقدار «${field.label}» باید عدد معتبر باشد.` };
    }
    case "boolean":
      return typeof value === "boolean"
        ? { value }
        : { error: `مقدار «${field.label}» معتبر نیست.` };
    case "datetime": {
      if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
        return { error: `تاریخ «${field.label}» معتبر نیست.` };
      }
      return { value: new Date(value).toISOString() };
    }
    case "json":
      if (typeof value !== "string" && typeof value !== "object") {
        return { error: `مقدار «${field.label}» باید JSON معتبر باشد.` };
      }
      try {
        return {
          value: typeof value === "string" ? JSON.parse(value) : value,
        };
      } catch {
        return { error: `مقدار «${field.label}» باید JSON معتبر باشد.` };
      }
  }
}

function parseRecord(
  table: ManagedTable,
  body: Record<string, unknown>,
  partial: boolean,
): { values: Record<string, unknown> } | { error: string } {
  const values: Record<string, unknown> = {};
  const editableFields = table.fields.filter(
    (field) => !field.readOnly && field.name !== "id",
  );

  for (const key of Object.keys(body)) {
    if (!getManagedField(table, key) || !editableFields.some((field) => field.name === key)) {
      return { error: "یکی از فیلدهای ارسالی قابل ویرایش نیست." };
    }
  }

  for (const field of editableFields) {
    if (!(field.name in body)) {
      if (partial) continue;
      if (field.required) return { error: `مقدار «${field.label}» الزامی است.` };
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
  return { values };
}

function isSameOrigin(request: NextRequest): boolean {
  return request.headers.get("origin") === request.nextUrl.origin;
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

export async function GET(request: NextRequest, { params }: RouteContext) {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }

  const { table: name } = await params;
  const table = getTable(name);
  if (!table) return NextResponse.json({ error: "بخش پیدا نشد." }, { status: 404 });
  if (!hasPanelPermission(user, table.permission)) {
    return NextResponse.json({ error: "دسترسی به این بخش را ندارید." }, { status: 403 });
  }

  const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200) ?? "";
  const page = Math.min(1_000_000, Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("page") ?? "1", 10) || 1));
  const limit = 25;
  const offset = (page - 1) * limit;
  const searchValues = search ? table.searchFields.map(() => `%${search}%`) : [];
  const predicate = search
    ? `WHERE ${table.searchFields
        .map((field, index) => `CAST("${field}" AS text) ILIKE $${index + 1}`)
        .join(" OR ")}`
    : "";

  try {
    const [rows, count] = await Promise.all([
      pool.query(
        `SELECT * FROM "${table.name}" ${predicate}
         ORDER BY "${table.fields[0].name}" DESC
         LIMIT $${searchValues.length + 1} OFFSET $${searchValues.length + 2}`,
        [...searchValues, limit, offset],
      ),
      pool.query<{ count: string }>(
        `SELECT count(*)::text AS count FROM "${table.name}" ${predicate}`,
        searchValues,
      ),
    ]);
    return NextResponse.json({
      rows: rows.rows,
      total: Number(count.rows[0]?.count ?? 0),
      page,
      pageSize: limit,
    });
  } catch (error) {
    return databaseError(error, "List");
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const user = await getPanelUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });

  const { table: name } = await params;
  const table = getTable(name);
  if (!table) return NextResponse.json({ error: "بخش پیدا نشد." }, { status: 404 });
  if (!hasPanelPermission(user, table.permission)) {
    return NextResponse.json({ error: "دسترسی به این بخش را ندارید." }, { status: 403 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });

  const parsed = parseRecord(table, body, false);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const entries = Object.entries(parsed.values);
  const columns = entries.map(([column]) => `"${column}"`).join(", ");
  const placeholders = entries.map((_, index) => `$${index + 1}`).join(", ");
  try {
    const result = await pool.query(
      `INSERT INTO "${table.name}" (${columns}) VALUES (${placeholders}) RETURNING *`,
      entries.map(([, value]) => value),
    );
    return NextResponse.json({ row: result.rows[0] }, { status: 201 });
  } catch (error) {
    return databaseError(error, "Create");
  }
}
