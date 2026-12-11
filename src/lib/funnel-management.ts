import { PROSPECT_FUNNEL_ID, SALES_FUNNEL_ID } from "@/lib/crm";

export const SQL_STAGE_ID = "a0df6b84-7c70-4fd8-88bb-ce1a3d861bf1";
export const WON_STAGE_ID = "0d646224-d3f2-4d6f-b589-b2d634f0eefb";

export function nextPosition(rows: { position?: number }[]) {
  return rows.reduce((max, row) => Math.max(max, row.position ?? -1), -1) + 1;
}

export function canRemoveFunnel(id: string, recordCount: number) {
  return id !== PROSPECT_FUNNEL_ID && id !== SALES_FUNNEL_ID && recordCount === 0;
}