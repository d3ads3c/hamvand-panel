"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";

const navItems: { label: string; href: string; icon: IconName }[] = [
  { label: "داشبورد", href: "/", icon: "grid" },
  { label: "کمپین‌ها", href: "/campains", icon: "campaign" },
  { label: "محصولات", href: "#", icon: "box" },
  { label: "سفارش‌ها", href: "#", icon: "order" },
  { label: "حمایت‌ها", href: "#", icon: "heart" },
  { label: "پرداخت‌ها", href: "#", icon: "wallet" },
  { label: "اعضا", href: "#", icon: "users" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-x-0 bottom-0 z-20 h-16 border-t border-[#e8ede8] bg-white px-2 py-[7px] md:sticky md:inset-y-0 md:h-screen md:border-t-0 md:border-l md:px-[9px] md:py-[27px] lg:px-[12px] xl:px-[18px] xl:py-[27px]">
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

      <nav className="flex w-full flex-row justify-around gap-[5px] md:mt-5 md:flex-col md:justify-start" aria-label="ناوبری اصلی">
        {navItems.map((item) => {
          const active =
            item.href !== "#" &&
            (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex h-12 w-12 items-center justify-center gap-3 rounded-[10px] px-0 text-sm font-semibold no-underline transition md:w-full md:justify-start md:px-[13px] ${active ? "bg-[#317253] text-white shadow-[0_8px_18px_rgba(49,114,83,.14)]" : "text-[#718077] hover:bg-[#f6f8f5] hover:text-[#285d46]"}`}
              href={item.href}
              key={item.label}
            >
              <Icon name={item.icon} size={21} />
              <span className="hidden md:inline">{item.label}</span>
              {item.label === "سفارش‌ها" && <b className="mr-auto hidden h-[22px] min-w-[25px] place-items-center rounded-[7px] bg-[#edf3ef] text-[11px] text-[#5b7064] md:grid">۱۲</b>}
            </Link>
          );
          })}
      </nav>

      <div className="hidden md:mt-auto md:block">
        <Link className="flex h-12 items-center justify-center gap-3 rounded-[10px] px-0 text-sm font-semibold text-[#718077] no-underline hover:bg-[#f6f8f5] hover:text-[#285d46] md:px-[13px] lg:justify-start" href="#">
          <Icon name="settings" size={21} />
          <span className="hidden lg:inline">تنظیمات</span>
        </Link>
        <div className="mt-2.5 flex h-[66px] items-center gap-2.5 border-t border-[#edf0ec] px-[7px] pt-2.5 text-[#87928b] lg:px-[7px]">
          <div className="grid h-[38px] w-[38px] flex-none place-items-center rounded-full bg-[#e1ebe5] text-xs font-extrabold text-[#477561]">ن ر</div>
          <div className="hidden min-w-0 flex-1 flex-col lg:flex">
            <strong className="text-[13px] text-[#34443b]">نگار رضایی</strong>
            <span className="mt-[3px] text-[10px] text-[#9aa49e]">مدیر مجموعه</span>
          </div>
          <span className="hidden lg:block"><Icon name="dots" size={20} /></span>
        </div>
      </div>
    </aside>
  );
}
