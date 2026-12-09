import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import { formatJalaliDate, formatToman } from "@/lib/formatters";
import pool from "@/lib/db";

type Summary = {
  total: string;
  collected: string;
  target: string;
  active: string;
};

type RecentTransaction = {
  id: string;
  amount: string;
  donor_name: string | null;
  status: string;
  created_at: Date;
  campaign_name: string | null;
  poyesh_title: string | null;
};

type RecentCampaign = {
  id: number;
  name: string;
  target: number;
  donated: number;
  status: string;
};

type RecentReview = {
  id: string;
  reviewer_name: string;
  rating: number;
  body: string;
  created_at: Date;
};

const zeroSummary: Summary = { total: "0", collected: "0", target: "0", active: "0" };
const currency = (amount: number | string) => `${formatToman(amount)} تومان`;

const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  paid: "پرداخت‌شده",
  failed: "ناموفق",
  refunded: "بازپرداخت‌شده",
};

export default async function Home() {
  const user = await getPanelUser();
  if (!user || !hasPanelPermission(user, "dashboard")) notFound();

  const canManageCampaigns = hasPanelPermission(user, "campaigns");
  const canManageMembers = hasPanelPermission(user, "members");
  const canViewPayments = hasPanelPermission(user, "payments");
  const canViewReviews = hasPanelPermission(user, "campaigns");

  let campaignSummary = zeroSummary;
  let recentCampaigns: RecentCampaign[] = [];
  let poyeshCount = 0;
  let customersCount = 0;
  let transactionCount = 0;
  let paidTotal = 0;
  let recentTransactions: RecentTransaction[] = [];
  let monthlyTotals: { month: string; amount: number; count: number }[] = [];
  let reviewCount = 0;
  let pendingReviews = 0;
  let recentReviews: RecentReview[] = [];

  try {
    const [
      campaignSummaryResult,
      campaignRowsResult,
      poyeshResult,
      customersResult,
      transactionSummaryResult,
      transactionRowsResult,
      monthRowsResult,
      reviewSummaryResult,
      reviewRowsResult,
    ] = await Promise.all([
      canManageCampaigns
        ? pool.query<Summary>(
            `SELECT count(*)::text AS total,
                    coalesce(sum(donated), 0)::text AS collected,
                    coalesce(sum(target), 0)::text AS target,
                    count(*) FILTER (WHERE lower(status) IN ('active', 'فعال'))::text AS active
             FROM campaigns`,
          )
        : Promise.resolve({ rows: [zeroSummary] }),
      canManageCampaigns
        ? pool.query<RecentCampaign>(
            `SELECT id, name, target, donated, status
             FROM campaigns ORDER BY id DESC LIMIT 4`,
          )
        : Promise.resolve({ rows: [] as RecentCampaign[] }),
      canManageCampaigns
        ? pool.query<{ count: string }>("SELECT count(*)::text AS count FROM poyesh")
        : Promise.resolve({ rows: [{ count: "0" }] }),
      canManageMembers
        ? pool.query<{ count: string }>("SELECT count(*)::text AS count FROM customers")
        : Promise.resolve({ rows: [{ count: "0" }] }),
      canViewPayments
        ? pool.query<{ count: string; paid_total: string }>(
            `SELECT count(*)::text AS count,
                    coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0)::text AS paid_total
             FROM transactions`,
          )
        : Promise.resolve({ rows: [{ count: "0", paid_total: "0" }] }),
      canViewPayments
        ? pool.query<RecentTransaction>(
            `SELECT t.id, t.amount::text, t.donor_name, t.status, t.created_at,
                    c.name AS campaign_name, p.title AS poyesh_title
             FROM transactions t
             LEFT JOIN campaigns c ON c.id = t.campaign_id
             LEFT JOIN poyesh p ON p.id = t.poyesh_id
             ORDER BY t.created_at DESC LIMIT 5`,
          )
        : Promise.resolve({ rows: [] as RecentTransaction[] }),
      canViewPayments
        ? pool.query<{ month: string; amount: string; count: string }>(
            `SELECT to_char(date_trunc('month', created_at AT TIME ZONE 'Asia/Tehran'), 'YYYY-MM') AS month,
                    coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0)::text AS amount,
                    count(*)::text AS count
             FROM transactions
             WHERE created_at >= date_trunc('month', now()) - interval '5 months'
             GROUP BY 1 ORDER BY 1`,
          )
        : Promise.resolve({ rows: [] as { month: string; amount: string; count: string }[] }),
      canViewReviews
        ? pool.query<{ count: string; pending: string }>(
            `SELECT count(*)::text AS count,
                    count(*) FILTER (WHERE status = 'pending')::text AS pending
             FROM reviews`,
          )
        : Promise.resolve({ rows: [{ count: "0", pending: "0" }] }),
      canViewReviews
        ? pool.query<RecentReview>(
            `SELECT id, reviewer_name, rating, body, created_at
             FROM reviews ORDER BY created_at DESC LIMIT 3`,
          )
        : Promise.resolve({ rows: [] as RecentReview[] }),
    ]);

    campaignSummary = campaignSummaryResult.rows[0] ?? zeroSummary;
    recentCampaigns = campaignRowsResult.rows;
    poyeshCount = Number(poyeshResult.rows[0]?.count ?? 0);
    customersCount = Number(customersResult.rows[0]?.count ?? 0);
    transactionCount = Number(transactionSummaryResult.rows[0]?.count ?? 0);
    paidTotal = Number(transactionSummaryResult.rows[0]?.paid_total ?? 0);
    recentTransactions = transactionRowsResult.rows;
    monthlyTotals = monthRowsResult.rows.map((row) => ({
      month: row.month,
      amount: Number(row.amount),
      count: Number(row.count),
    }));
    reviewCount = Number(reviewSummaryResult.rows[0]?.count ?? 0);
    pendingReviews = Number(reviewSummaryResult.rows[0]?.pending ?? 0);
    recentReviews = reviewRowsResult.rows;
  } catch (error) {
    console.error("[Load dashboard data]:", error);
    throw new Error("دریافت اطلاعات داشبورد انجام نشد.");
  }

  const now = new Date();
  const monthLabels = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      month: "short",
      timeZone: "Asia/Tehran",
    }).format(date);
    const value = monthlyTotals.find((item) => item.month === key);
    return { key, label, amount: value?.amount ?? 0, count: value?.count ?? 0 };
  });
  const maxMonthlyAmount = Math.max(1, ...monthLabels.map((month) => month.amount));

  const stats: {
    title: string;
    value: string;
    unit: string;
    icon: IconName;
    href: string;
  }[] = [];
  if (canManageCampaigns) {
    stats.push(
      { title: "کمپین‌ها", value: Number(campaignSummary.total).toLocaleString("fa-IR"), unit: `${Number(campaignSummary.active).toLocaleString("fa-IR")} فعال`, icon: "campaign", href: "/campaigns" },
      { title: "پویش‌ها", value: poyeshCount.toLocaleString("fa-IR"), unit: "مورد", icon: "campaign", href: "/poyesh" },
      { title: "دیدگاه‌ها", value: reviewCount.toLocaleString("fa-IR"), unit: `${pendingReviews.toLocaleString("fa-IR")} در انتظار بررسی`, icon: "heart", href: "/reviews" },
    );
  }
  if (canManageMembers) {
    stats.push({ title: "اعضا و مشتریان", value: customersCount.toLocaleString("fa-IR"), unit: "حساب", icon: "users", href: "/customers" });
  }
  if (canViewPayments) {
    stats.push(
      { title: "تراکنش‌ها", value: transactionCount.toLocaleString("fa-IR"), unit: "رکورد", icon: "order", href: "/transactions" },
      { title: "پرداخت موفق", value: currency(paidTotal), unit: "مجموع", icon: "wallet", href: "/reports/transactions" },
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-5 pb-24 md:px-5 md:py-[30px] md:pb-[45px] xl:px-8">
      <section className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs text-[#9aa49e]">
            {new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "Asia/Tehran",
            }).format(new Date())}
          </p>
          <h1 className="m-0 text-xl leading-[1.4] text-[#25352c] sm:text-2xl">داشبورد {user.fullName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageCampaigns && (
            <Link href="/campaigns/new" className="flex h-10 items-center gap-2 rounded-[9px] bg-[#317253] px-4 text-xs font-bold text-white no-underline">
              <span className="text-lg leading-none">+</span> کمپین جدید
            </Link>
          )}
          {canViewPayments && (
            <Link href="/reports/transactions" className="flex h-10 items-center gap-2 rounded-[9px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#526158] no-underline">
              گزارش تراکنش‌ها
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="آمار زنده">
        {stats.map((stat) => (
          <Link className="rounded-[13px] border border-[#e8ede8] bg-white p-4 no-underline shadow-[0_3px_15px_rgba(35,64,48,.025)] transition hover:border-[#c8d9ce]" href={stat.href} key={stat.title}>
            <div className="flex items-start justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#edf4ef] text-[#4f8066]"><Icon name={stat.icon} size={20} /></span>
              <Icon name="arrow" size={16} />
            </div>
            <p className="mb-1 mt-4 text-[11px] text-[#8d9992]">{stat.title}</p>
            <strong className="block truncate text-lg text-[#26372e]">{stat.value}</strong>
            <span className="mt-1 block text-[10px] text-[#9aa49e]">{stat.unit}</span>
          </Link>
        ))}
        {stats.length === 0 && (
          <p className="rounded-[12px] border border-[#e8ede8] bg-white p-4 text-xs text-[#718077]">
            برای نمایش آمار، دسترسی یکی از بخش‌های مدیریتی را از مدیر پنل دریافت کنید.
          </p>
        )}
      </section>

      {canManageCampaigns && (
        <section className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)]">
          <article className="rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="mb-1 text-[10px] text-[#9aa49e]">بر اساس داده واقعی تراکنش‌ها</p>
                <h2 className="m-0 text-sm font-bold text-[#34443b]">پرداخت‌های شش ماه اخیر</h2>
              </div>
              {canViewPayments && <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/reports/transactions">گزارش کامل</Link>}
            </div>
            {canViewPayments ? (
              <div className="grid grid-cols-6 items-end gap-2 border-b border-[#edf0ec] pb-3">
                {monthLabels.map((month) => (
                  <div className="grid justify-items-center gap-2" key={month.key}>
                    <span className="text-center text-[9px] text-[#98a39d]">{currency(month.amount)}</span>
                    <div className="flex h-28 w-full items-end rounded-t-md bg-[#f3f6f3]">
                      <div
                        aria-label={`${month.label}: ${currency(month.amount)}`}
                        className="w-full rounded-t-md bg-[#68a781]"
                        style={{ height: `${Math.max(4, (month.amount / maxMonthlyAmount) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-[#87928b]">{month.label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-[8px] bg-[#f7f9f7] p-4 text-xs text-[#87928b]">برای مشاهده نمودار پرداخت‌ها، دسترسی مالی لازم است.</p>
            )}
            {canManageCampaigns && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[9px] bg-[#f7f9f7] p-3">
                  <p className="m-0 text-[10px] text-[#98a39d]">مبلغ ثبت‌شده برای کمپین‌ها</p>
                  <strong className="mt-1 block text-xs text-[#34443b]">{currency(campaignSummary.collected)}</strong>
                </div>
                <div className="rounded-[9px] bg-[#f7f9f7] p-3">
                  <p className="m-0 text-[10px] text-[#98a39d]">مجموع هدف کمپین‌ها</p>
                  <strong className="mt-1 block text-xs text-[#34443b]">{currency(campaignSummary.target)}</strong>
                </div>
              </div>
            )}
          </article>

          <article className="rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#34443b]">کمپین‌های اخیر</h2>
                <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">آخرین موارد ثبت‌شده</p>
              </div>
              <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/campaigns">همه کمپین‌ها</Link>
            </div>
            {recentCampaigns.length === 0 ? (
              <p className="rounded-[8px] bg-[#f7f9f7] p-4 text-xs text-[#87928b]">کمپینی ثبت نشده است.</p>
            ) : (
              <div className="grid gap-3">
                {recentCampaigns.map((campaign) => {
                  const progress = campaign.target > 0 ? Math.min(100, (campaign.donated / campaign.target) * 100) : 0;
                  return (
                    <Link className="rounded-[9px] border border-[#edf0ec] p-3 no-underline" href={`/campaigns/${campaign.id}`} key={campaign.id}>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="truncate text-xs text-[#34443b]">{campaign.name}</strong>
                        <span className="shrink-0 text-[9px] text-[#87928b]">{campaign.status}</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf2ee]">
                        <div className="h-full rounded-full bg-[#68a781]" style={{ width: `${progress}%` }} />
                      </div>
                      <span className="mt-1 block text-[9px] text-[#98a39d]">{currency(campaign.donated)} از {currency(campaign.target)}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </article>
        </section>
      )}

      <section className="mt-5 grid gap-4 xl:grid-cols-2">
        {canViewPayments && (
          <article className="rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#34443b]">تراکنش‌های اخیر</h2>
                <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">{transactionCount.toLocaleString("fa-IR")} تراکنش · {currency(paidTotal)} پرداخت موفق</p>
              </div>
              <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/transactions">همه تراکنش‌ها</Link>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="rounded-[8px] bg-[#f7f9f7] p-4 text-xs text-[#87928b]">تراکنشی ثبت نشده است. رکوردهای واقعی پرداخت پس از اجرای مهاجرت در این بخش نمایش داده می‌شوند.</p>
            ) : (
              <div className="grid gap-2">
                {recentTransactions.map((transaction) => (
                  <Link className="flex items-center justify-between gap-3 rounded-[9px] border border-[#edf0ec] p-3 no-underline" href={`/reports/transactions?query=${encodeURIComponent(transaction.id)}`} key={transaction.id}>
                    <div className="min-w-0">
                      <strong className="block truncate text-xs text-[#34443b]">{transaction.donor_name || "پرداخت‌کننده ناشناس"}</strong>
                      <span className="mt-1 block truncate text-[10px] text-[#98a39d]">{transaction.campaign_name || transaction.poyesh_title || "بدون عنوان"} · {formatJalaliDate(transaction.created_at)}</span>
                    </div>
                    <div className="shrink-0 text-left">
                      <strong className="block text-xs text-[#34443b]">{currency(transaction.amount)}</strong>
                      <span className="mt-1 block text-[9px] text-[#718077]">{statusLabels[transaction.status] ?? transaction.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </article>
        )}

        {canViewReviews && (
          <article className="rounded-[13px] border border-[#e8ede8] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#34443b]">دیدگاه‌های اخیر</h2>
                <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">{reviewCount.toLocaleString("fa-IR")} دیدگاه · {pendingReviews.toLocaleString("fa-IR")} در انتظار بررسی</p>
              </div>
              <Link className="text-[10px] font-bold text-[#4f8066] no-underline" href="/reviews">مدیریت دیدگاه‌ها</Link>
            </div>
            {recentReviews.length === 0 ? (
              <p className="rounded-[8px] bg-[#f7f9f7] p-4 text-xs text-[#87928b]">دیدگاهی ثبت نشده است.</p>
            ) : (
              <div className="grid gap-2">
                {recentReviews.map((review) => (
                  <article className="rounded-[9px] border border-[#edf0ec] p-3" key={review.id}>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-xs text-[#34443b]">{review.reviewer_name}</strong>
                      <span className="text-[10px] text-[#b58a37]">★ {review.rating.toLocaleString("fa-IR")}</span>
                    </div>
                    <p className="mb-0 mt-2 line-clamp-2 text-xs leading-5 text-[#657269]">{review.body}</p>
                    <span className="mt-2 block text-[9px] text-[#98a39d]">{formatJalaliDate(review.created_at)}</span>
                  </article>
                ))}
              </div>
            )}
          </article>
        )}
      </section>
    </div>
  );
}
