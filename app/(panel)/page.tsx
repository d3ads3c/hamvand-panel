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
  const campaignProgress =
    Number(campaignSummary.target) > 0
      ? Math.min(
          100,
          (Number(campaignSummary.collected) / Number(campaignSummary.target)) * 100,
        )
      : 0;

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

  const quickActions = [
    ...(canManageCampaigns
      ? [
          { label: "ایجاد کمپین", description: "راه‌اندازی یک کمپین تازه", href: "/campaigns/new", icon: "campaign" as const },
          { label: "مدیریت پویش‌ها", description: "مشاهده و به‌روزرسانی پویش‌ها", href: "/poyesh", icon: "heart" as const },
        ]
      : []),
    ...(canViewPayments
      ? [
          { label: "بررسی تراکنش‌ها", description: "پیگیری وضعیت پرداخت‌ها", href: "/transactions", icon: "wallet" as const },
        ]
      : []),
    ...(canManageMembers
      ? [
          { label: "مدیریت اعضا", description: "مشاهده اعضا و مشتریان", href: "/customers", icon: "users" as const },
        ]
      : []),
    ...(canViewReviews
      ? [
          { label: "مدیریت دیدگاه‌ها", description: "بررسی بازخوردهای ثبت‌شده", href: "/reviews", icon: "heart" as const },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-5 pb-24 sm:px-5 md:py-8 md:pb-[45px] xl:px-8">
      <section className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#718077]">
            <span className="h-2 w-2 rounded-full bg-[#68a781]" />
            {new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "Asia/Tehran",
            }).format(new Date())}
          </p>
          <h1 className="m-0 text-2xl font-extrabold leading-[1.4] text-[#25352c] sm:text-[30px]">
            خوش آمدید، {user.fullName}
          </h1>
          <p className="mb-0 mt-1 text-xs leading-6 text-[#87928b] sm:text-sm">
            نمایی یکپارچه از فعالیت‌ها و عملکرد مجموعه شما
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canViewPayments && (
            <Link
              href="/reports/transactions"
              className="flex h-11 items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-4 text-xs font-bold text-[#526158] no-underline transition hover:border-[#c8d9ce] hover:bg-[#fbfdfb]"
            >
              <Icon name="trend" size={17} />
              گزارش مالی
            </Link>
          )}
          {canManageCampaigns && (
            <Link
              href="/campaigns/new"
              className="flex h-11 items-center gap-2 rounded-xl bg-[#286747] px-4 text-xs font-bold text-white no-underline shadow-[0_6px_16px_rgba(40,103,71,.16)] transition hover:bg-[#20583c]"
            >
              <span className="text-lg leading-none">+</span>
              کمپین جدید
            </Link>
          )}
        </div>
      </section>

      {canManageCampaigns && (
        <section className="relative mb-5 overflow-hidden rounded-2xl bg-[#1f573e] p-5 text-white shadow-[0_14px_35px_rgba(31,87,62,.13)] sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-24 h-64 w-64 rounded-full border-[34px] border-white/[0.035]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-[28%] h-56 w-56 rounded-full bg-[#70ad83]/[0.08] blur-2xl" />
          <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-semibold text-[#d7e9dc]">
                <Icon name="trend" size={14} />
                نمای کلی عملکرد
              </span>
              <p className="mb-1 mt-5 text-xs text-[#c2d8c8]">مجموع مبلغ ثبت‌شده برای کمپین‌ها</p>
              <strong className="block text-2xl font-extrabold tracking-tight sm:text-4xl">
                {currency(campaignSummary.collected)}
              </strong>
              <p className="mb-0 mt-2 text-[11px] leading-5 text-[#c2d8c8]">
                از مجموع هدف {currency(campaignSummary.target)}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.07] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#e2eee5]">پیشرفت نسبت به هدف</span>
                <strong className="text-sm text-white">{campaignProgress.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪</strong>
              </div>
              <div
                aria-label={`پیشرفت کمپین‌ها ${campaignProgress.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} درصد`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={campaignProgress}
                className="h-2.5 overflow-hidden rounded-full bg-white/15"
                role="progressbar"
              >
                <div className="h-full rounded-full bg-[#a5d6ad] transition-[width]" style={{ width: `${campaignProgress}%` }} />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                <div>
                  <span className="block text-[10px] text-[#c2d8c8]">کمپین فعال</span>
                  <strong className="mt-1 block text-lg">{Number(campaignSummary.active).toLocaleString("fa-IR")}</strong>
                </div>
                <div>
                  <span className="block text-[10px] text-[#c2d8c8]">کل کمپین‌ها</span>
                  <strong className="mt-1 block text-lg">{Number(campaignSummary.total).toLocaleString("fa-IR")}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mb-5" aria-label="شاخص‌های کلیدی">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="m-0 text-sm font-extrabold text-[#34443b]">شاخص‌های کلیدی</h2>
            <p className="mb-0 mt-1 text-[10px] text-[#98a39d]">خلاصه‌ای از داده‌های ثبت‌شده در پنل</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {stats.map((stat, index) => (
            <Link
              className="group rounded-2xl border border-[#e7ece8] bg-white p-4 no-underline shadow-[0_4px_18px_rgba(35,64,48,.025)] transition duration-200 hover:-translate-y-0.5 hover:border-[#c8d9ce] hover:shadow-[0_12px_28px_rgba(35,64,48,.07)]"
              href={stat.href}
              key={stat.title}
            >
              <div className="flex items-center justify-between">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${index % 3 === 1 ? "bg-[#f5f0e5] text-[#a47b31]" : index % 3 === 2 ? "bg-[#edf1f8] text-[#6478a3]" : "bg-[#edf4ef] text-[#4f8066]"}`}>
                  <Icon name={stat.icon} size={20} />
                </span>
                <span className="text-[#a5afa9] transition group-hover:text-[#4f8066]">
                  <Icon name="arrow" size={16} />
                </span>
              </div>
              <p className="mb-1 mt-4 text-[11px] font-semibold text-[#87928b]">{stat.title}</p>
              <strong className="block truncate text-base font-extrabold text-[#26372e] sm:text-lg">{stat.value}</strong>
              <span className="mt-1 block truncate text-[10px] text-[#9aa49e]">{stat.unit}</span>
            </Link>
          ))}
          {stats.length === 0 && (
            <p className="m-0 rounded-xl border border-[#e8ede8] bg-white p-5 text-xs leading-6 text-[#718077]">
              برای نمایش شاخص‌ها، دسترسی یکی از بخش‌های مدیریتی را از مدیر پنل دریافت کنید.
            </p>
          )}
        </div>
      </section>

      {quickActions.length > 0 && (
        <section className="mb-5 rounded-2xl border border-[#e7ece8] bg-white p-4 sm:p-5">
          <div className="mb-4">
            <h2 className="m-0 text-sm font-extrabold text-[#34443b]">دسترسی سریع</h2>
            <p className="mb-0 mt-1 text-[10px] text-[#98a39d]">کارهای پرتکرار را مستقیم از اینجا انجام دهید</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <Link
                className="flex items-center gap-3 rounded-xl border border-[#edf0ec] p-3 no-underline transition hover:border-[#c8d9ce] hover:bg-[#fbfdfb]"
                href={action.href}
                key={action.href}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf4ef] text-[#4f8066]">
                  <Icon name={action.icon} size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-xs text-[#34443b]">{action.label}</strong>
                  <span className="mt-1 block truncate text-[10px] text-[#98a39d]">{action.description}</span>
                </span>
                <span className="text-[#a5afa9]"><Icon name="arrow" size={15} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mb-5 grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.65fr)]">
        <article className="rounded-2xl border border-[#e7ece8] bg-white p-4 shadow-[0_4px_18px_rgba(35,64,48,.025)] sm:p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-semibold text-[#98a39d]">عملکرد مالی</span>
              <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">پرداخت‌های شش ماه اخیر</h2>
              <p className="mb-0 mt-1 text-[10px] text-[#98a39d]">مبالغ پرداخت موفق بر اساس ماه ثبت</p>
            </div>
            {canViewPayments && (
              <Link className="shrink-0 rounded-lg bg-[#edf4ef] px-3 py-2 text-[10px] font-bold text-[#4f8066] no-underline transition hover:bg-[#e2eee5]" href="/reports/transactions">
                گزارش کامل
              </Link>
            )}
          </div>
          {canViewPayments ? (
            <div className="rounded-xl bg-[#fbfcfb] px-2 pt-4 sm:px-4">
              <div className="grid grid-cols-6 items-end gap-2 sm:gap-4">
                {monthLabels.map((month) => (
                  <div className="grid min-w-0 justify-items-center gap-2" key={month.key}>
                    <span className="w-full truncate text-center text-[9px] font-medium text-[#87928b]" title={currency(month.amount)}>
                      {month.amount > 0 ? currency(month.amount) : "—"}
                    </span>
                    <div className="flex h-32 w-full items-end overflow-hidden rounded-t-lg bg-[#edf2ee] sm:h-40">
                      <div
                        aria-label={`${month.label}: ${currency(month.amount)}`}
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#347554] to-[#78b08a] transition-[height]"
                        style={{ height: `${Math.max(month.amount > 0 ? 5 : 0, (month.amount / maxMonthlyAmount) * 100)}%` }}
                      />
                    </div>
                    <span className="pb-3 text-[10px] font-semibold text-[#718077]">{month.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">
              برای مشاهده نمودار پرداخت‌ها، دسترسی بخش مالی لازم است.
            </p>
          )}
          {canManageCampaigns && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#edf0ec] p-3">
                <span className="block text-[10px] text-[#98a39d]">مبلغ ثبت‌شده برای کمپین‌ها</span>
                <strong className="mt-1 block text-xs font-extrabold text-[#34443b]">{currency(campaignSummary.collected)}</strong>
              </div>
              <div className="rounded-xl border border-[#edf0ec] p-3">
                <span className="block text-[10px] text-[#98a39d]">مجموع هدف کمپین‌ها</span>
                <strong className="mt-1 block text-xs font-extrabold text-[#34443b]">{currency(campaignSummary.target)}</strong>
              </div>
            </div>
          )}
        </article>

        {canManageCampaigns && (
          <article className="rounded-2xl border border-[#e7ece8] bg-white p-4 shadow-[0_4px_18px_rgba(35,64,48,.025)] sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold text-[#98a39d]">محتوا</span>
                <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">کمپین‌های اخیر</h2>
              </div>
              <Link className="text-[10px] font-bold text-[#4f8066] no-underline hover:text-[#285d46]" href="/campaigns">همه کمپین‌ها</Link>
            </div>
            {recentCampaigns.length === 0 ? (
              <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">هنوز کمپینی ثبت نشده است.</p>
            ) : (
              <div className="grid gap-2.5">
                {recentCampaigns.map((campaign) => {
                  const progress = campaign.target > 0 ? Math.min(100, (campaign.donated / campaign.target) * 100) : 0;
                  return (
                    <Link className="rounded-xl border border-[#edf0ec] p-3 no-underline transition hover:border-[#c8d9ce] hover:bg-[#fbfdfb]" href={`/campaigns/${campaign.id}`} key={campaign.id}>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="truncate text-xs text-[#34443b]">{campaign.name}</strong>
                        <span className="shrink-0 rounded-full bg-[#f3f6f3] px-2 py-1 text-[9px] text-[#718077]">{campaign.status}</span>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf2ee]">
                        <div aria-label={`${progress.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} درصد`} className="h-full rounded-full bg-[#68a781]" style={{ width: `${progress}%` }} />
                      </div>
                      <div className="mt-1.5 flex justify-between gap-2 text-[9px] text-[#98a39d]">
                        <span>{currency(campaign.donated)}</span>
                        <span>هدف {currency(campaign.target)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </article>
        )}
      </section>

      {(canViewPayments || canViewReviews) && (
        <section className={`grid gap-4 ${canViewPayments && canViewReviews ? "xl:grid-cols-2" : ""}`}>
          {canViewPayments && (
            <article className="rounded-2xl border border-[#e7ece8] bg-white p-4 shadow-[0_4px_18px_rgba(35,64,48,.025)] sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold text-[#98a39d]">فعالیت مالی</span>
                  <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">تراکنش‌های اخیر</h2>
                  <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">
                    {transactionCount.toLocaleString("fa-IR")} تراکنش · {currency(paidTotal)} پرداخت موفق
                  </p>
                </div>
                <Link className="shrink-0 text-[10px] font-bold text-[#4f8066] no-underline hover:text-[#285d46]" href="/transactions">همه تراکنش‌ها</Link>
              </div>
              {recentTransactions.length === 0 ? (
                <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">هنوز تراکنشی ثبت نشده است.</p>
              ) : (
                <div className="divide-y divide-[#edf0ec]">
                  {recentTransactions.map((transaction) => (
                    <Link className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" href={`/reports/transactions?query=${encodeURIComponent(transaction.id)}`} key={transaction.id}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf4ef] text-[#4f8066]">
                        <Icon name="wallet" size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-xs text-[#34443b]">{transaction.donor_name || "پرداخت‌کننده ناشناس"}</strong>
                        <span className="mt-1 block truncate text-[10px] text-[#98a39d]">{transaction.campaign_name || transaction.poyesh_title || "بدون عنوان"} · {formatJalaliDate(transaction.created_at)}</span>
                      </span>
                      <span className="shrink-0 text-left">
                        <strong className="block text-xs text-[#34443b]">{currency(transaction.amount)}</strong>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[9px] ${transaction.status === "paid" ? "bg-[#edf5ef] text-[#4f8066]" : transaction.status === "failed" ? "bg-[#fbefed] text-[#b45d50]" : "bg-[#f5f2e9] text-[#9a7a3d]"}`}>
                          {statusLabels[transaction.status] ?? transaction.status}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </article>
          )}

          {canViewReviews && (
            <article className="rounded-2xl border border-[#e7ece8] bg-white p-4 shadow-[0_4px_18px_rgba(35,64,48,.025)] sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold text-[#98a39d]">بازخوردها</span>
                  <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">دیدگاه‌های اخیر</h2>
                  <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">
                    {reviewCount.toLocaleString("fa-IR")} دیدگاه · {pendingReviews.toLocaleString("fa-IR")} در انتظار بررسی
                  </p>
                </div>
                <Link className="shrink-0 text-[10px] font-bold text-[#4f8066] no-underline hover:text-[#285d46]" href="/reviews">مدیریت دیدگاه‌ها</Link>
              </div>
              {recentReviews.length === 0 ? (
                <p className="rounded-xl bg-[#f7f9f7] p-4 text-xs leading-6 text-[#87928b]">هنوز دیدگاهی ثبت نشده است.</p>
              ) : (
                <div className="grid gap-2.5">
                  {recentReviews.map((review) => (
                    <article className="rounded-xl border border-[#edf0ec] p-3" key={review.id}>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs text-[#34443b]">{review.reviewer_name}</strong>
                        <span className="rounded-full bg-[#fbf5e9] px-2 py-1 text-[10px] font-bold text-[#a47b31]">★ {review.rating.toLocaleString("fa-IR")}</span>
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
      )}
    </div>
  );
}
