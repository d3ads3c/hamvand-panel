import { ReactNode } from "react";
import { Icon } from "@/components/icon";

export default function PageTemplate({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-[1500px] px-3 py-5 pb-24 sm:px-5 md:py-8 md:pb-10 xl:px-8">
      <header className="mb-6 flex items-center justify-between gap-4 border-b border-[#e4eae5] pb-5 sm:mb-7 sm:pb-6">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold text-[#769080]">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-[#e7f0e9] text-[#3d7656]">
              <Icon name="grid" size={14} />
            </span>
            مدیریت هم‌وند
          </div>
          <h1 className="m-0 truncate text-2xl font-extrabold leading-tight text-[#25352c] sm:text-[28px]">{title}</h1>
          <p className="mb-0 mt-2 text-xs leading-6 text-[#7d8982] sm:text-sm">{desc}</p>
        </div>
      </header>
      <div>{children}</div>
    </section>
  );
}
