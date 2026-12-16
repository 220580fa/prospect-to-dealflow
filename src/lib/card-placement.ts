import { resolveLeadStage } from "./crm-write";
import { SQL_STAGE_ID } from "./funnel-management";

type RecordRow = Record<string, any>;

export function destinationStages(stages: RecordRow[], funnelId: string) {
  return stages.filter((s) => s["funnel_id"] === funnelId).sort((a, b) => a["position"] - b["position"]);
}

export function cardPlacement(funnels: RecordRow[], stages: RecordRow[], funnelId: string, stageId: string, table: "leads" | "deals", currentStageId?: string) {
  if (!funnels.some((f) => f["id"] === funnelId && !f["archived"])) throw new Error("Selecione um funil ativo.");
  const placement = resolveLeadStage(destinationStages(stages, funnelId), stageId, funnelId);
  if (table === "leads" && stageId === SQL_STAGE_ID && currentStageId !== stageId) throw new Error("Para entrar em SQL, registre a reunião e responda à qualificação do lead.");
  return placement;
}

export function visibleFunnelCards(leads: RecordRow[], deals: RecordRow[], funnelId: string): RecordRow[] {
  return [
    ...leads.filter((r) => r["funnel_id"] === funnelId && !["perdido", "convertido"].includes(r["status"])).map((r) => ({ ...r, __table: "leads" })),
    ...deals.filter((r) => r["funnel_id"] === funnelId && r["status"] === "aberto").map((r) => ({ ...r, __table: "deals" })),
  ];
}