"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PANEL_PERMISSIONS, type PanelPermission } from "@/lib/panel-permissions";
import { Icon } from "@/components/icon";

export type EditablePanelUser = {
  id: string;
  email: string;
  fullName: string;
  permissions: PanelPermission[];
  isActive: boolean;
};

export default function PanelUserForm({
  currentUserId,
  user,
}: {
  currentUserId: string;
  user?: EditablePanelUser;
}) {
  const router = useRouter();
  const editing = Boolean(user);
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<PanelPermission[]>(user?.permissions ?? []);
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selectedPermissions = PANEL_PERMISSIONS.filter(({ key }) =>
    permissions.includes(key),
  );

  function togglePermission(permission: PanelPermission) {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((value) => value !== permission)
        : [...current, permission],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        user ? `/api/panel-users/${user.id}` : "/api/panel-users",
        {
          method: user ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, email, password, permissions, isActive }),
        },
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "ذخیره کاربر انجام نشد.",
        );
        return;
      }
      if (user?.id === currentUserId && password) {
        router.replace("/login");
        router.refresh();
        return;
      }
      router.push("/settings/users");
      router.refresh();
    } catch {
      setError("ذخیره کاربر انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <form className="grid gap-5 rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_8px_28px_rgba(35,64,48,.045)] sm:p-6 lg:p-7" onSubmit={submit}>
        <div className="flex items-start gap-3 border-b border-[#edf0ec] pb-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf4ef] text-[#4f8066]">
            <Icon name="users" size={19} />
          </span>
          <div>
            <span className="text-[10px] font-bold text-[#769080]">تنظیمات دسترسی</span>
            <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">
              {editing ? "اطلاعات کاربر" : "اطلاعات کاربر جدید"}
            </h2>
            <p className="mb-0 mt-1 text-[10px] leading-5 text-[#98a39d]">
              مشخصات حساب و دسترسی بخش‌های موردنیاز را تعیین کنید.
            </p>
          </div>
        </div>
        <section className="rounded-2xl border border-[#e9eeea] bg-[#fcfdfc] p-4 sm:p-5">
          <div className="mb-4">
            <h3 className="m-0 text-xs font-extrabold text-[#34443b]">مشخصات حساب</h3>
            <p className="mb-0 mt-1 text-[10px] text-[#98a39d]">اطلاعات ورود و هویت کاربر پنل</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-[11px] font-bold text-[#526158]">
              نام و نام خانوادگی
              <input
                className="h-11 rounded-xl border border-[#e3eae5] bg-white px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#eaf2ec]"
                maxLength={120}
                minLength={2}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
            </label>
            <label className="grid gap-2 text-[11px] font-bold text-[#526158]">
              ایمیل ورود
              <input
                className="h-11 rounded-xl border border-[#e3eae5] bg-white px-3 text-left text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#eaf2ec]"
                dir="ltr"
                maxLength={254}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label className="grid gap-2 text-[11px] font-bold text-[#526158] sm:col-span-2">
              {editing ? "گذرواژه جدید (اختیاری)" : "گذرواژه"}
              <input
                autoComplete="new-password"
                className="h-11 rounded-xl border border-[#e3eae5] bg-white px-3 text-left text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#eaf2ec]"
                dir="ltr"
                maxLength={256}
                minLength={editing ? undefined : 12}
                onChange={(event) => setPassword(event.target.value)}
                required={!editing}
                type="password"
                value={password}
              />
              <span className="text-[10px] font-normal leading-5 text-[#98a39d]">حداقل ۱۲ نویسه؛ گذرواژه به‌صورت هش ذخیره می‌شود.</span>
            </label>
          </div>
        </section>
        <fieldset className="rounded-2xl border border-[#e9eeea] bg-[#fcfdfc] p-4 sm:p-5">
          <legend className="px-2 text-[11px] font-bold text-[#526158]">دسترسی به بخش‌ها</legend>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="m-0 text-[10px] text-[#98a39d]">بخش‌هایی را که این حساب می‌تواند مدیریت کند انتخاب کنید.</p>
            <span className="shrink-0 rounded-full bg-[#edf4ef] px-2.5 py-1 text-[9px] font-bold text-[#4f8066]">
              {selectedPermissions.length.toLocaleString("fa-IR")} انتخاب
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PANEL_PERMISSIONS.map(({ key, label }) => {
              const selected = permissions.includes(key);
              return (
                <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-[11px] transition ${selected ? "border-[#cfe0d3] bg-[#f2f8f3] text-[#3d7656]" : "border-transparent bg-white text-[#526158] hover:border-[#dce9e0]"}`} key={key}>
                  <input
                    checked={selected}
                    className="h-4 w-4 accent-[#317253]"
                    onChange={() => togglePermission(key)}
                    type="checkbox"
                  />
                  <span className="flex-1">{label}</span>
                  {selected && <Icon name="chevron" size={14} />}
                </label>
              );
            })}
          </div>
        </fieldset>
        {editing && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e5ebe6] bg-[#fbfcfb] px-4 py-3 text-[11px] text-[#526158]">
            <span>
              <strong className="block font-bold">وضعیت حساب</strong>
              <span className="mt-1 block text-[10px] text-[#98a39d]">{isActive ? "کاربر می‌تواند وارد پنل شود." : "ورود این کاربر به پنل غیرفعال است."}</span>
            </span>
            <input checked={isActive} className="peer sr-only" onChange={(event) => setIsActive(event.target.checked)} type="checkbox" />
            <span className="relative h-6 w-11 shrink-0 rounded-full bg-[#dce3dd] transition peer-checked:bg-[#4b8a63] after:absolute after:right-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:after:-translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#a9c5b2] peer-focus-visible:ring-offset-2" />
          </label>
        )}
        {error && (
          <p className="m-0 rounded-xl border border-[#f2ded9] bg-[#fff6f4] px-4 py-3 text-xs leading-5 text-[#b34e42]" role="alert">{error}</p>
        )}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#edf0ec] pt-4 sm:flex-row">
          <Link className="flex h-11 items-center justify-center rounded-xl border border-[#e5ebe6] bg-white px-5 text-xs font-semibold text-[#748078] no-underline transition hover:bg-[#f7f9f7] sm:h-10" href="/settings/users">انصراف</Link>
          <button className="h-11 rounded-xl bg-[#286747] px-6 text-xs font-bold text-white shadow-[0_4px_12px_rgba(40,103,71,.14)] transition hover:bg-[#20583c] disabled:cursor-not-allowed disabled:opacity-60 sm:h-10" disabled={saving} type="submit">
            {saving ? "در حال ذخیره..." : "ذخیره کاربر"}
          </button>
        </div>
      </form>

      <aside className="grid gap-3 xl:sticky xl:top-[94px]">
        <article className="overflow-hidden rounded-2xl border border-[#e5ebe6] bg-white shadow-[0_8px_28px_rgba(35,64,48,.04)]">
          <div className="bg-gradient-to-br from-[#286747] to-[#17452f] p-5 text-white">
            <span className="inline-flex rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[9px] font-semibold text-[#dcebe0]">پیش‌نمایش حساب</span>
            <div className="mt-5 flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-sm font-extrabold">
                {fullName.trim().slice(0, 2) || "؟"}
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-sm">{fullName.trim() || "نام کاربر"}</strong>
                <span className="mt-1 block truncate text-left text-[10px] text-[#c8ddd0]" dir="ltr">{email || "email@example.com"}</span>
              </div>
            </div>
            <span className={`mt-4 inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold ${isActive ? "bg-[#dff2e2] text-[#286747]" : "bg-white/10 text-white"}`}>
              {isActive ? "حساب فعال" : "حساب غیرفعال"}
            </span>
          </div>
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-[#718077]">دسترسی‌های انتخاب‌شده</span>
              <strong className="text-[10px] text-[#34443b]">{selectedPermissions.length.toLocaleString("fa-IR")} از {PANEL_PERMISSIONS.length.toLocaleString("fa-IR")}</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#edf2ee]">
              <div className="h-full rounded-full bg-gradient-to-l from-[#4d9166] to-[#85b795] transition-[width]" style={{ width: `${(selectedPermissions.length / PANEL_PERMISSIONS.length) * 100}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedPermissions.length > 0 ? selectedPermissions.map(({ key, label }) => (
                <span className="rounded-lg bg-[#f1f6f2] px-2 py-1 text-[9px] text-[#4f8066]" key={key}>{label}</span>
              )) : <span className="text-[10px] text-[#98a39d]">هنوز دسترسی‌ای انتخاب نشده است.</span>}
            </div>
          </div>
        </article>
        <div className="flex items-start gap-3 rounded-2xl border border-[#e5ebe6] bg-[#f8faf8] p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#4f8066]"><Icon name="settings" size={16} /></span>
          <p className="m-0 text-[10px] leading-5 text-[#718077]">سطح دسترسی را فقط به بخش‌های موردنیاز این کاربر محدود کنید.</p>
        </div>
      </aside>
    </div>
  );
}
