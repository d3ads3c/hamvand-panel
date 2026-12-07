import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import pool from "@/lib/db";
import {
  isPanelPermission,
  PANEL_PERMISSION_KEYS,
  type PanelPermission,
} from "@/lib/panel-permissions";

const scrypt = promisify(scryptCallback);
export const PANEL_SESSION_COOKIE = "hamvand_panel_session";
export const PANEL_SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

export type PanelUser = {
  id: string;
  email: string;
  fullName: string;
  permissions: PanelPermission[];
  isSuperAdmin: boolean;
};

type PanelUserRow = {
  id: string;
  email: string;
  full_name: string;
  permissions: string[];
  is_super_admin: boolean;
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPassword(password: string): boolean {
  return password.length >= 12 && password.length <= 256;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [algorithm, salt, hash] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !hash || !/^[a-f0-9]{128}$/i.test(hash)) {
    return false;
  }

  const expected = Buffer.from(hash, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return timingSafeEqual(actual, expected);
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getPanelUser(): Promise<PanelUser | null> {
  const token = (await cookies()).get(PANEL_SESSION_COOKIE)?.value;
  if (!token) return null;

  const result = await pool.query<PanelUserRow>(
    `SELECT u.id, u.email, u.full_name, u.permissions, u.is_super_admin
     FROM panel_sessions s
     JOIN panel_users u ON u.id = s.user_id
     WHERE s.token_hash = $1
       AND s.revoked_at IS NULL
       AND s.expires_at > now()
       AND u.is_active = true`,
    [hashSessionToken(token)],
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    permissions: row.is_super_admin
      ? [...PANEL_PERMISSION_KEYS]
      : row.permissions.filter(isPanelPermission),
    isSuperAdmin: row.is_super_admin,
  };
}

export function hasPanelPermission(
  user: PanelUser,
  permission: PanelPermission,
): boolean {
  return user.isSuperAdmin || user.permissions.includes(permission);
}

export function panelUserToPublic(user: PanelUser) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    permissions: user.permissions,
    isSuperAdmin: user.isSuperAdmin,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
