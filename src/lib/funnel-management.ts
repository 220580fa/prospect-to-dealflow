import { PROSPECT_FUNNEL_ID, SALES_FUNNEL_ID } from "@/lib/crm";

export const SQL_STAGE_ID = "a0df6b84-7c70-4fd8-88bb-ce1a3d861bf1";
export const WON_STAGE_ID = "0d646224-d3f2-4d6f-b589-b2d634f0eefb";

export function nextPosition(rows: { position?: number }[]) {
  return rows.reduce((max, row) => Math.max(max, row.position ?? -1), -1) + 1;
}

export function canRemoveFunnel(id: string, recordCount: number) {
  return id !== PROSPECT_FUNNEL_ID && id !== SALES_FUNNEL_ID && recordCount === 0;
}

export function funnelSaveError(error: unknown, action: "funil" | "etapa") {
  const fallback = `Não foi possível salvar o ${action}. Tente novamente.`;
  if (!error || typeof error !== "object") return fallback;
  const candidate = error as { message?: unknown; code?: unknown };
  const message = typeof candidate.message === "string" ? candidate.message : "";
  const code = typeof candidate.code === "string" ? candidate.code : "";
  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return `Seu acesso não permite salvar este ${action}. Atualize a página e entre novamente; se continuar, peça a liberação ao administrador.`;
  }
  if (code === "23505") return `Já existe um ${action} com esses dados. Escolha outro nome.`;
  if (/Failed to fetch|NetworkError|network request failed/i.test(message)) {
    return "A conexão falhou. Verifique sua internet e tente novamente; os dados digitados foram mantidos.";
  }
  return message ? `Não foi possível salvar o ${action}: ${message}` : fallback;
}
