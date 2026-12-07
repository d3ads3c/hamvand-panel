export const PANEL_PERMISSIONS = [
  { key: "dashboard", label: "داشبورد" },
  { key: "campaigns", label: "کمپین‌ها" },
  { key: "products", label: "محصولات" },
  { key: "orders", label: "سفارش‌ها" },
  { key: "supporters", label: "حمایت‌ها" },
  { key: "payments", label: "پرداخت‌ها" },
  { key: "members", label: "اعضا" },
  { key: "settings", label: "تنظیمات" },
] as const;

export type PanelPermission = (typeof PANEL_PERMISSIONS)[number]["key"];

export const PANEL_PERMISSION_KEYS = PANEL_PERMISSIONS.map(
  ({ key }) => key,
) as PanelPermission[];

export function isPanelPermission(value: string): value is PanelPermission {
  return PANEL_PERMISSION_KEYS.includes(value as PanelPermission);
}
