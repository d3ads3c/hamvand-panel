import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icon";
import { Sidebar } from "@/components/sidebar";
import { getPanelUser } from "@/lib/panel-auth";
import { formatJalaliDate } from "@/lib/formatters";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f7f4]" />}>
      <AuthenticatedPanel>{children}</AuthenticatedPanel>
    </Suspense>
  );
}

async function AuthenticatedPanel({ children }: { children: ReactNode }) {
  const user = await getPanelUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-[#f4f7f4] md:grid md:grid-cols-[76px_minmax(0,1fr)] lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
      <Sidebar user={user} />
      <main className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center border-b border-[#e6ebe7]/90 bg-white/90 px-3 backdrop-blur-xl sm:h-[74px] sm:px-5 md:px-8">
          <button className="grid h-[42px] w-[42px] place-items-center rounded-xl border border-[#e8ede8] bg-white text-[#69766f] transition hover:bg-[#f7f9f7] md:hidden" aria-label="جست‌وجو">
            <Icon name="search" />
          </button>
          <label className="hidden h-[42px] w-[290px] items-center gap-2 rounded-xl border border-[#e8ede8] bg-[#f8faf8] px-3 text-[#97a29c] transition focus-within:border-[#a9c5b2] focus-within:bg-white md:flex">
            <Icon name="search" size={18} />
            <input className="w-full border-0 bg-transparent text-xs text-[#35463d] outline-0 placeholder:text-[#a2aaa5]" placeholder="جست‌وجو در پنل..." aria-label="جست‌وجو در پنل" />
          </label>
          <div className="mr-auto flex items-center gap-2.5">
            <button className="relative grid h-[42px] w-[42px] place-items-center rounded-xl border border-[#e8ede8] bg-white text-[#69766f] transition hover:bg-[#f7f9f7]" aria-label="اعلان‌ها">
              <Icon name="bell" />
              <span className="absolute right-[9px] top-2 h-[7px] w-[7px] rounded-full border-2 border-white bg-[#e68767]" />
            </button>
            <div className="hidden h-[42px] items-center gap-2 rounded-xl border border-[#e8ede8] bg-white px-[13px] text-xs text-[#69766f] sm:flex">
              <Icon name="calendar" size={18} />
              <span>{formatJalaliDate(new Date())}</span>
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
