"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PANEL_PERMISSIONS, type PanelPermission } from "@/lib/panel-permissions";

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
    <form className="mt-6 grid gap-5 rounded-[14px] border border-[#e8ede8] bg-white p-4 shadow-[0_3px_15px_rgba(35,64,48,.025)] sm:p-6" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
          نام و نام خانوادگی
          <input
            className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
            maxLength={120}
            minLength={2}
            onChange={(event) => setFullName(event.target.value)}
            required
            value={fullName}
          />
        </label>
        <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
          ایمیل ورود
          <input
            className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
            dir="ltr"
            maxLength={254}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="grid gap-2 text-[11px] font-bold text-[#657269] sm:col-span-2">
          {editing ? "گذرواژه جدید (اختیاری)" : "گذرواژه"}
          <input
            autoComplete="new-password"
            className="h-10 rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]"
            dir="ltr"
            maxLength={256}
            minLength={editing ? undefined : 12}
            onChange={(event) => setPassword(event.target.value)}
            required={!editing}
            type="password"
            value={password}
          />
          <span className="text-[9px] font-normal text-[#9aa49e]">حداقل ۱۲ نویسه؛ گذرواژه به‌صورت هش ذخیره می‌شود.</span>
        </label>
      </div>
      <fieldset className="rounded-[9px] border border-[#edf0ec] p-3">
        <legend className="px-1 text-[11px] font-bold text-[#657269]">دسترسی به بخش‌ها</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PANEL_PERMISSIONS.map(({ key, label }) => (
            <label className="flex cursor-pointer items-center gap-2 rounded-[7px] px-2 py-2 text-[11px] text-[#526158] hover:bg-[#f7f9f7]" key={key}>
              <input
                checked={permissions.includes(key)}
                className="h-4 w-4 accent-[#317253]"
                onChange={() => togglePermission(key)}
                type="checkbox"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {editing && (
        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#526158]">
          <input
            checked={isActive}
            className="h-4 w-4 accent-[#317253]"
            onChange={(event) => setIsActive(event.target.checked)}
            type="checkbox"
          />
          حساب فعال باشد
        </label>
      )}
      {error && (
        <p className="m-0 rounded-[8px] bg-[#fff1ef] px-3 py-2.5 text-xs leading-5 text-[#b34e42]" role="alert">{error}</p>
      )}
      <div className="flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
        <Link className="flex h-10 items-center rounded-[8px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#748078] no-underline" href="/settings/users">انصراف</Link>
        <button className="h-10 rounded-[8px] bg-[#317253] px-5 text-xs font-bold text-white disabled:opacity-60" disabled={saving} type="submit">
          {saving ? "در حال ذخیره..." : "ذخیره کاربر"}
        </button>
      </div>
    </form>
  );
}
