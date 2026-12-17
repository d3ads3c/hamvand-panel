"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import type { PanelUser } from "@/lib/panel-auth";
import type { PanelPermission } from "@/lib/panel-permissions";
import { MANAGED_TABLES } from "@/lib/data-management";

type NavItem = {
  label: string;
  href: string;
  icon: IconName;
  permission: PanelPermission;
  superAdminOnly?: boolean;
  visibleToAllSignedIn?: boolean;
};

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

const overviewItems: NavItem[] = [
  { label: "داشبورد", href: "/", icon: "grid", permission: "dashboard" },
  { label: "گزارش کلی", href: "/reports", icon: "trend", permission: "dashboard", visibleToAllSignedIn: true },
];

export function Sidebar({ user }: { user: PanelUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");

  const groups: { label: string; items: NavItem[] }[] = [
    { label: "نمای کلی", items: overviewItems },
    {
      label: "محتوا و برنامه‌ها",
      items: MANAGED_TABLES.filter((table) => table.group === "content").map((table) => ({
        label: table.label,
        href: `/${table.route}`,
        icon: permissionIcons[table.permission],
        permission: table.permission,
      })),
    },
    {
      label: "مالی",
      items: [
        ...MANAGED_TABLES.filter((table) => table.group === "finance").map((table) => ({
          label: table.label,
          href: `/${table.route}`,
          icon: permissionIcons[table.permission],
          permission: table.permission,
        })),
        { label: "گزارش تراکنش‌ها", href: "/reports/transactions", icon: "trend", permission: "payments" },
      ],
    },
    {
      label: "اعضا و پشتیبانی",
      items: [
        ...MANAGED_TABLES.filter((table) => table.group === "members" || table.group === "supporters").map((table) => ({
          label: table.label,
          href: `/${table.route}`,
          icon: permissionIcons[table.permission],
          permission: table.permission,
        })),
      ],
    },
    {
      label: "مدیریت پنل",
      items: [
        { label: "کاربران پنل", href: "/settings/users", icon: "settings", permission: "settings", superAdminOnly: true },
      ],
    },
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

  function canSee(item: NavItem) {
    if (item.visibleToAllSignedIn) return true;
    if (item.superAdminOnly) return user.isSuperAdmin;
    return user.isSuperAdmin || user.permissions.includes(item.permission);
  }

  return (
    <aside className="fixed inset-x-0 bottom-0 z-20 h-16 border-t border-[#e5ebe6] bg-white/95 px-2 py-[7px] shadow-[0_-8px_24px_rgba(35,64,48,.04)] backdrop-blur-xl md:sticky md:inset-y-0 md:flex md:h-screen md:flex-col md:border-t-0 md:border-l md:px-[9px] md:py-[27px] md:shadow-none md:backdrop-blur-none lg:px-[12px] xl:px-[18px] xl:py-[27px]">
      <Link
        className="hidden h-[54px] items-center gap-[11px] border-b border-[#edf0ec] px-2.5 pb-[18px] no-underline md:flex md:justify-center lg:justify-start xl:flex"
        href="/"
      >
        <span className="relative grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-[#1f6548] shadow-[0_7px_16px_rgba(31,101,72,.16)]" aria-hidden="true">
          <span className="absolute h-[7px] w-[7px] -translate-x-[7px] rounded-full bg-white" />
          <span className="absolute h-[7px] w-[7px] translate-x-[7px] rounded-full bg-white" />
          <span className="absolute h-[7px] w-[7px] translate-y-[7px] rounded-full bg-white" />
        </span>
        <span className="hidden flex-col lg:flex">
          <strong className="text-lg leading-[1.1] text-[#1c2a23]">هم‌وند</strong>
          <span className="mt-1 text-[11px] text-[#929b95]">پنل مدیریت</span>
        </span>
      </Link>

      <nav className="flex w-full flex-row justify-start gap-[5px] overflow-x-auto md:mt-5 md:min-h-0 md:flex-1 md:flex-col md:justify-start md:gap-0 md:overflow-x-hidden md:overflow-y-auto" aria-label="ناوبری اصلی">
        {groups.map((group) => {
          const items = group.items.filter(canSee);
          if (items.length === 0) return null;
          return (
            <div className="contents md:mb-4 md:block" key={group.label}>
              <p className="hidden px-3 pb-2 text-[9px] font-bold text-[#a3ada7] lg:block">{group.label}</p>
              <div className="flex shrink-0 gap-[5px] md:flex-col">
                {items.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      aria-current={active ? "page" : undefined}
                      aria-label={item.label}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center gap-3 rounded-xl px-0 text-sm font-semibold no-underline transition md:w-full md:justify-start md:px-[13px] ${active ? "bg-[#286747] text-white shadow-[0_8px_18px_rgba(49,114,83,.16)]" : "text-[#718077] hover:bg-[#f1f6f2] hover:text-[#285d46]"}`}
                      href={item.href}
                      key={item.href}
                      title={item.label}
                    >
                      <Icon name={item.icon} size={21} />
                      <span className="hidden lg:inline">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="hidden shrink-0 md:mt-auto md:block">
        {logoutError && (
          <p className="mb-2 text-[10px] leading-4 text-[#b34e42]" role="alert">{logoutError}</p>
        )}
        <button
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border-0 bg-transparent px-0 text-sm font-semibold text-[#718077] transition hover:bg-[#f1f6f2] hover:text-[#285d46] md:px-[13px] lg:justify-start"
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
