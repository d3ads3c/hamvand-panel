import { MEDIA_PUBLIC_BASE_URL } from "@/lib/media-public";

export const MEDIA_STORAGE_DIRECTORY = "/var/www/hamvand";

export function getPublicMediaUrl(filename: string): string {
  return new URL(filename, `${MEDIA_PUBLIC_BASE_URL}/`).toString();
}
