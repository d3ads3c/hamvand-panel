export const TRANSACTION_STATUSES = [
  "pending",
  "paid",
  "failed",
  "refunded",
] as const;

export type TransactionFilters = {
  campaignId?: number;
  poyeshId?: number;
  status?: (typeof TRANSACTION_STATUSES)[number];
  query?: string;
};

export function parseTransactionFilters(params: URLSearchParams):
  | { filters: TransactionFilters }
  | { error: string } {
  const rawCampaignId = params.get("campaign_id");
  const rawPoyeshId = params.get("poyesh_id");
  const campaignId = rawCampaignId === null ? undefined : Number(rawCampaignId);
  const poyeshId = rawPoyeshId === null ? undefined : Number(rawPoyeshId);
  if (
    (campaignId !== undefined && (!Number.isSafeInteger(campaignId) || campaignId < 1)) ||
    (poyeshId !== undefined && (!Number.isSafeInteger(poyeshId) || poyeshId < 1)) ||
    (campaignId !== undefined && poyeshId !== undefined)
  ) {
    return { error: "فیلتر کمپین یا پویش معتبر نیست." };
  }

  const rawStatus = params.get("status");
  if (
    rawStatus &&
    !TRANSACTION_STATUSES.includes(rawStatus as (typeof TRANSACTION_STATUSES)[number])
  ) {
    return { error: "وضعیت تراکنش معتبر نیست." };
  }
  return {
    filters: {
      campaignId,
      poyeshId,
      status: rawStatus as TransactionFilters["status"],
      query: params.get("query")?.trim().slice(0, 100) || undefined,
    },
  };
}

export function buildTransactionWhere(filters: TransactionFilters) {
  const conditions: string[] = [];
  const values: (number | string)[] = [];
  if (filters.campaignId !== undefined) {
    values.push(filters.campaignId);
    conditions.push(`t.campaign_id = $${values.length}`);
  }
  if (filters.poyeshId !== undefined) {
    values.push(filters.poyeshId);
    conditions.push(`t.poyesh_id = $${values.length}`);
  }
  if (filters.status) {
    values.push(filters.status);
    conditions.push(`t.status = $${values.length}`);
  }
  if (filters.query) {
    values.push(`%${filters.query}%`);
    const placeholder = `$${values.length}`;
    conditions.push(
      `(t.id::text ILIKE ${placeholder}
        OR coalesce(t.donor_name, '') ILIKE ${placeholder}
        OR coalesce(t.donor_phone, '') ILIKE ${placeholder}
        OR coalesce(t.tracking_code, '') ILIKE ${placeholder}
        OR coalesce(c.name, '') ILIKE ${placeholder}
        OR coalesce(p.title, '') ILIKE ${placeholder})`,
    );
  }
  return {
    clause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    values,
  };
}

export function transactionStatusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "در انتظار",
    paid: "پرداخت‌شده",
    failed: "ناموفق",
    refunded: "بازپرداخت‌شده",
  };
  return labels[status] ?? status;
}
