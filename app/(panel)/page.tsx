
import { Icon, type IconName } from "@/components/icon";
import { notFound } from "next/navigation";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";

const stats = [
  { title: "فروش کل", value: "۲۸۴٬۵۰۰٬۰۰۰", unit: "تومان", change: "۱۲٪+", trend: "up", icon: "wallet" as IconName },
  { title: "سفارش‌ها", value: "۲٬۸۹۶", unit: "سفارش", change: "۸٪+", trend: "up", icon: "order" as IconName },
  { title: "حمایت‌کنندگان", value: "۱٬۴۳۲", unit: "نفر", change: "۶٪+", trend: "up", icon: "users" as IconName },
  { title: "تبدیل کمپین‌ها", value: "۱۸٫۶", unit: "درصد", change: "۲٪-", trend: "down", icon: "trend" as IconName },
];

const orders = [
  { id: "۲۳۸۵", name: "مریم احمدی", item: "پک حمایت دی ماه", amount: "۸۹۰٬۰۰۰", status: "پرداخت‌شده", time: "۱۲ دقیقه پیش", initials: "م ا" },
  { id: "۲۳۸۴", name: "سینا کرمی", item: "کتاب سفر امید", amount: "۴۵۰٬۰۰۰", status: "در حال پردازش", time: "۴۷ دقیقه پیش", initials: "س ک" },
  { id: "۲۳۸۳", name: "الناز نوری", item: "بسته آموزشی", amount: "۱٬۲۰۰٬۰۰۰", status: "ارسال‌شده", time: "۱ ساعت پیش", initials: "ا ن" },
  { id: "۲۳۸۲", name: "علی رضایی", item: "حمایت ماهانه", amount: "۳۰۰٬۰۰۰", status: "پرداخت‌شده", time: "۲ ساعت پیش", initials: "ع ر" },
];

