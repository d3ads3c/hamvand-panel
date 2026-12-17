"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PANEL_PERMISSIONS, type PanelPermission } from "@/lib/panel-permissions";

type PanelUser = {
  id: string;
  email: string;
  fullName: string;
  permissions: PanelPermission[];
  isActive: boolean;
  isSuperAdmin: boolean;
};

export default function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<PanelUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadUsers() {
      try {
        const response = await fetch("/api/panel-users", { cache: "no-store" });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "دریافت کاربران انجام نشد.";
          if (active) setError(message);
          return;
        }
        if (
          typeof result === "object" &&
          result !== null &&
          "users" in result &&
          Array.isArray(result.users) &&
          active
        ) {
          setUsers(result.users as PanelUser[]);
        }
      } catch {
        if (active) setError("دریافت کاربران از سرور انجام نشد.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadUsers();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-[#e5ebe6] bg-white shadow-[0_8px_28px_rgba(35,64,48,.045)]">
      <div className="flex flex-col gap-3 border-b border-[#edf0ec] bg-[#fcfdfc] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="m-0 text-sm font-extrabold text-[#34443b]">حساب‌های پنل</h2>
          <p className="mb-0 mt-1 text-[10px] text-[#9aa49e]">دسترسی هر حساب فقط به بخش‌های انتخاب‌شده محدود می‌شود.</p>
        </div>
        <Link
          className="flex h-11 items-center justify-center rounded-xl bg-[#286747] px-4 text-xs font-bold text-white no-underline transition hover:bg-[#20583c]"
          href="/settings/users/new"
        >
          + افزودن کاربر
        </Link>
      </div>
      {error && (
        <p className="m-4 rounded-xl border border-[#f2ded9] bg-[#fff6f4] px-4 py-3 text-xs leading-5 text-[#b34e42] sm:mx-5" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && users.length > 0 && (
        <div className="grid gap-2 border-b border-[#edf0ec] p-4 sm:grid-cols-3 sm:p-5">
          {[
            { label: "کل کاربران", value: users.length, tone: "text-[#34443b]" },
            { label: "حساب‌های فعال", value: users.filter((user) => user.isActive).length, tone: "text-[#3d7656]" },
            { label: "مدیران اصلی", value: users.filter((user) => user.isSuperAdmin).length, tone: "text-[#8b6a2d]" },
          ].map((item) => (
            <div className="rounded-xl border border-[#edf0ec] bg-[#fcfdfc] px-4 py-3" key={item.label}>
              <span className="block text-[10px] font-medium text-[#98a39d]">{item.label}</span>
              <strong className={`mt-1 block text-lg font-extrabold ${item.tone}`}>{item.value.toLocaleString("fa-IR")}</strong>
            </div>
          ))}
        </div>
      )}
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <div className="flex items-center gap-3 text-xs text-[#87928b]">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#dce8df] border-t-[#4f8066]" />
            در حال دریافت کاربران...
          </div>
        </div>
      ) : users.length === 0 && !error ? (
        <div className="grid min-h-56 place-items-center px-4 text-center">
          <div>
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#edf4ef] text-[#5b896d]">
              <span className="text-xl" aria-hidden="true">+</span>
            </span>
            <p className="mb-0 mt-3 text-xs font-bold text-[#526158]">هنوز کاربری ثبت نشده است.</p>
            <p className="mb-0 mt-1 text-[10px] text-[#98a39d]">با افزودن کاربر، دسترسی‌های پنل را مدیریت کنید.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
          {users.map((user) => (
            <article className="rounded-2xl border border-[#e9eeea] bg-white p-4 transition hover:border-[#c8d9ce] hover:shadow-[0_8px_20px_rgba(35,64,48,.045)]" key={user.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="m-0 truncate text-xs font-bold text-[#34443b]">{user.fullName}</h3>
                  <p className="mb-0 mt-1 truncate text-left text-[10px] text-[#9aa49e]" dir="ltr">{user.email}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold ${user.isActive ? "bg-[#edf4ef] text-[#4f8066]" : "bg-[#fff1ef] text-[#b34e42]"}`}>
                  {user.isActive ? "فعال" : "غیرفعال"}
                </span>
              </div>
              {user.isSuperAdmin && (
                <span className="mt-3 inline-flex rounded-[6px] bg-[#edf4ef] px-2 py-1 text-[9px] font-bold text-[#4f8066]">مدیر اصلی</span>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {PANEL_PERMISSIONS.filter(({ key }) => user.permissions.includes(key)).map(({ key, label }) => (
                  <span className="rounded-[6px] bg-[#f0f3f0] px-2 py-1 text-[9px] text-[#637369]" key={key}>{label}</span>
                ))}
              </div>
              <div className="mt-4 flex justify-end border-t border-[#edf0ec] pt-3">
                <Link
                  aria-disabled={user.isSuperAdmin && user.id !== currentUserId}
                  className={`rounded-lg border border-[#e5ebe6] bg-white px-3 py-2 text-[10px] font-semibold text-[#5b7064] no-underline transition ${user.isSuperAdmin && user.id !== currentUserId ? "pointer-events-none opacity-45" : "hover:bg-[#f6f8f5]"}`}
                  href={`/settings/users/${user.id}/edit`}
                >
                  ویرایش کاربر
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
