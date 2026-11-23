"use client";

import Link from "next/link";
import { useState } from "react";
import PageTemplate from "@/components/pageTemplate";
import { Icon } from "@/components/icon";
import { JalaliDatePicker } from "@/components/jalali-date-picker";

export default function NewCampaignPage() {
  const [category, setCategory] = useState("آموزشی");
  const [goal, setGoal] = useState("");
  const [published, setPublished] = useState(false);
  const [startDate, setStartDate] = useState("1405/06/20");
  const [endDate, setEndDate] = useState("1405/09/20");

  return (
    <PageTemplate title="کمپین جدید" desc="ایجاد و تنظیم اطلاعات کمپین جمع‌آوری کمک">
      <form className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <section className="rounded-[13px] border border-[#e8ede8] bg-white">
            <div className="border-b border-[#edf0ec] px-5 py-4">
              <h2 className="text-sm font-bold text-[#34443b]">اطلاعات اصلی</h2>
              <p className="mt-1 text-[10px] text-[#9aa49e]">اطلاعات کلی کمپین را وارد کنید</p>
            </div>
            <div className="grid gap-5 p-5">
              <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                نام کمپین
                <input
                  className="h-11 rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#edf4ef]"
                  placeholder="مثلاً: ساخت مدرسه روستایی"
                />
              </label>

              <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                توضیحات کمپین
                <textarea
                  className="min-h-36 resize-y rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 py-3 text-xs font-normal leading-6 text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#edf4ef]"
                  placeholder="توضیح مختصری درباره هدف کمپین، مخاطب و استفاده از کمک‌ها بنویسید..."
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                  دسته‌بندی
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="h-11 rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f]"
                  >
                    <option>آموزشی</option>
                    <option>بهداشت و درمان</option>
                    <option>کمک معیشتی</option>
                    <option>محیط زیست</option>
                    <option>سایر</option>
                  </select>
                </label>

                <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
                  دستگاه اجرا
                  <input
                    className="h-11 rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f]"
                    placeholder="نام جمعیت یا موسسه"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-[13px] border border-[#e8ede8] bg-white">
            <div className="border-b border-[#edf0ec] px-5 py-4">
              <h2 className="text-sm font-bold text-[#34443b]">هدف مالی و زمان‌بندی</h2>
              <p className="mt-1 text-[10px] text-[#9aa49e]">مبلغ و بازه زمانی جمع‌آوری کمک را تعیین کنید</p>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              <label className="grid gap-2 text-[11px] font-bold text-[#657269] sm:col-span-1">
                مبلغ هدف
                <div className="flex h-11 items-center rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] focus-within:border-[#8fb39f]">
                  <input
                    value={goal}
                    onChange={(event) => setGoal(event.target.value)}
                    type="number"
                    className="min-w-0 flex-1 border-0 bg-transparent px-3 text-xs font-normal text-[#35463d] outline-none"
                    placeholder="۰"
                  />
                  <span className="border-r border-[#edf0ec] px-3 text-[10px] font-normal text-[#9aa49e]">تومان</span>
                </div>
              </label>
              <JalaliDatePicker value={startDate} onChange={setStartDate} label="تاریخ شروع" placeholder="انتخاب تاریخ" />
              <JalaliDatePicker value={endDate} onChange={setEndDate} label="تاریخ پایان" placeholder="انتخاب تاریخ" />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white">
            <div className="border-b border-[#edf0ec] px-5 py-4">
              <h2 className="text-sm font-bold text-[#34443b]">تصویر کمپین</h2>
            </div>
            <div className="p-4">
              <label className="grid min-h-44 cursor-pointer place-items-center rounded-[10px] border border-dashed border-[#bfcac3] bg-[#fafbfa] text-center transition hover:border-[#75a087] hover:bg-[#f6f9f7]">
                <input type="file" accept="image/*" className="hidden" />
                <span className="grid place-items-center gap-2 text-[10px] text-[#8d9992]">
                  <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-[#edf4ef] text-[#4f8066]">
                    <Icon name="campaign" size={20} />
                  </span>
                  انتخاب تصویر
                  <small className="text-[9px] font-normal text-[#adb5b0]">PNG یا JPG، حداکثر ۵ مگابایت</small>
                </span>
              </label>
            </div>
          </section>

          <section className="overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white">
            <div className="px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#34443b]">انتشار کمپین</h2>
                  <p className="mt-1 text-[10px] text-[#9aa49e]">کمپین پس از تأیید منتشر شود</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={published}
                  onClick={() => setPublished((current) => !current)}
                  className={`relative h-6 w-11 rounded-full transition ${published ? "bg-[#317253]" : "bg-[#dfe6e1]"}`}
                >
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${published ? "right-1" : "left-1"}`} />
                </button>
              </div>
            </div>
          </section>

          <div className="flex gap-2">
            <button type="submit" className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[9px] bg-[#317253] text-xs font-bold text-white shadow-[0_8px_18px_rgba(49,114,83,.12)]">
              ذخیره کمپین
            </button>
            <Link href="/campains" className="flex h-11 items-center justify-center rounded-[9px] border border-[#e5ebe6] bg-white px-5 text-xs font-bold text-[#748078]">
              انصراف
            </Link>
          </div>
        </aside>
      </form>
    </PageTemplate>
  );
}
