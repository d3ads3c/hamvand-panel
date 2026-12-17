import Link from "next/link";
import { redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import { MANAGED_TABLES } from "@/lib/data-management";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import pool from "@/lib/db";

export default async function ReportsPage() {
  const user = await getPanelUser();
  if (!user) redirect("/login");

  const tables = MANAGED_TABLES.filter((table) =>
    hasPanelPermission(user, table.permission),
  );
  let reports: {
    name: string;
    label: string;
    description: string;
    total: number;
    href: string;
  }[];
  try {
    reports = await Promise.all(
      tables.map(async (table) => {
        const result = await pool.query<{ count: string }>(
          `SELECT count(*)::text AS count FROM "${table.name}"`,
        );
        return {
          name: table.name,
          label: table.label,
          description: table.description,
          total: Number(result.rows[0]?.count ?? 0),
          href: `/${table.route}`,
        };
      }),
    );
    if (user.isSuperAdmin) {
      const users = await pool.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM panel_users",
      );
      reports.push({
        name: "panel_users",
        label: "کاربران پنل",
        description: "حساب‌ها و سطح دسترسی کاربران پنل",
        total: Number(users.rows[0]?.count ?? 0),
        href: "/settings/users",
      });
    }
  } catch (error) {
    console.error("[Load panel reports]:", error);
    throw new Error("گزارش‌گیری از پایگاه‌داده انجام نشد.");
  }

  const recordTotal = reports.reduce((sum, report) => sum + report.total, 0);
  const maxCount = Math.max(1, ...reports.map((report) => report.total));

  return (
    <PageTemplate
      title="گزارش‌ها"
      desc="نمای کلی و تعداد رکوردهای بخش‌هایی که به آن‌ها دسترسی دارید."
    >
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article className="relative overflow-hidden rounded-2xl border border-[#dce9e0] bg-gradient-to-br from-[#eaf3ec] to-[#f8fbf8] p-5">
          <span aria-hidden="true" className="absolute -left-7 -top-8 h-28 w-28 rounded-full border-[18px] border-[#d8e9dc]/70" />
          <div className="relative">
            <p className="m-0 text-[11px] font-semibold text-[#718077]">مجموع رکوردهای قابل مشاهده</p>
            <strong className="mt-3 block text-3xl font-extrabold tracking-tight text-[#285d46]">{recordTotal.toLocaleString("fa-IR")}</strong>
            <span className="mt-1 block text-[10px] text-[#7d8982]">در {reports.length.toLocaleString("fa-IR")} بخش مدیریتی</span>
          </div>
        </article>
        <article className="rounded-2xl border border-[#e5ebe6] bg-white p-5 shadow-[0_6px_20px_rgba(35,64,48,.03)]">
          <p className="m-0 text-[11px] font-semibold text-[#718077]">بخش‌های در دسترس</p>
          <strong className="mt-3 block text-3xl font-extrabold tracking-tight text-[#34443b]">{reports.length.toLocaleString("fa-IR")}</strong>
          <span className="mt-1 block text-[10px] text-[#9aa49e]">بر اساس سطح دسترسی حساب شما</span>
        </article>
        {user.isSuperAdmin && (
          <article className="flex flex-col justify-between rounded-2xl border border-[#e5ebe6] bg-white p-5 shadow-[0_6px_20px_rgba(35,64,48,.03)]">
            <div>
              <p className="m-0 text-[11px] font-semibold text-[#718077]">خروجی کامل</p>
              <p className="mb-3 mt-2 text-[10px] leading-5 text-[#9aa49e]">
                دریافت همه رکوردهای مدیریتی در قالب یک فایل JSON.
              </p>
            </div>
            <Link
              className="flex h-11 items-center justify-center rounded-xl bg-[#286747] px-4 text-[11px] font-bold text-white no-underline transition hover:bg-[#20583c]"
              download
              href="/api/reports/export"
              prefetch={false}
            >
              دریافت گزارش کامل
            </Link>
          </article>
        )}
      </div>

      <section className="mt-5 rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_8px_28px_rgba(35,64,48,.04)] sm:p-5">
        <div className="mb-5">
          <h2 className="m-0 text-sm font-bold text-[#34443b]">گزارش بخش‌ها</h2>
          <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">برای مشاهده جزئیات، هر بخش را باز کنید.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {reports.map((report) => (
            <Link
              className="rounded-2xl border border-[#e9eeea] bg-[#fcfdfc] p-4 no-underline transition hover:border-[#c8d9ce] hover:bg-white hover:shadow-[0_8px_20px_rgba(35,64,48,.04)]"
              href={report.href}
              key={report.name}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="m-0 text-xs font-bold text-[#34443b]">{report.label}</h3>
                  <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">{report.description}</p>
                </div>
                <strong className="shrink-0 text-sm text-[#4f8066]">{report.total.toLocaleString("fa-IR")}</strong>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#edf2ee]">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#4d9166] to-[#85b795]"
                  style={{ width: `${Math.max(3, (report.total / maxCount) * 100)}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageTemplate>
  );
}
