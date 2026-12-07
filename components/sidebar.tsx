"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import type { PanelUser } from "@/lib/panel-auth";
import type { PanelPermission } from "@/lib/panel-permissions";
import { MANAGED_TABLES } from "@/lib/data-management";

const baseNavItems: {
  label: string;
  href: string;
  icon: IconName;
  permission: PanelPermission;
  superAdminOnly?: boolean;
}[] = [
  { label: "داشبورد", href: "/", icon: "grid", permission: "dashboard" },
  { label: "مدیریت داده‌ها", href: "/database", icon: "campaign", permission: "campaigns" },
  { label: "کاربران", href: "/settings/users", icon: "settings", permission: "settings", superAdminOnly: true },
];

const permissionIcons: Record<PanelPermission, IconName> = {
  dashboard: "grid",
  campaigns: "campaign",
  products: "box",
  orders: "order",
  supporters: "heart",
  payments: "wallet",
  members: "users",
  settings: "settings",
};

export function Sidebar({ user }: { user: PanelUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");
  const navItems: (typeof baseNavItems)[number][] = [
    ...baseNavItems.slice(0, 2),
    ...MANAGED_TABLES.map((table) => ({
      label: table.label,
      href: `/database/${table.name}`,
      icon: permissionIcons[table.permission],
      permission: table.permission,
    })),
    ...baseNavItems.slice(2),
  ];

  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setLogoutError("خروج انجام نشد. دوباره تلاش کنید.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("ارتباط با سرور برقرار نشد.");
    }
  }

  return (
    <aside className="fixed inset-x-0 bottom-0 z-20 h-16 border-t border-[#e8ede8] bg-white px-2 py-[7px] md:sticky md:inset-y-0 md:flex md:h-screen md:flex-col md:border-t-0 md:border-l md:px-[9px] md:py-[27px] lg:px-[12px] xl:px-[18px] xl:py-[27px]">
      <div className="hidden h-[54px] items-center gap-[11px] border-b border-[#edf0ec] px-2.5 pb-[18px] md:flex md:justify-center lg:justify-start xl:flex">
        <div className="relative grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-[#1f6548] shadow-[0_7px_16px_rgba(31,101,72,.16)]" aria-hidden="true">
          <span className="absolute h-[7px] w-[7px] -translate-x-[7px] rounded-full bg-white" />
          <span className="absolute h-[7px] w-[7px] translate-x-[7px] rounded-full bg-white" />
          <span className="absolute h-[7px] w-[7px] translate-y-[7px] rounded-full bg-white" />
        </div>
        <div className="hidden flex-col lg:flex">
          <strong className="text-lg leading-[1.1] text-[#1c2a23]">هم‌وند</strong>
          <span className="mt-1 text-[11px] text-[#929b95]">پنل مدیریت</span>
        </div>
      </div>

      <nav className="flex w-full flex-row justify-start gap-[5px] overflow-x-auto md:mt-5 md:min-h-0 md:flex-1 md:flex-col md:justify-start md:overflow-x-hidden md:overflow-y-auto" aria-label="ناوبری اصلی">
        {navItems.filter((item) => item.superAdminOnly
          ? user.isSuperAdmin
          : user.isSuperAdmin || user.permissions.includes(item.permission)).map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                (item.href !== "/database" && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              className={`flex h-12 w-12 shrink-0 items-center justify-center gap-3 rounded-[10px] px-0 text-sm font-semibold no-underline transition md:w-full md:justify-start md:px-[13px] ${active ? "bg-[#317253] text-white shadow-[0_8px_18px_rgba(49,114,83,.14)]" : "text-[#718077] hover:bg-[#f6f8f5] hover:text-[#285d46]"}`}
              href={item.href}
              key={item.label}
              title={item.label}
            >
              <Icon name={item.icon} size={21} />
              <span className="hidden lg:inline">{item.label}</span>
              {item.label === "سفارش‌ها" && <b className="mr-auto hidden h-[22px] min-w-[25px] place-items-center rounded-[7px] bg-[#edf3ef] text-[11px] text-[#5b7064] md:grid">۱۲</b>}
            </Link>
          );
        })}
      </nav>

      <div className="hidden shrink-0 md:mt-auto md:block">
        {logoutError && (
          <p className="mb-2 text-[10px] leading-4 text-[#b34e42]" role="alert">
            {logoutError}
          </p>
        )}
        <button
          className="flex h-12 w-full items-center justify-center gap-3 rounded-[10px] border-0 bg-transparent px-0 text-sm font-semibold text-[#718077] hover:bg-[#f6f8f5] hover:text-[#285d46] md:px-[13px] lg:justify-start"
          onClick={() => void logout()}
          type="button"
        >
          <Icon name="arrow" size={19} />
          <span className="hidden lg:inline">خروج از پنل</span>
        </button>
        <div className="mt-2.5 flex h-[66px] items-center gap-2.5 border-t border-[#edf0ec] px-[7px] pt-2.5 text-[#87928b] lg:px-[7px]">
          <div className="grid h-[38px] w-[38px] flex-none place-items-center rounded-full bg-[#e1ebe5] text-xs font-extrabold text-[#477561]">{user.fullName.slice(0, 2)}</div>
          <div className="hidden min-w-0 flex-1 flex-col lg:flex">
            <strong className="truncate text-[13px] text-[#34443b]">{user.fullName}</strong>
            <span className="mt-[3px] text-[10px] text-[#9aa49e]">{user.isSuperAdmin ? "مدیر اصلی" : "کاربر پنل"}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
