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
    <main className="grid min-h-screen place-items-center bg-[#f5f7f4] px-4 py-10">
      <section className="w-full max-w-[430px] rounded-[16px] border border-[#e8ede8] bg-white p-6 shadow-[0_12px_35px_rgba(35,64,48,.06)] sm:p-9">
        <div className="mb-8">
          <div className="mb-5 grid h-11 w-11 place-items-center rounded-[12px] bg-[#1f6548] text-xl font-bold text-white" aria-hidden="true">
            ه
          </div>
          <p className="mb-1 text-xs text-[#8e9b93]">پنل مدیریت هم‌وند</p>
          <h1 className="m-0 text-xl font-bold text-[#25352c]">ورود به پنل</h1>
          <p className="mt-2 text-xs leading-6 text-[#87938c]">
            برای ورود، ایمیل و گذرواژه حساب پنل خود را وارد کنید.
          </p>
        </div>

        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-2 text-xs font-semibold text-[#56665c]">
            ایمیل
            <input
              autoComplete="username"
              className="h-11 rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-sm font-normal text-[#35463d] outline-none focus:border-[#8fb39f] focus:ring-2 focus:ring-[#edf4ef]"
              dir="ltr"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="grid gap-2 text-xs font-semibold text-[#56665c]">
            گذرواژه
            <input
              autoComplete="current-password"
              className="h-11 rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-left text-sm font-normal text-[#35463d] outline-none focus:border-[#8fb39f] focus:ring-2 focus:ring-[#edf4ef]"
              dir="ltr"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>

          {error && (
            <p className="m-0 rounded-[8px] bg-[#fff1ef] px-3 py-2.5 text-xs leading-5 text-[#b34e42]" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-1 h-11 rounded-[9px] bg-[#317253] text-xs font-bold text-white transition hover:bg-[#285f44] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? "در حال ورود..." : "ورود"}
          </button>
        </form>
      </section>
    </main>
  );
}
