"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { ManagedField, ManagedTable } from "@/lib/data-management";
import { Icon } from "@/components/icon";

type DataRow = Record<string, unknown>;

function initialValues(table: ManagedTable, row?: DataRow): Record<string, unknown> {
  return Object.fromEntries(
    table.fields
      .filter((field) => !field.readOnly && field.name !== "id")
      .map((field) => {
        const value = row?.[field.name];
        if (value === undefined || value === null) {
          if (field.type === "boolean") return [field.name, field.name === "is_active"];
          if (field.type === "json") return [field.name, field.name === "options_schema" ? "{}" : "[]"];
          return [field.name, ""];
        }
        if (field.type === "json") return [field.name, JSON.stringify(value, null, 2)];
        if (field.type === "datetime") {
          const date = new Date(String(value));
          return [field.name, Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)];
        }
        return [field.name, value];
      }),
  );
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

async function responseError(response: Response): Promise<string> {
  try {
    const result: unknown = await response.json();
    if (typeof result === "object" && result !== null && "error" in result && typeof result.error === "string") {
      return result.error;
    }
  } catch {
    return "پاسخ سرور قابل خواندن نیست.";
  }
  return "درخواست انجام نشد.";
}

function FieldInput({
  field,
  value,
  onChange,
  inputId,
}: {
  field: ManagedField;
  value: unknown;
  onChange: (value: unknown) => void;
  inputId: string;
}) {
  const controlClass = "min-h-10 w-full rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]";
  if (field.type === "boolean") {
    return (
      <label className="flex items-center gap-2 text-[11px] font-medium text-[#526158]">
        <input
          checked={Boolean(value)}
          className="h-4 w-4 accent-[#317253]"
          id={inputId}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
        {field.label}
      </label>
    );
  }
  if (field.type === "json" || (field.type === "text" && ["desc", "description", "body", "details", "summary", "excerpt", "features", "options_schema", "source_note"].includes(field.name))) {
    return (
      <textarea
        className={`${controlClass} min-h-24 resize-y py-2`}
        dir={field.type === "json" ? "ltr" : undefined}
        id={inputId}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        value={String(value ?? "")}
      />
    );
  }
  return (
    <input
      className={controlClass}
      dir={field.name.includes("slug") || field.name.includes("url") || field.name === "email" ? "ltr" : undefined}
      id={inputId}
      maxLength={field.type === "text" ? 5000 : undefined}
      onChange={(event) => onChange(field.type === "number" ? event.target.value : event.target.value)}
      required={field.required}
      step={field.type === "number" ? "any" : undefined}
      type={field.type === "number" ? "number" : field.type === "datetime" ? "datetime-local" : "text"}
      value={String(value ?? "")}
    />
  );
}

