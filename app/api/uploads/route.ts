import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getPanelUser, hasPanelPermission } from "@/lib/panel-auth";
import {
  getPublicMediaUrl,
  MEDIA_STORAGE_DIRECTORY,
} from "@/lib/media-storage";
import { isSameOriginRequest } from "@/lib/request-origin";

const maxImageSize = 12 * 1024 * 1024;
const maxVideoSize = 50 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
  ["video/quicktime", "mov"],
]);

export async function POST(request: NextRequest) {
  const user = await getPanelUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد پنل شوید." }, { status: 401 });
  }
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const maxRequestSize = maxVideoSize + 64 * 1024;
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestSize) {
    return NextResponse.json({ error: "حجم ویدیو باید کمتر از ۵۰ مگابایت باشد." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "فرم فایل معتبر نیست." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "فایلی برای بارگذاری انتخاب نشده است." }, { status: 400 });
  }
  const extension = allowedTypes.get(file.type);
  if (!extension) {
    return NextResponse.json({ error: "فرمت فایل پشتیبانی نمی‌شود." }, { status: 415 });
  }
  const isVideo = file.type.startsWith("video/");
  const allowVideo = formData.get("allowVideo") === "true";
  if (isVideo && (!allowVideo || !hasPanelPermission(user, "campaigns"))) {
    return NextResponse.json({ error: "بارگذاری ویدیو فقط در بخش گالری مجاز است." }, { status: 403 });
  }
  const maxFileSize = isVideo ? maxVideoSize : maxImageSize;
  if (file.size === 0 || file.size > maxFileSize) {
    return NextResponse.json(
      {
        error: isVideo
          ? "حجم ویدیو باید بین ۱ بایت تا ۵۰ مگابایت باشد."
          : "حجم تصویر باید بین ۱ بایت تا ۱۲ مگابایت باشد.",
      },
      { status: 413 },
    );
  }

  const filename = `${randomUUID()}.${extension}`;
  try {
    await mkdir(MEDIA_STORAGE_DIRECTORY, { recursive: true, mode: 0o755 });
    await writeFile(
      path.join(MEDIA_STORAGE_DIRECTORY, filename),
      Buffer.from(await file.arrayBuffer()),
      { flag: "wx", mode: 0o644 },
    );
    return NextResponse.json({ url: getPublicMediaUrl(filename) }, { status: 201 });
  } catch (error) {
    console.error("[Save uploaded file]:", error);
    return NextResponse.json(
      { error: "ذخیره فایل انجام نشد. دسترسی نوشتن در مسیر ذخیره‌سازی را بررسی کنید." },
      { status: 500 },
    );
  }
}
