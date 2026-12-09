"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icon";

const fieldClass =
  "min-h-10 w-full rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]";

export function FilePicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "بارگذاری فایل انجام نشد.";
        setError(message);
        return;
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        setError("نشانی فایل بارگذاری‌شده معتبر نیست.");
        return;
      }
      onChange(result.url);
    } catch {
      setError("بارگذاری فایل انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <input
          aria-label={label}
          className={`${fieldClass} min-w-0`}
          dir="ltr"
          onChange={(event) => onChange(event.target.value)}
          placeholder="نشانی فایل یا بارگذاری فایل"
          required
          value={value}
        />
        <input
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(event) => void upload(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />
        <button
          className="flex shrink-0 items-center gap-2 rounded-[8px] border border-[#e5ebe6] bg-white px-3 text-[10px] font-semibold text-[#526158] disabled:opacity-50"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          <Icon name="box" size={15} />
          {uploading ? "در حال بارگذاری..." : "انتخاب فایل"}
        </button>
      </div>
      {value.startsWith("/api/uploads/") && (
        // Uploaded files are served as images by the upload route.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={`پیش‌نمایش ${label}`}
          className="h-20 w-20 rounded-lg border border-[#edf0ec] object-cover"
          src={value}
        />
      )}
      {error && (
        <p className="m-0 text-[10px] text-[#b34e42]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
