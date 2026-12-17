"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { MEDIA_PUBLIC_BASE_URL } from "@/lib/media-public";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[#e3eae5] bg-[#fbfcfb] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:bg-white focus:ring-2 focus:ring-[#eaf2ec]";

export function FilePicker({
  value,
  onChange,
  label,
  id,
  required = false,
  allowVideo = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  id?: string;
  required?: boolean;
  allowVideo?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    const isVideoFile = file.type.startsWith("video/");
    const maxSize = (allowVideo && isVideoFile ? 50 : 12) * 1024 * 1024;
    if (file.size > maxSize) {
      setError(
        isVideoFile
          ? "حجم ویدیو نباید بیشتر از ۵۰ مگابایت باشد."
          : "حجم تصویر نباید بیشتر از ۱۲ مگابایت باشد.",
      );
      return;
    }

    setUploading(true);
    let response: Response;
    try {
      const body = new FormData();
      body.set("file", file);
      if (allowVideo) body.set("allowVideo", "true");
      response = await fetch("/api/uploads", { method: "POST", body });
    } catch {
      setError(
        "ارتباط با سرور برقرار نشد. اگر فایل بزرگ است، محدودیت حجم درخواست در پراکسی یا وب‌سرور را بررسی کنید.",
      );
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    try {
      const responseText = await response.text();
      let result: unknown;
      try {
        result = JSON.parse(responseText);
      } catch {
        result = null;
      }

      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : response.status === 413
              ? "حجم فایل از محدودیت سرور یا پراکسی بیشتر است؛ محدودیت درخواست را دست‌کم ۵۱ مگابایت تنظیم کنید."
              : `بارگذاری توسط سرور رد شد (خطای ${response.status}).`;
        setError(message);
        return;
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        setError(`پاسخ سرور معتبر نیست (HTTP ${response.status}).`);
        return;
      }
      onChange(result.url);
    } catch {
      setError("خواندن پاسخ سرور انجام نشد. دوباره تلاش کنید.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const isVideo = /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(value);

  return (
    <div className="grid gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          aria-label={label}
          className={`${fieldClass} min-w-0`}
          dir="ltr"
          id={id}
          onChange={(event) => onChange(event.target.value)}
          placeholder="نشانی فایل یا بارگذاری فایل"
          required={required}
          value={value}
        />
        <input
          accept={
            allowVideo
              ? "image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
              : "image/jpeg,image/png,image/webp,image/gif,image/avif"
          }
          className="hidden"
          onChange={(event) => void upload(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />
        <button
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#e5ebe6] bg-white px-4 text-[10px] font-semibold text-[#526158] transition hover:border-[#c8d9ce] hover:bg-[#f8faf8] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          <Icon name="box" size={15} />
          {uploading ? "در حال بارگذاری..." : "انتخاب فایل"}
        </button>
      </div>
      {(value.startsWith("/api/uploads/") ||
        value.startsWith(`${MEDIA_PUBLIC_BASE_URL}/`)) && (
        <div className="flex items-center gap-3 rounded-xl border border-[#e9eeea] bg-[#fcfdfc] p-3">
          {isVideo ? (
            <video
              aria-label={`پیش‌نمایش ${label}`}
              className="h-20 max-w-40 rounded-lg border border-[#edf0ec] object-cover"
              controls
              preload="metadata"
              src={value}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={`پیش‌نمایش ${label}`}
              className="h-16 w-16 rounded-lg border border-[#edf0ec] object-cover"
              src={value}
            />
          )}
          <div className="min-w-0">
            <strong className="block text-[10px] text-[#526158]">
              {isVideo ? "ویدیو آماده است" : "تصویر آماده است"}
            </strong>
            <span className="mt-1 block truncate text-left text-[9px] text-[#98a39d]" dir="ltr">{value}</span>
          </div>
        </div>
      )}
      {error && (
        <p className="m-0 rounded-lg bg-[#fff6f4] px-3 py-2 text-[10px] text-[#b34e42]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
