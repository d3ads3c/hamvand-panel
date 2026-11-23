"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import PageTemplate from "@/components/pageTemplate";
import { Icon } from "@/components/icon";

const campaigns = [
  {
    id: "۱۲۵۴",
    name: "ساخت مدرسه روستایی",
    owner: "جمعیت امیدآفرین",
    raised: "۸۶٬۴۰۰٬۰۰۰",
    goal: "۱۲۰٬۰۰۰٬۰۰۰",
    progress: 72,
    supporters: "۸۳۶",
    status: "فعال",
    statusKey: "active",
    date: "۱۴۰۳/۰۶/۱۲",
    color: "green",
  },
  {
    id: "۱۲۴۹",
    name: "آموزش کودکان کم‌برخوردار",
    owner: "نگاه آفرینان",
    raised: "۴۲٬۸۰۰٬۰۰۰",
    goal: "۸۰٬۰۰۰٬۰۰۰",
    progress: 54,
    supporters: "۴۹۲",
    status: "فعال",
    statusKey: "active",
    date: "۱۴۰۳/۰۶/۰۸",
    color: "blue",
  },
  {
    id: "۱۲۴۳",
    name: "تجهیز خانه بهداشت",
    owner: "جمعیت مهر",
    raised: "۳۱٬۵۰۰٬۰۰۰",
    goal: "۴۵٬۰۰۰٬۰۰۰",
    progress: 70,
    supporters: "۳۱۸",
    status: "در حال بررسی",
    statusKey: "review",
    date: "۱۴۰۳/۰۵/۲۹",
    color: "orange",
  },
  {
    id: "۱۲۳۸",
    name: "کتابخانه سیار",
    owner: "انجمن دانش و امید",
    raised: "۱۸٬۲۰۰٬۰۰۰",
    goal: "۳۰٬۰۰۰٬۰۰۰",
    progress: 61,
    supporters: "۲۷۱",
    status: "فعال",
    statusKey: "active",
    date: "۱۴۰۳/۰۵/۲۴",
    color: "purple",
  },
  {
    id: "۱۲۲۷",
    name: "پشتیبانی مادران",
    owner: "موسسه مهرآفرین",
    raised: "۲۷٬۰۰۰٬۰۰۰",
    goal: "۲۷٬۰۰۰٬۰۰۰",
    progress: 100,
    supporters: "۶۰۵",
    status: "تکمیل‌شده",
    statusKey: "complete",
    date: "۱۴۰۳/۰۵/۱۷",
    color: "pink",
  },
  {
    id: "۱۲۱۹",
    name: "کمک به درمان کودکان",
    owner: "کانون نیکوکاری",
    raised: "۹٬۸۰۰٬۰۰۰",
    goal: "۳۵٬۰۰۰٬۰۰۰",
    progress: 28,
    supporters: "۱۴۴",
    status: "پیش‌نویس",
    statusKey: "draft",
    date: "۱۴۰۳/۰۵/۰۹",
    color: "gray",
  },
];

