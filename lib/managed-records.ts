import pool from "@/lib/db";
import type { ManagedTable } from "@/lib/data-management";

export type ManagedRelationOptions = Record<
  string,
  { value: string; label: string }[]
>;

export function parseManagedRecordId(
  table: ManagedTable,
  raw: string,
): number | string | null {
  if (table.idType === "integer") {
    if (!/^\d+$/.test(raw)) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) ? id : null;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw)
    ? raw
    : null;
}

export async function getManagedRelationOptions(
  table: ManagedTable,
): Promise<ManagedRelationOptions> {
  const references = [
    ...new Set(
      table.fields
        .map((field) => field.reference)
        .filter((reference): reference is "campaigns" | "poyesh" => Boolean(reference)),
    ),
  ];
  const options = await Promise.all(
    references.map(async (reference) => {
      const { rows } =
        reference === "campaigns"
          ? await pool.query<{ id: number; label: string }>(
              "SELECT id, name AS label FROM campaigns ORDER BY name",
            )
          : await pool.query<{ id: number; label: string }>(
              "SELECT id, title AS label FROM poyesh ORDER BY title",
            );
      return [
        reference === "campaigns" ? "campaign_id" : "poyesh_id",
        rows.map((row) => ({ value: String(row.id), label: row.label })),
      ] as const;
    }),
  );
  return Object.fromEntries(options);
}