export default async function Home() {
  const user = await getPanelUser();
  if (!user || !hasPanelPermission(user, "dashboard")) notFound();

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-5 pb-24 md:px-5 md:py-[30px] md:pb-[45px] xl:px-8">
          <section className="mb-[22px] flex items-end justify-between sm:items-center">
            <div>
              <p className="mb-1 text-xs text-[#9aa49e]">دوشنبه، ۲۳ نوامبر</p>
              <h1 className="m-0 text-xl leading-[1.4] text-[#25352c] sm:text-2xl">صبح بخیر، نگار</h1>
            </div>
            <button className="flex h-11 items-center gap-3 rounded-[10px] bg-[#317253] px-[7px] text-xs font-bold text-white shadow-[0_8px_18px_rgba(49,114,83,.14)] sm:pr-2 sm:pl-[17px]">
              <span className="hidden sm:inline">کمپین جدید</span>
              <span className="grid h-[30px] w-[30px] place-items-center rounded-[8px] bg-white/[0.14] text-[21px] font-light leading-none">+</span>
            </button>
          </section>

          <section className="mb-3.5 grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3.5" aria-label="خلاصه آمار">
            {stats.map((stat) => (
              <article className="min-h-[150px] rounded-[13px] border border-[#e8ede8] bg-white px-3 py-[17px] shadow-[0_3px_15px_rgba(35,64,48,.025)] lg:min-h-[166px] lg:px-[18px] lg:pb-[15px]" key={stat.title}>
                <div className="flex h-8 items-start justify-between text-[#9da7a1]">
                  <span className="grid h-[38px] w-[38px] place-items-center rounded-[10px] bg-[#edf4ef] text-[#4f8066]"><Icon name={stat.icon} size={20} /></span>
                  <button className="h-7 w-7 border-0 bg-transparent text-[#a8b0ab]" aria-label={`گزینه‌های ${stat.title}`}><Icon name="dots" size={19} /></button>
                </div>
                <p className="mt-3 mb-[5px] text-xs text-[#8d9992]">{stat.title}</p>
                <div className="flex items-baseline gap-[7px] [direction:rtl]">
                  <strong className="text-base tracking-[-.4px] text-[#26372e] lg:text-[21px]">{stat.value}</strong>
                  <span className="text-[10px] text-[#9aa49e]">{stat.unit}</span>
                </div>
                <div className="mt-2.5 flex items-center gap-[5px] text-[10px] [direction:rtl]">
                  <b className={stat.trend === "down" ? "text-[#cf7b67] [direction:ltr]" : "text-[#4a9871] [direction:ltr]"}>{stat.change}</b>
                  <span className="text-[#adb5b0]"> نسبت به ماه قبل</span>
                </div>
              </article>
            ))}
          </section>

          <section className="mb-3.5 grid gap-3.5 lg:grid-cols-[minmax(0,2.15fr)_minmax(250px,.85fr)]">
            <article className="min-h-[326px] rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
              <div className="flex h-[69px] items-center justify-between border-b border-[#edf0ec] px-[18px]">
                <div>
                  <p className="mb-1 text-xs text-[#9aa49e]">نمودار درآمد</p>
                  <h2 className="m-0 text-sm text-[#34443b]">رشد فروش در سال جاری</h2>
                </div>
                <button className="flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#edf0ec] bg-white px-[9px] text-[10px] text-[#7e8a83]">۶ ماه گذشته <span className="[&>svg]:rotate-90"><Icon name="chevron" size={15} /></span></button>
              </div>
              <div className="grid h-[256px] grid-cols-[34px_minmax(0,1fr)] px-2 py-4 pb-3 sm:grid-cols-[42px_minmax(0,1fr)] sm:px-[18px] sm:pr-2.5">
                <div className="flex h-[220px] flex-col justify-between text-[9px] text-[#abb4af]">
                  <span>۳۰م</span><span>۲۴م</span><span>۱۸م</span><span>۱۲م</span><span>۶م</span><span>۰</span>
                </div>
                <div className="relative h-[220px] [direction:ltr]">
                  <div className="absolute inset-x-0 top-0 bottom-[21px] flex flex-col justify-between"><i className="h-px bg-[#edf0ec]" /><i className="h-px bg-[#edf0ec]" /><i className="h-px bg-[#edf0ec]" /><i className="h-px bg-[#edf0ec]" /><i className="h-px bg-[#edf0ec]" /><i className="h-px bg-[#edf0ec]" /></div>
                  <svg className="absolute inset-x-0 top-0 bottom-[21px] z-[2] h-[calc(100%-21px)] w-full" viewBox="0 0 700 230" preserveAspectRatio="none" aria-label="نمودار درآمد شش ماهه">
                    <defs>
                      <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#67b48c" stopOpacity=".28" />
                        <stop offset="100%" stopColor="#67b48c" stopOpacity=".02" />
                      </linearGradient>
                    </defs>
                    <path d="M0 183 C55 171 75 148 115 153 C155 158 178 123 225 132 C275 142 300 101 350 108 C395 115 420 72 468 82 C514 92 535 55 588 63 C635 70 657 38 700 28 L700 230 L0 230 Z" fill="url(#chartFill)" />
                    <path d="M0 183 C55 171 75 148 115 153 C155 158 178 123 225 132 C275 142 300 101 350 108 C395 115 420 72 468 82 C514 92 535 55 588 63 C635 70 657 38 700 28" fill="none" stroke="#4c9b72" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="468" cy="82" r="7" fill="#fff" stroke="#4c9b72" strokeWidth="4" />
                  </svg>
                  <div className="absolute z-[3] top-[25px] left-[29%] hidden h-[49px] w-[112px] flex-col items-center justify-center rounded-[8px] border border-[#e7ece8] bg-white shadow-[0_7px_18px_rgba(44,70,56,.1)] [direction:rtl] sm:flex">
                    <span className="text-[9px] text-[#9aa49e]">شهریور</span>
                    <strong className="mt-[3px] text-[9px] text-[#506158]">۲۳٬۸۰۰٬۰۰۰ تومان</strong>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 flex h-[18px] justify-between text-[9px] text-[#abb4af] [direction:rtl]">
                    <span>تیر</span><span>مرداد</span><span>شهریور</span><span>مهر</span><span>آبان</span><span>آذر</span>
                  </div>
                </div>
              </div>
            </article>

            <article className="min-h-[326px] rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
              <div className="flex h-[69px] items-center justify-between border-b border-[#edf0ec] px-[18px]">
                <div>
                  <p className="mb-1 text-xs text-[#9aa49e]">وضعیت کمپین‌ها</p>
                  <h2 className="m-0 text-sm text-[#34443b]">کمپین‌های فعال</h2>
                </div>
                <button className="border-0 bg-transparent text-[#9da7a1]" aria-label="گزینه‌های کمپین‌ها"><Icon name="dots" /></button>
              </div>
              <div className="grid h-[143px] place-items-center pt-2.5">
                <div className="relative grid h-[122px] w-[122px] place-items-center rounded-full bg-[conic-gradient(#4d9872_0_72%,#edf2ee_72%_100%)]" aria-label="۷۲ درصد از هدف">
                  <div className="absolute inset-3 rounded-full bg-white" />
                  <div className="relative z-[2] flex flex-col items-center">
                    <strong className="text-xl text-[#34463b]">۷۲٪</strong>
                    <span className="mt-0.5 text-[9px] text-[#a0aaa4]">از هدف</span>
                  </div>
                </div>
              </div>
              <div className="mx-[18px] flex h-[54px] items-center justify-center border-y border-[#edf0ec]">
                <div className="flex items-baseline gap-2"><span className="text-[9px] text-[#9ba49f]">مجموع جمع‌آوری‌شده</span><strong className="text-xs text-[#3d4d44]">۱۴۲٬۸۰۰٬۰۰۰ <small className="text-[9px] text-[#9aa49e]">تومان</small></strong></div>
              </div>
              <div className="flex h-[58px] items-center justify-center gap-6 text-[10px] text-[#98a39d]">
                <div className="flex items-center gap-[5px]"><span className="h-[7px] w-[7px] rounded-full bg-[#4d9872]" /> فعال <strong className="mr-[3px] text-[#4f5e56]">۸</strong></div>
                <div className="flex items-center gap-[5px]"><span className="h-[7px] w-[7px] rounded-full bg-[#dfe7e2]" /> در انتظار <strong className="mr-[3px] text-[#4f5e56]">۳</strong></div>
              </div>
            </article>
          </section>

          <section className="min-h-[315px] overflow-hidden rounded-[13px] border border-[#e8ede8] bg-white shadow-[0_3px_15px_rgba(35,64,48,.025)]">
            <div className="flex h-[69px] items-center justify-between border-b border-[#edf0ec] px-[18px]">
              <div>
                <p className="mb-1 text-xs text-[#9aa49e]">جدیدترین تراکنش‌ها</p>
                <h2 className="m-0 text-sm text-[#34443b]">سفارش‌های اخیر</h2>
              </div>
              <button className="flex items-center gap-[7px] border-0 bg-transparent text-[11px] font-bold text-[#4f8066]"><span>مشاهده همه</span><span className="[&>svg]:rotate-180"><Icon name="arrow" size={17} /></span></button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse [direction:rtl]">
                <thead>
                  <tr><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">سفارش</th><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">مشتری</th><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">محصول</th><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">مبلغ</th><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">وضعیت</th><th className="h-11 bg-[#fbfcfb] px-[18px] text-right text-[10px] font-medium whitespace-nowrap text-[#a1aaa5]">زمان</th><th className="h-11 bg-[#fbfcfb] px-[18px]" /></tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr className="border-b border-[#f0f2ef] last:border-b-0" key={order.id}>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]"><strong className="text-[#3f5046]">#{order.id}</strong></td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]"><div className="flex items-center gap-2"><span className="grid h-[29px] w-[29px] place-items-center rounded-full bg-[#edf3ef] text-[9px] font-extrabold text-[#668171]">{order.initials}</span><strong className="text-[#3f5046]">{order.name}</strong></div></td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]">{order.item}</td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]"><strong className="text-[#3f5046]">{order.amount}</strong> <small className="text-[9px] text-[#9fa9a3]">تومان</small></td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]"><span className={`inline-flex h-[27px] items-center gap-[6px] rounded-[7px] px-2 text-[9px] font-bold ${order.status === "پرداخت‌شده" ? "bg-[#edf6f1] text-[#4e8669]" : order.status === "ارسال‌شده" ? "bg-[#eef3f7] text-[#64809a]" : "bg-[#fff4e9] text-[#bd8961]"}`}><i className={`h-[5px] w-[5px] rounded-full ${order.status === "پرداخت‌شده" ? "bg-[#65a884]" : order.status === "ارسال‌شده" ? "bg-[#769bb7]" : "bg-[#d89d70]"}`} />{order.status}</span></td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]">{order.time}</td>
                      <td className="h-[55px] px-[18px] text-right text-[11px] whitespace-nowrap text-[#78857e]"><button className="grid h-7 w-7 place-items-center border-0 bg-transparent text-[#a3ada7]" aria-label="گزینه‌های سفارش"><Icon name="dots" size={18} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
    </div>
  );
}
