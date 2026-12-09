export function formatJalaliDate(value: Date | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium",
    timeZone: "Asia/Tehran",
  }).format(date);
}

export function formatToman(value: number | string | null | undefined) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString("fa-IR") : "۰";
}
