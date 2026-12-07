"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  PANEL_PERMISSIONS,
  type PanelPermission,
} from "@/lib/panel-permissions";
import { Icon } from "@/components/icon";

type PanelUser = {
  id: string;
  email: string;
  fullName: string;
  permissions: PanelPermission[];
  isActive: boolean;
  isSuperAdmin: boolean;
  createdAt: string;
};

type UserForm = {
  id: string | null;
  fullName: string;
  email: string;
  password: string;
  permissions: PanelPermission[];
  isActive: boolean;
};

const emptyForm: UserForm = {
  id: null,
  fullName: "",
  email: "",
  password: "",
  permissions: [],
  isActive: true,
};

async function readError(response: Response): Promise<string> {
  const result: unknown = await response.json();
  if (
    typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return "درخواست انجام نشد.";
}

export default function UsersManager({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<PanelUser[]>([]);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchUsers() {
      try {
        const response = await fetch("/api/panel-users", { cache: "no-store" });
        if (!response.ok) {
          const message = await readError(response);
          if (active) setError(message);
          return;
        }
        const result: { users: PanelUser[] } = await response.json();
        if (active) setUsers(result.users);
      } catch {
        if (active) setError("دریافت کاربران از سرور انجام نشد.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchUsers();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  function reloadUsers() {
    setLoading(true);
    setError("");
    setRefreshKey((current) => current + 1);
  }

  function startEdit(user: PanelUser) {
    setNotice("");
    setError("");
    setFormOpen(true);
    setForm({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      password: "",
      permissions: user.permissions,
      isActive: user.isActive,
    });
  }

  function closeForm() {
    setFormOpen(false);
    setForm(emptyForm);
    setError("");
  }

  function togglePermission(permission: PanelPermission) {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((value) => value !== permission)
        : [...current.permissions, permission],
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        form.id ? `/api/panel-users/${form.id}` : "/api/panel-users",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: form.fullName,
            email: form.email,
            password: form.password,
            permissions: form.permissions,
            isActive: form.isActive,
          }),
        },
      );
      if (!response.ok) {
        setError(await readError(response));
        return;
      }

      const updatingOwnPassword =
        form.id === currentUserId && form.password.length > 0;
      closeForm();
      if (updatingOwnPassword) {
        router.replace("/login");
        router.refresh();
        return;
      }
      setNotice(form.id ? "تغییرات کاربر ذخیره شد." : "کاربر جدید ساخته شد.");
      reloadUsers();
    } catch {
      setError("ذخیره کاربر انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="mt-6 overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
        <div className="flex min-h-[76px] flex-col items-stretch justify-between gap-3 border-b border-[#edf0ec] p-[14px] sm:flex-row sm:items-center">
          <div>
            <h2 className="m-0 text-sm font-bold text-[#34443b]">حساب‌های پنل</h2>
            <p className="mt-1 mb-0 text-[10px] text-[#9aa49e]">
              دسترسی هر حساب فقط به بخش‌های انتخاب‌شده محدود می‌شود.
            </p>
          </div>
          <button
            className="flex h-[42px] items-center justify-center gap-2 rounded-[9px] bg-[#317253] px-4 text-xs font-bold text-white"
            onClick={() => {
              setNotice("");
              setError("");
              setFormOpen(true);
              setForm(emptyForm);
            }}
            type="button"
          >
            <span className="text-lg leading-none">+</span>
            افزودن کاربر
          </button>
        </div>

        {notice && (
          <p className="m-0 border-b border-[#edf0ec] bg-[#f2f8f4] px-4 py-3 text-xs text-[#3d7958]" role="status">
            {notice}
          </p>
        )}
        {error && !form.id && (
          <p className="m-0 border-b border-[#edf0ec] bg-[#fff4f1] px-4 py-3 text-xs text-[#b34e42]" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid min-h-44 place-items-center text-xs text-[#98a39d]">
            در حال دریافت کاربران...
          </div>
        ) : users.length === 0 ? (
          <div className="grid min-h-44 place-items-center text-xs text-[#98a39d]">
            هنوز کاربری ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-right text-[11px] text-[#78857e]">
              <thead>
                <tr>
                  <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]">کاربر</th>
                  <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]">دسترسی‌ها</th>
                  <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]">وضعیت</th>
                  <th className="h-11 bg-[#fbfcfb] px-4 text-right text-[10px] font-medium text-[#a1aaa5]">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr className="border-b border-[#f0f2ef] last:border-b-0" key={user.id}>
                    <td className="px-4 py-4">
                      <strong className="block text-[11px] text-[#3f5046]">{user.fullName}</strong>
                      <span className="mt-1 block text-left text-[10px] text-[#98a39d]" dir="ltr">{user.email}</span>
                      {user.isSuperAdmin && (
                        <span className="mt-2 inline-flex rounded-[6px] bg-[#edf4ef] px-2 py-1 text-[9px] font-bold text-[#4f8066]">
                          مدیر اصلی
                        </span>
                      )}
                    </td>
                    <td className="max-w-[360px] px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {PANEL_PERMISSIONS.filter(({ key }) => user.permissions.includes(key)).map(({ key, label }) => (
                          <span className="rounded-[6px] bg-[#f3f6f3] px-2 py-1 text-[9px] text-[#637369]" key={key}>
                            {label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-[7px] px-2 py-1 text-[9px] font-bold ${user.isActive ? "bg-[#edf6f1] text-[#4e8669]" : "bg-[#fff1ef] text-[#b34e42]"}`}>
                        <i className={`h-[5px] w-[5px] rounded-full ${user.isActive ? "bg-[#65a884]" : "bg-[#d77667]"}`} />
                        {user.isActive ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        className="flex items-center gap-1.5 rounded-[7px] border border-[#e8ede8] bg-white px-2.5 py-2 text-[10px] font-semibold text-[#5b7064] hover:bg-[#f6f8f5] disabled:cursor-not-allowed disabled:opacity-45"
                        disabled={user.isSuperAdmin && user.id !== currentUserId}
                        onClick={() => startEdit(user)}
                        type="button"
                      >
                        <Icon name="settings" size={14} />
                        ویرایش
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen ? (
        <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-[#15251d]/40 p-3 sm:p-6">
          <section
            aria-labelledby="panel-user-form-title"
            aria-modal="true"
            className="my-auto w-full max-w-[600px] rounded-[14px] border border-[#e8ede8] bg-white shadow-[0_20px_60px_rgba(18,37,27,.2)]"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-[#edf0ec] px-5 py-4">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#34443b]" id="panel-user-form-title">
                  {form.id ? "ویرایش کاربر" : "افزودن کاربر"}
                </h2>
                <p className="mt-1 mb-0 text-[10px] text-[#9aa49e]">مشخصات ورود و سطح دسترسی را تعیین کنید.</p>
              </div>
              <button
                aria-label="بستن فرم"
                className="grid h-8 w-8 place-items-center rounded-[7px] text-lg text-[#87938c] hover:bg-[#f3f6f3]"
                onClick={closeForm}
                type="button"
              >
                ×
              </button>
            </div>

            <form className="grid gap-4 p-5" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                  نام و نام خانوادگی
                  <input
                    className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
                    maxLength={120}
                    onChange={(event) => setForm((value) => ({ ...value, fullName: event.target.value }))}
                    required
                    value={form.fullName}
                  />
                </label>
                <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                  ایمیل ورود
                  <input
                    className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
                    dir="ltr"
                    maxLength={254}
                    onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))}
                    required
                    type="email"
                    value={form.email}
                  />
                </label>
              </div>
              <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                {form.id ? "گذرواژه جدید (اختیاری)" : "گذرواژه"}
                <input
                  autoComplete="new-password"
                  className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
                  dir="ltr"
                  maxLength={256}
                  minLength={form.id ? undefined : 12}
                  onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))}
                  required={!form.id}
                  type="password"
                  value={form.password}
                />
                <span className="text-[9px] font-normal text-[#9aa49e]">
                  حداقل ۱۲ نویسه. گذرواژه در پایگاه‌داده به‌صورت هش ذخیره می‌شود.
                </span>
              </label>

              <fieldset className="rounded-[9px] border border-[#edf0ec] p-3">
                <legend className="px-1 text-[11px] font-bold text-[#657269]">دسترسی به بخش‌ها</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PANEL_PERMISSIONS.map(({ key, label }) => (
                    <label className="flex cursor-pointer items-center gap-2 rounded-[7px] px-2 py-2 text-[11px] text-[#526158] hover:bg-[#f7f9f7]" key={key}>
                      <input
                        checked={form.permissions.includes(key)}
                        className="h-4 w-4 accent-[#317253]"
                        onChange={() => togglePermission(key)}
                        type="checkbox"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {form.id && (
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#526158]">
                  <input
                    checked={form.isActive}
                    className="h-4 w-4 accent-[#317253]"
                    onChange={(event) => setForm((value) => ({ ...value, isActive: event.target.checked }))}
                    type="checkbox"
                  />
                  حساب فعال باشد
                </label>
              )}
              {error && (
                <p className="m-0 rounded-[8px] bg-[#fff1ef] px-3 py-2.5 text-xs leading-5 text-[#b34e42]" role="alert">{error}</p>
              )}
              <div className="flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
                <button
                  className="h-10 rounded-[8px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#748078]"
                  onClick={closeForm}
                  type="button"
                >
                  انصراف
                </button>
                <button
                  className="h-10 rounded-[8px] bg-[#317253] px-5 text-xs font-bold text-white disabled:opacity-60"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "در حال ذخیره..." : "ذخیره کاربر"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
