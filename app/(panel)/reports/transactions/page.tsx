import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import pool from "@/lib/db";
import { formatJalaliDate, formatToman } from "@/lib/formatters";
import {
  buildTransactionWhere,
  parseTransactionFilters,
  transactionStatusLabel,
} from "@/lib/transaction-reporting";

type Summary = {
  total: string;
  paid_count: string;
  paid_amount: string;
  pending_count: string;
  failed_count: string;
  refunded_count: string;
};

type ReportTransaction = {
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

export default async function TransactionReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  if (!hasPanelPermission(user, "payments")) notFound();

  const query = await searchParams;
  const params = new URLSearchParams();
  for (const key of ["campaign_id", "poyesh_id", "query", "status"]) {
    const value = query[key];
    if (typeof value === "string") params.set(key, value);
  }
  const parsed = parseTransactionFilters(params);
  if ("error" in parsed) notFound();
  const filters = parsed.filters;
  const { clause, values } = buildTransactionWhere(filters);

  let summary: Summary;
  let transactions: ReportTransaction[];
  let monthly: { month: string; amount: string }[];
  try {
    const [summaryResult, transactionsResult, monthlyResult] = await Promise.all([
      pool.query<Summary>(
        `SELECT count(*)::text AS total,
                count(*) FILTER (WHERE t.status = 'paid')::text AS paid_count,
                coalesce(sum(t.amount) FILTER (WHERE t.status = 'paid'), 0)::text AS paid_amount,
                count(*) FILTER (WHERE t.status = 'pending')::text AS pending_count,
                count(*) FILTER (WHERE t.status = 'failed')::text AS failed_count,
                count(*) FILTER (WHERE t.status = 'refunded')::text AS refunded_count
         FROM transactions t
         LEFT JOIN campaigns c ON c.id = t.campaign_id
         LEFT JOIN poyesh p ON p.id = t.poyesh_id
         ${clause}`,
        values,
      ),
      pool.query<ReportTransaction>(
        `SELECT t.id, t.amount::text, t.donor_name, t.donor_phone, t.payment_method,
                t.tracking_code, t.status, t.created_at, t.paid_at,
                c.name AS campaign_name, p.title AS poyesh_title
         FROM transactions t
         LEFT JOIN campaigns c ON c.id = t.campaign_id
         LEFT JOIN poyesh p ON p.id = t.poyesh_id
         ${clause}
         ORDER BY t.created_at DESC
         LIMIT 50`,
        values,
      ),
      pool.query<{ month: string; amount: string }>(
        `SELECT to_char(date_trunc('month', t.created_at AT TIME ZONE 'Asia/Tehran'), 'YYYY-MM') AS month,
                coalesce(sum(t.amount) FILTER (WHERE t.status = 'paid'), 0)::text AS amount
         FROM transactions t
         LEFT JOIN campaigns c ON c.id = t.campaign_id
         LEFT JOIN poyesh p ON p.id = t.poyesh_id
         ${clause}${clause ? " AND" : " WHERE"} t.created_at >= date_trunc('month', now()) - interval '5 months'
         GROUP BY 1 ORDER BY 1`,
        values,
      ),
    ]);
    summary = summaryResult.rows[0];
    transactions = transactionsResult.rows;
    monthly = monthlyResult.rows;
  } catch (error) {
    console.error("[Load transaction report]:", error);
    throw new Error("گزارش تراکنش‌ها بارگذاری نشد.");
  }

  const monthMap = new Map(monthly.map((item) => [item.month, Number(item.amount)]));
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        month: "short",
        timeZone: "Asia/Tehran",
      }).format(date),
      amount: monthMap.get(key) ?? 0,
    };
  });
  const maxAmount = Math.max(1, ...months.map((month) => month.amount));
  const exportParams = new URLSearchParams(params);
  const exportHref = `/api/reports/transactions/export${exportParams.size ? `?${exportParams}` : ""}`;

  return (
    <PageTemplate title="گزارش تراکنش‌ها" desc="وضعیت پرداخت‌ها، مبالغ موفق و جزئیات هر تراکنش">
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-2" method="get">
          {filters.campaignId !== undefined && <input name="campaign_id" type="hidden" value={filters.campaignId} />}
          {filters.poyeshId !== undefined && <input name="poyesh_id" type="hidden" value={filters.poyeshId} />}
          <label className="grid gap-1 text-[10px] font-semibold text-[#718077]">
            جست‌وجو
            <input className="h-10 min-w-48 rounded-[8px] border border-[#e5ebe6] bg-white px-3 text-xs outline-none" defaultValue={filters.query ?? ""} name="query" placeholder="نام، شناسه یا کد پیگیری" />
          </label>
          <label className="grid gap-1 text-[10px] font-semibold text-[#718077]">
            وضعیت
            <select className="h-10 rounded-[8px] border border-[#e5ebe6] bg-white px-3 text-xs outline-none" defaultValue={filters.status ?? ""} name="status">
              <option value="">همه وضعیت‌ها</option>
              <option value="paid">پرداخت‌شده</option>
              <option value="pending">در انتظار</option>
              <option value="failed">ناموفق</option>
              <option value="refunded">بازپرداخت‌شده</option>
            </select>
          </label>
          <button className="h-10 rounded-[8px] bg-[#317253] px-4 text-xs font-bold text-white" type="submit">اعمال فیلتر</button>
          {(filters.campaignId !== undefined || filters.poyeshId !== undefined || filters.query || filters.status) && (
            <Link className="flex h-10 items-center text-xs text-[#718077] no-underline" href="/reports/transactions">پاک‌کردن فیلتر</Link>
          )}
        </form>
        <Link className="flex h-10 items-center rounded-[8px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#526158] no-underline" download href={exportHref} prefetch={false}>خروجی CSV</Link>
      </div>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["همه تراکنش‌ها", summary.total],
          ["پرداخت موفق", summary.paid_count],
          ["مبلغ پرداخت موفق", `${formatToman(summary.paid_amount)} تومان`],
          ["در انتظار", summary.pending_count],
        ].map(([label, value]) => (
          <article className="rounded-[12px] border border-[#e8ede8] bg-white p-4" key={label}>
            <p className="m-0 text-[10px] text-[#98a39d]">{label}</p>
            <strong className="mt-2 block text-lg text-[#34443b]">{typeof value === "string" && value.includes("تومان") ? value : Number(value).toLocaleString("fa-IR")}</strong>
          </article>
        ))}
      </section>

      <section className="mt-4 rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
        <div className="mb-4">
          <h2 className="m-0 text-sm font-bold text-[#34443b]">روند مبلغ پرداخت‌های موفق</h2>
          <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">شش ماه اخیر · بر اساس تاریخ ثبت پرداخت</p>
        </div>
        <div className="grid grid-cols-6 items-end gap-2 border-b border-[#edf0ec] pb-3">
          {months.map((month) => (
            <div className="grid justify-items-center gap-2" key={month.key}>
              <span className="text-center text-[9px] text-[#98a39d]">{formatToman(month.amount)}</span>
              <div className="flex h-28 w-full items-end rounded-t-md bg-[#f3f6f3]">
                <div className="w-full rounded-t-md bg-[#68a781]" style={{ height: `${Math.max(4, (month.amount / maxAmount) * 100)}%` }} />
              </div>
              <span className="text-[9px] text-[#87928b]">{month.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-[#98a39d]">
          <span>ناموفق: {Number(summary.failed_count).toLocaleString("fa-IR")}</span>
          <span>بازپرداخت‌شده: {Number(summary.refunded_count).toLocaleString("fa-IR")}</span>
        </div>
      </section>

      <section className="mt-4 rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-sm font-bold text-[#34443b]">تراکنش‌ها</h2>
            <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">تا ۵۰ مورد تازه‌تر نمایش داده می‌شود.</p>
          </div>
          <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/transactions/new">ثبت تراکنش</Link>
        </div>
        {transactions.length === 0 ? (
          <p className="rounded-[8px] bg-[#f7f9f7] p-4 text-xs text-[#87928b]">تراکنشی مطابق این فیلترها پیدا نشد.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {transactions.map((transaction) => (
              <article className="rounded-[9px] border border-[#edf0ec] p-3" key={transaction.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <strong className="block truncate text-xs text-[#34443b]">{transaction.donor_name || "پرداخت‌کننده ناشناس"}</strong>
                    <p className="mb-0 mt-1 truncate text-[10px] text-[#87928b]">{transaction.campaign_name || transaction.poyesh_title || "—"}</p>
                  </div>
                  <strong className="shrink-0 text-xs text-[#34443b]">{formatToman(transaction.amount)} تومان</strong>
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[#edf0ec] pt-2 text-[9px] text-[#98a39d]">
                  <span>{transactionStatusLabel(transaction.status)}</span>
                  <span>{formatJalaliDate(transaction.created_at)}</span>
                  <span>{transaction.payment_method || "روش نامشخص"}</span>
                  {transaction.tracking_code && <span dir="ltr">کد {transaction.tracking_code}</span>}
                </div>
                {transaction.donor_phone && <p className="mb-0 mt-2 text-left text-[10px] text-[#87928b]" dir="ltr">{transaction.donor_phone}</p>}
                {transaction.paid_at && <p className="mb-0 mt-1 text-[9px] text-[#98a39d]">پرداخت: {formatJalaliDate(transaction.paid_at)}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </PageTemplate>
  );
}
