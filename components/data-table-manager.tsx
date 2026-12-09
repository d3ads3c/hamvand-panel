"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ManagedField, ManagedTable } from "@/lib/data-management";
import { Icon } from "@/components/icon";

type DataRow = Record<string, unknown>;

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function fieldValue(field: ManagedField, value: unknown): string {
  const formatted = displayValue(value);
  if (field.type !== "datetime" || formatted === "—") return formatted;
  const date = new Date(formatted);
  return Number.isNaN(date.getTime())
    ? formatted
    : new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(date);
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

export default function DataTableManager({ table }: { table: ManagedTable }) {
  const router = useRouter();
  const [rows, setRows] = useState<DataRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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

  const cardFields = useMemo(() => {
    const primary = table.searchFields[0];
    return table.fields
      .filter((field) => field.name !== "id" && field.name !== primary)
      .filter((field) => !["json"].includes(field.type))
      .filter((field) => !["body", "details", "description", "desc"].includes(field.name))
      .slice(0, 3);
  }, [table.fields, table.searchFields]);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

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
      router.refresh();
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
          <Link
            className="flex h-[42px] items-center gap-2 rounded-[9px] bg-[#317253] px-4 text-xs font-bold text-white no-underline"
            href={`/${table.route}/new`}
          >
            <span className="text-lg leading-none">+</span>
            افزودن {table.label}
          </Link>
        </div>
      </div>

      {error && (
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
        <div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const primary = table.fields.find((field) => field.name === table.searchFields[0]);
            const status = table.fields.find((field) => field.name === "status");
            return (
              <article
                className="flex min-w-0 flex-col rounded-[11px] border border-[#edf0ec] bg-[#fcfdfc] p-4 transition hover:border-[#c8d9ce]"
                key={String(row.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="m-0 truncate text-sm font-bold text-[#34443b]" title={displayValue(row[table.searchFields[0]])}>
                      {displayValue(row[table.searchFields[0]])}
                    </h2>
                    <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">
                      {primary?.label ?? "شناسه"} · {displayValue(row.id)}
                    </p>
                  </div>
                  {status && (
                    <span className="shrink-0 rounded-full bg-[#edf4ef] px-2.5 py-1 text-[9px] font-semibold text-[#4f8066]">
                      {fieldValue(status, row.status)}
                    </span>
                  )}
                </div>
                <dl className="mt-4 grid gap-2 border-t border-[#edf0ec] pt-3">
                  {cardFields.map((field) => (
                    <div className="flex items-start justify-between gap-3" key={field.name}>
                      <dt className="shrink-0 text-[10px] text-[#9aa49e]">{field.label}</dt>
                      <dd className="m-0 max-w-[68%] truncate text-left text-[10px] text-[#526158]" title={displayValue(row[field.name])}>
                        {fieldValue(field, row[field.name])}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex justify-end gap-2 pt-4">
                  {["campaigns", "poyesh"].includes(table.route) && (
                    <Link
                      className="rounded-[7px] border border-[#e8ede8] bg-white px-3 py-2 text-[10px] font-semibold text-[#5b7064] no-underline hover:bg-[#f6f8f5]"
                      href={`/${table.route}/${row.id}`}
                    >
                      جزئیات
                    </Link>
                  )}
                  <Link
                    className="rounded-[7px] border border-[#e8ede8] bg-white px-3 py-2 text-[10px] font-semibold text-[#5b7064] no-underline hover:bg-[#f6f8f5]"
                    href={`/${table.route}/${row.id}/edit`}
                  >
                    ویرایش
                  </Link>
                  <button
                    className="rounded-[7px] border border-[#f1e2df] bg-white px-3 py-2 text-[10px] font-semibold text-[#b34e42] hover:bg-[#fff7f5] disabled:opacity-50"
                    disabled={deletingId === row.id}
                    onClick={() => void deleteRow(row)}
                    type="button"
                  >
                    {deletingId === row.id ? "در حال حذف..." : "حذف"}
                  </button>
                </div>
              </article>
            );
          })}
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
  );
}