export default function DataTableManager({ table }: { table: ManagedTable }) {
  const router = useRouter();
  const [rows, setRows] = useState<DataRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DataRow | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<unknown>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const pageSize = 25;

  useEffect(() => {
    const controller = new AbortController();
    async function loadRows() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (search.trim()) params.set("q", search.trim());
        const response = await fetch(`/api/data/${table.name}?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          setError(await responseError(response));
          return;
        }
        const result: { rows: DataRow[]; total: number } = await response.json();
        setRows(result.rows);
        setTotal(result.total);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError("دریافت اطلاعات از پایگاه‌داده انجام نشد.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    const timer = window.setTimeout(() => void loadRows(), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, refreshKey, search, table.name]);

  const visibleFields = useMemo(
    () => table.fields.filter((field) => field.name === "id" || !field.readOnly).slice(0, 6),
    [table.fields],
  );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  function openCreate() {
    setEditing(null);
    setValues(initialValues(table));
    setError("");
    setFormOpen(true);
  }

  function openEdit(row: DataRow) {
    setEditing(row);
    setValues(initialValues(table, row));
    setError("");
    setFormOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const body = Object.fromEntries(
      Object.entries(values).map(([key, value]) => {
        const field = table.fields.find((item) => item.name === key);
        if (field?.type === "number" && value !== "") return [key, Number(value)];
        if (field?.type === "datetime" && value) return [key, new Date(String(value)).toISOString()];
        return [key, value];
      }),
    );
    try {
      const response = await fetch(
        editing ? `/api/data/${table.name}/${editing.id}` : `/api/data/${table.name}`,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        setError(await responseError(response));
        return;
      }
      setFormOpen(false);
      setEditing(null);
      setRefreshKey((key) => key + 1);
      router.refresh();
    } catch {
      setError("ذخیره اطلاعات انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row: DataRow) {
    const id = row.id;
    if (id === undefined || !window.confirm(`رکورد «${displayValue(row[table.searchFields[0]])}» حذف شود؟`)) return;
    setDeletingId(id);
    setError("");
    try {
      const response = await fetch(`/api/data/${table.name}/${id}`, { method: "DELETE" });
      if (!response.ok) {
        setError(await responseError(response));
        return;
      }
      setRefreshKey((key) => key + 1);
    } catch {
      setError("حذف رکورد انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setDeletingId(null);
    }
  }

  function exportCsv() {
    const fields = table.fields;
    const escape = (value: unknown) => `"${displayValue(value).replaceAll('"', '""')}"`;
    const lines = [
      fields.map((field) => escape(field.label)).join(","),
      ...rows.map((row) => fields.map((field) => escape(row[field.name])).join(",")),
    ];
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${table.name}-page-${page}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section className="mt-6 overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
        <div className="flex flex-col gap-3 border-b border-[#edf0ec] p-[14px] sm:flex-row sm:items-center sm:justify-between">
          <label className="flex h-[42px] w-full items-center gap-2 rounded-[9px] border border-[#edf0ec] bg-[#fafbfa] px-3 text-[#97a29c] sm:w-[340px]">
            <Icon name="search" size={18} />
            <input
              aria-label={`جست‌وجو در ${table.label}`}
              className="w-full border-0 bg-transparent text-xs text-[#35463d] outline-0 placeholder:text-[#a2aaa5]"
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder={`جست‌وجو در ${table.label}...`}
              value={search}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="h-[42px] rounded-[9px] border border-[#e5ebe6] bg-white px-3 text-[11px] font-semibold text-[#657269] disabled:opacity-50"
              disabled={rows.length === 0}
              onClick={exportCsv}
              type="button"
            >
              خروجی CSV (این صفحه)
            </button>
            <button
              className="flex h-[42px] items-center gap-2 rounded-[9px] bg-[#317253] px-4 text-xs font-bold text-white"
              onClick={openCreate}
              type="button"
            >
              <span className="text-lg leading-none">+</span>
              افزودن رکورد
            </button>
          </div>
        </div>

        {error && !formOpen && (
          <p className="m-0 border-b border-[#edf0ec] bg-[#fff4f1] px-4 py-3 text-xs text-[#b34e42]" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid min-h-44 place-items-center text-xs text-[#98a39d]">در حال دریافت اطلاعات...</div>
        ) : rows.length === 0 ? (
          <div className="grid min-h-44 place-items-center text-xs text-[#98a39d]">
            {search ? "رکوردی مطابق جست‌وجو پیدا نشد." : "هنوز رکوردی ثبت نشده است."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-right text-[11px] text-[#78857e]">
              <thead>
                <tr>
                  {visibleFields.map((field) => (
                    <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]" key={field.name}>
                      {field.label}
                    </th>
                  ))}
                  <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className="border-b border-[#f0f2ef] last:border-b-0 hover:bg-[#fbfcfb]" key={String(row.id)}>
                    {visibleFields.map((field) => (
                      <td className="max-w-[280px] px-4 py-4" key={field.name}>
                        <span className="block truncate" title={displayValue(row[field.name])}>
                          {displayValue(row[field.name])}
                        </span>
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          className="rounded-[7px] border border-[#e8ede8] bg-white px-2.5 py-2 text-[10px] font-semibold text-[#5b7064] hover:bg-[#f6f8f5]"
                          onClick={() => openEdit(row)}
                          type="button"
                        >
                          ویرایش
                        </button>
                        <button
                          className="rounded-[7px] border border-[#f1e2df] bg-white px-2.5 py-2 text-[10px] font-semibold text-[#b34e42] hover:bg-[#fff7f5] disabled:opacity-50"
                          disabled={deletingId === row.id}
                          onClick={() => void deleteRow(row)}
                          type="button"
                        >
                          {deletingId === row.id ? "در حال حذف..." : "حذف"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-[#edf0ec] px-4 py-2.5">
          <p className="m-0 text-[10px] text-[#9aa49e]">
            {total.toLocaleString("fa-IR")} رکورد
            {total > 0 && ` · نمایش ${((page - 1) * pageSize + 1).toLocaleString("fa-IR")} تا ${Math.min(page * pageSize, total).toLocaleString("fa-IR")}`}
          </p>
          <div className="flex items-center gap-2 text-[10px] text-[#718077]">
            <button
              aria-label="صفحه بعد"
              className="rounded-[7px] border border-[#edf0ec] px-2.5 py-1.5 disabled:opacity-40"
              disabled={page >= pageCount || loading}
              onClick={() => setPage((value) => value + 1)}
              type="button"
            >
              بعدی
            </button>
            <span>{page.toLocaleString("fa-IR")} از {pageCount.toLocaleString("fa-IR")}</span>
            <button
              aria-label="صفحه قبل"
              className="rounded-[7px] border border-[#edf0ec] px-2.5 py-1.5 disabled:opacity-40"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => value - 1)}
              type="button"
            >
              قبلی
            </button>
          </div>
        </footer>
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-[#15251d]/40 p-3 sm:p-6">
          <section
            aria-labelledby="data-form-title"
            aria-modal="true"
            className="my-auto w-full max-w-[760px] rounded-[14px] border border-[#e8ede8] bg-white shadow-[0_20px_60px_rgba(18,37,27,.2)]"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-[#edf0ec] px-5 py-4">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#34443b]" id="data-form-title">
                  {editing ? `ویرایش ${table.label}` : `افزودن به ${table.label}`}
                </h2>
                <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">فیلدهای الزامی را تکمیل کنید.</p>
              </div>
              <button
                aria-label="بستن فرم"
                className="grid h-8 w-8 place-items-center rounded-[7px] text-lg text-[#87938c] hover:bg-[#f3f6f3]"
                onClick={() => setFormOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <form className="grid max-h-[75vh] gap-4 overflow-y-auto p-5" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-2">
                {table.fields
                  .filter((field) => !field.readOnly && field.name !== "id")
                  .map((field) => (
                    <div className={`grid gap-2 text-[11px] font-bold text-[#657269] ${field.type === "json" || ["desc", "description", "body", "details", "summary", "excerpt"].includes(field.name) ? "sm:col-span-2" : ""}`} key={field.name}>
                      {field.type !== "boolean" && (
                        <label htmlFor={`data-input-${field.name}`}>
                          {field.label}{field.required ? " *" : ""}
                        </label>
                      )}
                      <div id={`data-${field.name}`}>
                        <FieldInput
                          field={field}
                          inputId={`data-input-${field.name}`}
                          onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
                          value={values[field.name]}
                        />
                      </div>
                    </div>
                  ))}
              </div>
              {error && (
                <p className="m-0 rounded-[8px] bg-[#fff1ef] px-3 py-2.5 text-xs leading-5 text-[#b34e42]" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
                <button
                  className="h-10 rounded-[8px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#748078]"
                  onClick={() => setFormOpen(false)}
                  type="button"
                >
                  انصراف
                </button>
                <button
                  className="h-10 rounded-[8px] bg-[#317253] px-5 text-xs font-bold text-white disabled:opacity-60"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "در حال ذخیره..." : "ذخیره"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
