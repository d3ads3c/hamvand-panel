"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "ورود انجام نشد.";
        setError(message);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#f3f6f3] px-4 py-8 sm:py-12">
      <span aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#dcebe0]/70 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#e6eee8] blur-3xl" />
      <section className="relative grid w-full max-w-[1000px] overflow-hidden rounded-[26px] border border-[#e3eae5] bg-white shadow-[0_24px_70px_rgba(35,64,48,.10)] lg:grid-cols-2">
        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8">
            <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-[#1f6548] text-xl font-bold text-white shadow-[0_8px_18px_rgba(31,101,72,.2)]" aria-hidden="true">
              ه
            </div>
            <p className="mb-1 text-xs font-semibold text-[#769080]">پنل مدیریت هم‌وند</p>
            <h1 className="m-0 text-2xl font-extrabold text-[#25352c]">ورود به پنل</h1>
            <p className="mb-0 mt-2 text-xs leading-6 text-[#87938c]">
              برای ادامه، ایمیل و گذرواژه حساب پنل خود را وارد کنید.
            </p>
          </div>

          <form className="grid gap-4" onSubmit={submit}>
            <label className="grid gap-2 text-xs font-semibold text-[#526158]">
              ایمیل
              <input
                autoComplete="username"
                className="h-12 rounded-xl border border-[#e3eae5] bg-[#fbfcfb] px-3 text-left text-sm font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:bg-white focus:ring-2 focus:ring-[#eaf2ec]"
                dir="ltr"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#526158]">
              گذرواژه
              <input
                autoComplete="current-password"
                className="h-12 rounded-xl border border-[#e3eae5] bg-[#fbfcfb] px-3 text-left text-sm font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:bg-white focus:ring-2 focus:ring-[#eaf2ec]"
                dir="ltr"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>

            {error && (
              <p className="m-0 rounded-xl border border-[#f2ded9] bg-[#fff6f4] px-4 py-3 text-xs leading-5 text-[#b34e42]" role="alert">
                {error}
              </p>
            )}

            <button
              className="mt-2 h-12 rounded-xl bg-[#286747] text-xs font-bold text-white shadow-[0_6px_16px_rgba(40,103,71,.16)] transition hover:bg-[#20583c] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={submitting}
              type="submit"
            >
              {submitting ? "در حال ورود..." : "ورود امن به پنل"}
            </button>
          </form>
          <p className="mb-0 mt-8 text-center text-[10px] text-[#a0aaa4]">دسترسی محدود به کاربران مجاز پنل</p>
        </div>
        <aside className="relative hidden min-h-[540px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#286747] via-[#1f573e] to-[#17452f] p-10 text-white lg:flex lg:p-12">
          <span aria-hidden="true" className="absolute -left-28 -top-24 h-80 w-80 rounded-full border-[42px] border-white/[0.045]" />
          <span aria-hidden="true" className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#8fc49a]/[0.10] blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-2 text-[10px] font-semibold text-[#dcebe0]">
              <span className="h-2 w-2 rounded-full bg-[#a5d6ad]" />
              فضای مدیریت هم‌وند
            </span>
          </div>
          <div className="relative">
            <h2 className="max-w-sm text-3xl font-extrabold leading-[1.6]">مدیریت یکپارچه، برای اثرگذاری بیشتر</h2>
            <p className="mb-0 mt-4 max-w-sm text-xs leading-7 text-[#c8ddd0]">
              فعالیت‌ها، کمپین‌ها و گزارش‌های مجموعه را در فضایی امن و یکپارچه دنبال کنید.
            </p>
          </div>
          <div className="relative border-t border-white/15 pt-5 text-[10px] text-[#c8ddd0]">
            هم‌وند · پنل مدیریت
          </div>
        </aside>
      </section>
    </main>
  );
}
