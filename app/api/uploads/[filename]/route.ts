import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { MEDIA_STORAGE_DIRECTORY } from "@/lib/media-storage";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const match = filename.match(
    /^([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.(jpg|png|webp|gif|avif|mp4|webm|mov)$/i,
  );
  if (!match) return NextResponse.json({ error: "فایل پیدا نشد." }, { status: 404 });

  try {
    const bytes = await readFile(path.join(MEDIA_STORAGE_DIRECTORY, filename));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentTypes[match[2].toLowerCase()],
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      return NextResponse.json({ error: "فایل پیدا نشد." }, { status: 404 });
    }
    console.error("[Read uploaded file]:", error);
    return NextResponse.json({ error: "دریافت فایل انجام نشد." }, { status: 500 });
  }
}
