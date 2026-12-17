import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import { Icon } from "@/components/icon";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import pool from "@/lib/db";
import { formatJalaliDate, formatToman } from "@/lib/formatters";
import { MANAGED_TABLE_BY_ROUTE } from "@/lib/data-management";

type PaymentRow = {
  id: string;
  amount: string;
  donor_name: string | null;
  donor_phone: string | null;
  payment_method: string | null;
  tracking_code: string | null;
  status: string;
  created_at: Date;
  paid_at: Date | null;
};

type ReviewRow = {
  id: string;
  reviewer_name: string;
  rating: number;
  body: string;
  status: string;
  created_at: Date;
};

function paymentStatus(status: string) {
  const labels: Record<string, string> = {
    pending: "در انتظار",
    paid: "پرداخت‌شده",
    failed: "ناموفق",
    refunded: "بازپرداخت‌شده",
  };
  return labels[status] ?? status;
}

function reviewStatus(status: string) {
  const labels: Record<string, string> = {
    pending: "در انتظار بررسی",
    approved: "تأییدشده",
    rejected: "ردشده",
  };
  return labels[status] ?? status;
}

function activityStatus(status: string) {
  const labels: Record<string, string> = {
    draft: "پیش‌نویس",
    scheduled: "زمان‌بندی‌شده",
    active: "فعال",
    paused: "متوقف‌شده",
    completed: "تکمیل‌شده",
    archived: "بایگانی‌شده",
    فعال: "فعال",
  };
  return labels[status] ?? status;
}

export default async function CampaignOrPoyeshDetailPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const user = await getPanelUser();
  if (!user) redirect("/login");
  const { resource, id: rawId } = await params;
  if (resource !== "campaigns" && resource !== "poyesh") notFound();
  const table = MANAGED_TABLE_BY_ROUTE.get(resource);
  if (!table || !hasPanelPermission(user, table.permission)) notFound();
  if (!/^\d+$/.test(rawId)) notFound();
  const id = Number(rawId);
  if (!Number.isSafeInteger(id)) notFound();

  const isCampaign = resource === "campaigns";
  const targetColumn = isCampaign ? "campaign_id" : "poyesh_id";
  const targetTable = isCampaign ? "campaigns" : "poyesh";
  const target = await pool.query<Record<string, unknown>>(
    `SELECT * FROM "${targetTable}" WHERE id = $1`,
    [id],
  );
  const record = target.rows[0];
  if (!record) notFound();

  const canViewPayments = hasPanelPermission(user, "payments");
  let transactions: PaymentRow[] = [];
  let paidSummary = { count: 0, amount: 0 };
  let reviews: ReviewRow[] = [];
  let reviewSummary = { count: 0, average: 0 };
  try {
    const relatedPayments = canViewPayments
      ? pool.query<PaymentRow>(
          `SELECT id, amount, donor_name, donor_phone, payment_method, tracking_code,
                  status, created_at, paid_at
           FROM transactions
           WHERE "${targetColumn}" = $1
           ORDER BY created_at DESC
           LIMIT 10`,
          [id],
        )
      : Promise.resolve({ rows: [] as PaymentRow[] });
    const paymentTotals = canViewPayments
      ? pool.query<{ count: string; amount: string }>(
          `SELECT count(*) FILTER (WHERE status = 'paid')::text AS count,
                  coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0)::text AS amount
           FROM transactions WHERE "${targetColumn}" = $1`,
          [id],
        )
      : Promise.resolve({ rows: [{ count: "0", amount: "0" }] });
    const reviewRows = pool.query<ReviewRow>(
      `SELECT id, reviewer_name, rating, body, status, created_at
       FROM reviews
       WHERE "${targetColumn}" = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [id],
    );
    const reviewTotals = pool.query<{ count: string; average: string | null }>(
      `SELECT count(*)::text AS count, avg(rating)::text AS average
       FROM reviews WHERE "${targetColumn}" = $1`,
      [id],
    );
    const [paymentRows, totals, reviewResult, reviewCount] = await Promise.all([
      relatedPayments,
      paymentTotals,
      reviewRows,
      reviewTotals,
    ]);
    transactions = paymentRows.rows;
    paidSummary = {
      count: Number(totals.rows[0]?.count ?? 0),
      amount: Number(totals.rows[0]?.amount ?? 0),
    };
    reviews = reviewResult.rows;
    reviewSummary = {
      count: Number(reviewCount.rows[0]?.count ?? 0),
      average: Number(reviewCount.rows[0]?.average ?? 0),
    };
  } catch (error) {
    console.error("[Load campaign or poyesh detail]:", error);
    throw new Error("دریافت جزئیات و فعالیت‌های مرتبط انجام نشد.");
  }

  const title = String(isCampaign ? record.name : record.title);
  const reportHref = `/reports/transactions?${targetColumn}=${id}`;
  const editHref = `/${resource}/${id}/edit`;
  const currentStatus = String(record.status);
  const statusClass = ["active", "فعال"].includes(currentStatus.toLowerCase())
    ? "bg-[#edf5ef] text-[#3d7656]"
    : ["completed", "archived"].includes(currentStatus.toLowerCase())
      ? "bg-[#f0f3f0] text-[#637369]"
      : "bg-[#fbf5e9] text-[#9a7a3d]";

  return (
    <PageTemplate
      title={title}
      desc={String(record.desc ?? "")}
    >
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-flex items-center gap-2 text-xs font-semibold text-[#4f8066] no-underline" href={`/${resource}`}>
          <Icon name="arrow" size={16} />
          بازگشت به {table.label}
        </Link>
        <Link className="rounded-xl border border-[#e5ebe6] bg-white px-4 py-2.5 text-xs font-semibold text-[#526158] no-underline transition hover:border-[#c8d9ce] hover:bg-[#f8faf8]" href={editHref}>
          ویرایش
        </Link>
      </div>

      <section className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]">
        <article className="overflow-hidden rounded-2xl border border-[#e5ebe6] bg-white shadow-[0_8px_28px_rgba(35,64,48,.04)]">
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${statusClass}`}>
                {activityStatus(currentStatus)}
              </span>
              {isCampaign && (
                <span className="text-[10px] text-[#98a39d]">
                  شروع {formatJalaliDate(record.start_date as Date | string)}
                  {" · "}
                  پایان {formatJalaliDate(record.end_date as Date | string)}
                </span>
              )}
              {!isCampaign && (
                <span className="text-[10px] text-[#98a39d]">
                  سریال {String(record.serial)}
                </span>
              )}
            </div>
            <h2 className="mb-0 mt-4 text-lg font-extrabold text-[#34443b]">{title}</h2>
            <p className="mb-0 mt-2 text-xs leading-6 text-[#748078]">{String(record.desc)}</p>
            <p className="mb-0 mt-3 text-left text-[10px] text-[#9aa49e]" dir="ltr">
              {String(record.slug)}
            </p>
          </div>
          {isCampaign && (
            <div className="grid gap-3 border-t border-[#edf0ec] bg-[#fbfcfb] p-5 sm:grid-cols-2">
              <div>
                <p className="m-0 text-[10px] text-[#98a39d]">مبلغ هدف</p>
                <strong className="mt-1 block text-sm text-[#34443b]">{formatToman(record.target as number | string)} تومان</strong>
              </div>
              <div>
                <p className="m-0 text-[10px] text-[#98a39d]">مبلغ ثبت‌شده در کمپین</p>
                <strong className="mt-1 block text-sm text-[#34443b]">{formatToman(record.donated as number | string)} تومان</strong>
              </div>
            </div>
          )}
        </article>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <article className="rounded-2xl border border-[#e5ebe6] bg-white p-5 shadow-[0_8px_28px_rgba(35,64,48,.04)]">
            <p className="m-0 text-[10px] font-semibold text-[#87928b]">پرداخت‌های موفق</p>
            <strong className="mt-2 block text-2xl font-extrabold text-[#34443b]">{paidSummary.count.toLocaleString("fa-IR")}</strong>
            <span className="mt-1 block text-[10px] text-[#718077]">{formatToman(paidSummary.amount)} تومان</span>
            {!canViewPayments && (
              <p className="mb-0 mt-2 text-[10px] text-[#9aa49e]">برای مشاهده جزئیات تراکنش‌ها دسترسی پرداخت لازم است.</p>
            )}
          </article>
          <article className="rounded-2xl border border-[#e5ebe6] bg-white p-5 shadow-[0_8px_28px_rgba(35,64,48,.04)]">
            <p className="m-0 text-[10px] font-semibold text-[#87928b]">دیدگاه‌ها</p>
            <strong className="mt-2 block text-2xl font-extrabold text-[#34443b]">{reviewSummary.count.toLocaleString("fa-IR")}</strong>
            <span className="mt-1 block text-[10px] text-[#718077]">
              میانگین امتیاز {reviewSummary.average ? `${reviewSummary.average.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} از ۵` : "—"}
            </span>
          </article>
        </div>
      </section>

      <section className="mt-5 grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_8px_28px_rgba(35,64,48,.04)] sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-sm font-extrabold text-[#34443b]">تراکنش‌های اخیر</h2>
              <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">نمایش ۱۰ مورد آخر برای این {isCampaign ? "کمپین" : "پویش"}</p>
            </div>
            {canViewPayments && (
              <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href={reportHref}>گزارش تراکنش‌ها</Link>
            )}
          </div>
          {!canViewPayments ? (
            <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">دسترسی نمایش جزئیات تراکنش‌ها برای حساب شما فعال نیست.</p>
          ) : transactions.length === 0 ? (
            <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">هنوز تراکنشی برای این مورد ثبت نشده است.</p>
          ) : (
            <div className="grid gap-2.5">
              {transactions.map((transaction) => (
                <div className="rounded-xl border border-[#e9eeea] bg-[#fcfdfc] p-3" key={transaction.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="block truncate text-xs text-[#34443b]">{transaction.donor_name || "پرداخت‌کننده ناشناس"}</strong>
                      <span className="mt-1 block text-[10px] text-[#98a39d]">
                        {formatJalaliDate(transaction.created_at)} · {transaction.payment_method || "روش نامشخص"}
                      </span>
                      {transaction.tracking_code && (
                        <span className="mt-1 block text-left text-[10px] text-[#98a39d]" dir="ltr">کد {transaction.tracking_code}</span>
                      )}
                    </div>
                    <div className="shrink-0 text-left">
                      <strong className="block text-xs text-[#34443b]">{formatToman(transaction.amount)} تومان</strong>
                      <span className="mt-1 block text-[9px] text-[#718077]">{paymentStatus(transaction.status)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_8px_28px_rgba(35,64,48,.04)] sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-sm font-extrabold text-[#34443b]">دیدگاه‌های اخیر</h2>
              <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">نمایش ۱۰ مورد آخر برای این {isCampaign ? "کمپین" : "پویش"}</p>
            </div>
            <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/reviews">مدیریت دیدگاه‌ها</Link>
          </div>
          {reviews.length === 0 ? (
            <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">هنوز دیدگاهی برای این مورد ثبت نشده است.</p>
          ) : (
            <div className="grid gap-2.5">
              {reviews.map((review) => (
                <div className="rounded-xl border border-[#e9eeea] bg-[#fcfdfc] p-3" key={review.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <strong className="text-xs text-[#34443b]">{review.reviewer_name}</strong>
                      <span className="mr-2 text-[10px] text-[#b58a37]">★ {review.rating.toLocaleString("fa-IR")}</span>
                    </div>
                    <span className="text-[9px] text-[#98a39d]">{reviewStatus(review.status)}</span>
                  </div>
                  <p className="mb-0 mt-2 text-xs leading-5 text-[#657269]">{review.body}</p>
                  <span className="mt-2 block text-[9px] text-[#98a39d]">{formatJalaliDate(review.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </PageTemplate>
  );
}