export default function CampainsPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("همه وضعیت‌ها");
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(
    () =>
      campaigns.filter((campaign) => {
        const matchesQuery =
          `${campaign.name} ${campaign.owner} ${campaign.id}`.includes(query);
        const matchesStatus =
          status === "همه وضعیت‌ها" || campaign.status === status;
        return matchesQuery && matchesStatus;
      }),
    [query, status],
  );

  const allSelected =
    filtered.length > 0 &&
    filtered.every((campaign) => selected.includes(campaign.id));

  function toggleAll() {
    if (allSelected) {
      setSelected((current) =>
        current.filter(
          (id) => !filtered.some((campaign) => campaign.id === id),
        ),
      );
    } else {
      setSelected((current) => [
        ...new Set([...current, ...filtered.map((campaign) => campaign.id)]),
      ]);
    }
  }

  return (
    <PageTemplate title="کمپین ها" desc="مدیریت کمپین ها">
      <section className="mt-6 overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
        <div className="flex min-h-[76px] flex-col items-stretch justify-between gap-3 border-b border-[#edf0ec] p-[14px] sm:flex-row sm:items-center">
          <label className="flex h-[42px] w-full items-center gap-2 rounded-[9px] border border-[#edf0ec] bg-[#fafbfa] px-3 text-[#97a29c] sm:w-[290px]">
            <Icon name="search" size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجو در کمپین‌ها..."
              aria-label="جست‌وجو در کمپین‌ها"
              className="w-full border-0 bg-transparent text-xs text-[#35463d] outline-0 placeholder:text-[#a2aaa5]"
            />
          </label>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <select
              className="h-[42px] min-w-0 flex-1 rounded-[9px] border border-[#edf0ec] bg-white px-3 text-[11px] text-[#718077] outline-none sm:min-w-[142px] sm:flex-none"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="فیلتر وضعیت کمپین"
            >
              <option>همه وضعیت‌ها</option>
              <option>فعال</option>
              <option>در حال بررسی</option>
              <option>تکمیل‌شده</option>
              <option>پیش‌نویس</option>
            </select>
            <Link
              href="/campains/new"
              className="flex h-[42px] items-center gap-3 rounded-[10px] bg-[#317253] py-0 pr-2 pl-[17px] text-xs font-bold text-white shadow-[0_8px_18px_rgba(49,114,83,.14)]"
            >
              <span className="hidden sm:inline">کمپین جدید</span>
              <span className="grid h-[30px] w-[30px] place-items-center rounded-[8px] bg-white/[0.14] text-[21px] font-light leading-none">
                +
              </span>
            </Link>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex h-12 items-center gap-4 border-b border-[#edf0ec] bg-[#f4f8f5] px-[18px] text-[11px] text-[#4f8066]">
            <strong>
              {selected.length.toLocaleString("fa-IR")} مورد انتخاب‌شده
            </strong>
            <button
              className="border-0 bg-transparent text-[10px] text-[#7d8b83]"
              onClick={() => setSelected([])}
            >
              لغو انتخاب
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-245 border-collapse text-right text-[11px] text-[#78857e]">
            <thead>
              <tr>
                <th className="h-11.5 bg-[#fbfcfb] px-3.5 pr-4.5 pl-2 text-right text-[10px] font-medium text-[#a1aaa5]">
                  <input
                    className="h-[15px] w-[15px] cursor-pointer accent-[#317253]"
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="انتخاب همه کمپین‌ها"
                  />
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  نام کمپین
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  دستگاه اجرا
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  پیشرفت جمع‌آوری
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  حامیان
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  وضعیت
                </th>
                <th className="h-[46px] bg-[#fbfcfb] px-[14px] text-right text-[10px] font-medium text-[#a1aaa5]">
                  تاریخ شروع
                </th>
                <th aria-label="گزینه‌ها" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((campaign) => (
                <tr
                  className="border-b border-[#f0f2ef] transition-colors hover:bg-[#fbfcfb]"
                  key={campaign.id}
                >
                  <td className="h-[68px] px-[14px] pr-[18px] pl-2 text-center">
                    <input
                      className="h-[15px] w-[15px] cursor-pointer accent-[#317253]"
                      type="checkbox"
                      checked={selected.includes(campaign.id)}
                      onChange={() =>
                        setSelected((current) =>
                          current.includes(campaign.id)
                            ? current.filter((id) => id !== campaign.id)
                            : [...current, campaign.id],
                        )
                      }
                      aria-label={`انتخاب ${campaign.name}`}
                    />
                  </td>
                  <td className="h-[68px] px-[14px]">
                    <div className="flex min-w-[200px] items-center gap-2.5">
                      <span
                        className={`grid h-[38px] w-[38px] flex-none place-items-center rounded-[10px] ${
                          {
                            green: "bg-[#edf4ef] text-[#4f8066]",
                            blue: "bg-[#edf3f7] text-[#64809a]",
                            orange: "bg-[#fff4e9] text-[#bd8961]",
                            purple: "bg-[#f2eff8] text-[#81719d]",
                            pink: "bg-[#f7eff2] text-[#a87586]",
                            gray: "bg-[#f0f2f1] text-[#7d8982]",
                          }[campaign.color]
                        }`}
                      >
                        <Icon name="campaign" size={18} />
                      </span>
                      <div className="flex flex-col gap-[3px]">
                        <strong className="text-[11px] text-[#3f5046]">
                          {campaign.name}
                        </strong>
                        <small className="text-right text-[9px] text-[#a1aaa5]">
                          #{campaign.id}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className="h-[68px] px-[14px]">
                    <strong className="text-[11px] text-[#3f5046]">
                      {campaign.owner}
                    </strong>
                  </td>
                  <td className="h-[68px] px-[14px]">
                    <div className="w-[190px]">
                      <div className="mb-[7px] flex items-baseline justify-between">
                        <strong className="text-[10px] text-[#4c5d53]">
                          {campaign.raised}
                        </strong>
                        <span className="text-[8px] text-[#a1aaa5]">
                          از {campaign.goal} تومان
                        </span>
                      </div>
                      <div className="h-[5px] overflow-hidden rounded-full bg-[#edf1ee]">
                        <span
                          className="block h-full rounded-full bg-[#61a881]"
                          style={{ width: `${campaign.progress}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="h-[68px] px-[14px]">
                    <strong className="text-[11px] text-[#3f5046]">
                      {campaign.supporters}
                    </strong>
                  </td>
                  <td className="h-[68px] px-[14px]">
                    <span
                      className={`inline-flex h-[27px] items-center gap-[6px] rounded-[7px] px-2 text-[9px] font-bold ${
                        campaign.statusKey === "active"
                          ? "bg-[#edf6f1] text-[#4e8669]"
                          : campaign.statusKey === "review"
                            ? "bg-[#fff4e9] text-[#b47f54]"
                            : campaign.statusKey === "complete"
                              ? "bg-[#eef3f7] text-[#64809a]"
                              : "bg-[#f0f2f1] text-[#7d8982]"
                      }`}
                    >
                      <i
                        className={`h-[5px] w-[5px] rounded-full ${
                          campaign.statusKey === "active"
                            ? "bg-[#65a884]"
                            : campaign.statusKey === "review"
                              ? "bg-[#d89d70]"
                              : campaign.statusKey === "complete"
                                ? "bg-[#769bb7]"
                                : "bg-[#9ba59f]"
                        }`}
                      />
                      {campaign.status}
                    </span>
                  </td>
                  <td className="h-17 px-3.5">
                    <span className="text-[10px] text-[#7e8983]">
                      {campaign.date}
                    </span>
                  </td>
                  <td className="h-17 px-3.5">
                    <button
                      className="grid h-7 w-7 place-items-center border-0 bg-transparent text-[#a3ada7]"
                      aria-label={`گزینه‌های ${campaign.name}`}
                    >
                      <Icon name="dots" size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="grid h-45 place-items-center text-xs text-[#98a39d]">
              هیچ کمپینی یافت نشد.
            </div>
          )}
        </div>

        <footer className="flex min-h-16 flex-col items-start justify-between gap-2.5 border-t border-[#edf0ec] px-[18px] py-2.5 sm:flex-row sm:items-center">
          <p className="m-0 text-[10px] text-[#9aa49e]">
            نمایش{" "}
            <strong className="text-[#66736c]">
              {filtered.length.toLocaleString("fa-IR")}
            </strong>{" "}
            از <strong className="text-[#66736c]">۲۴</strong> کمپین
          </p>
          <div className="flex gap-1.25 [direction:ltr]" aria-label="صفحه‌بندی">
            <button
              className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#edf0ec] bg-white text-[11px] text-[#87938d] opacity-45"
              disabled
              aria-label="صفحه قبلی"
            >
              ‹
            </button>
            <button
              className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#317253] bg-[#317253] text-[11px] text-white"
              aria-label="صفحه ۱"
            >
              ۱
            </button>
            <button
              className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#edf0ec] bg-white text-[11px] text-[#87938d]"
              aria-label="صفحه ۲"
            >
              ۲
            </button>
            <button
              className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#edf0ec] bg-white text-[11px] text-[#87938d]"
              aria-label="صفحه ۳"
            >
              ۳
            </button>
            <button
              className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#edf0ec] bg-white text-[11px] text-[#87938d]"
              aria-label="صفحه بعدی"
            >
              ›
            </button>
          </div>
        </footer>
      </section>
    </PageTemplate>
  );
}
