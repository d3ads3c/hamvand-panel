import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageTemplate from "@/components/pageTemplate";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import { MANAGED_TABLES } from "@/lib/data-management";

export default async function DatabasePage() {
  const user = await getPanelUser();
  if (!user) redirect("/login");

  const tables = MANAGED_TABLES.filter((table) => hasPanelPermission(user, table.permission));
  if (tables.length === 0) notFound();

  return (
    <PageTemplate title="مدیریت داده‌ها" desc="داده‌های کسب‌وکار را از پایگاه‌داده جست‌وجو و مدیریت کنید.">
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => (
          <Link
            className="group rounded-[13px] border border-[#e8ede8] bg-white p-5 no-underline shadow-[0_3px_15px_rgba(35,64,48,.025)] transition hover:border-[#a9c5b4] hover:shadow-[0_8px_24px_rgba(35,64,48,.07)]"
            href={`/database/${table.name}`}
            key={table.name}
          >
            <h2 className="m-0 text-sm font-bold text-[#34443b] group-hover:text-[#317253]">{table.label}</h2>
            <p className="mb-0 mt-2 text-[11px] leading-5 text-[#8a968e]">{table.description}</p>
            <span className="mt-4 inline-block text-[10px] font-bold text-[#4f8066]">مشاهده و مدیریت ←</span>
          </Link>
        ))}
      </div>
      {user.isSuperAdmin && (
        <p className="mt-5 text-[10px] leading-5 text-[#98a39d]">
          حساب‌ها و دسترسی کاربران پنل را از بخش{" "}
          <Link className="font-bold text-[#4f8066]" href="/settings/users">کاربران پنل</Link>
          {" "}مدیریت کنید. اطلاعات ورود و نشست‌ها برای حفاظت از حساب‌ها در ویرایشگر داده‌ها نمایش داده نمی‌شوند.
        </p>
      )}
    </PageTemplate>
  );
}
