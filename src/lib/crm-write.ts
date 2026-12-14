/** Shared validation for CRM writes; never substitutes for database RLS. */
export function crmSaveError(error: unknown, fallback = "Não foi possível salvar. Tente novamente.") {
  if (!error || typeof error !== "object") return fallback;
  const candidate = error as { message?: unknown; code?: unknown };
  const message = typeof candidate.message === "string" ? candidate.message : "";
  const code = typeof candidate.code === "string" ? candidate.code : "";
  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return "A conta conectada não tem autorização para esta alteração. Confira a conta no perfil e solicite acesso ao administrador.";
  }
  if (code === "PGRST301" || code === "PGRST302" || /JWT expired/i.test(message)) return "Sua sessão expirou. Entre novamente antes de salvar.";
  if (code === "23503") return "Um registro vinculado não está mais disponível. Atualize a página e selecione novamente.";
  if (code === "23505") return "Já existe um registro com esses dados. Confira antes de salvar novamente.";
  if (code === "PGRST116") return "O registro não está disponível para esta conta ou foi excluído. Atualize a página.";
  if (/Failed to fetch|NetworkError|network request failed/i.test(message)) return "A conexão falhou. Verifique sua internet e tente novamente; os dados digitados foram mantidos.";
  return message || fallback;
}

export function writeError(error: unknown): Error {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  return Object.assign(new Error(crmSaveError(error)), { code });
}

export function requiredDate(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Informe ${label}.`);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error(`Informe uma data válida para ${label}.`);
  return date.toISOString();
}

export function nonNegativeNumber(value: unknown, label: string): number {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${label} deve ser um número maior ou igual a zero.`);
  return number;
}

export function resolveLeadStage(stages: Record<string, any>[], stageId: unknown, funnelId: unknown) {
  const stage = stages.find((row) => row["id"] === stageId) ?? (!stageId ? stages[0] : undefined);
  if (!stage) throw new Error("Selecione uma etapa disponível antes de salvar o card.");
  if (funnelId && stage["funnel_id"] !== funnelId) throw new Error("A etapa selecionada não pertence ao funil deste card.");
  return { funnel_id: stage["funnel_id"], stage_id: stage["id"] };
}

export function qualificationPayload(form: Record<string, any>) {
  if (!String(form["problem"] ?? "").trim() || !String(form["next_action"] ?? "").trim()) throw new Error("Problema principal e próxima ação são obrigatórios.");
  return {
    ...form,
    problem: String(form["problem"]).trim(),
    potential_value: nonNegativeNumber(form["potential_value"], "Valor potencial"),
    next_action_at: requiredDate(form["next_action_at"], "o prazo da próxima ação"),
    interest_products: String(form["interest_products"] ?? "").split(/[;,\n]/).map((item) => item.trim()).filter(Boolean),
    other_decision_makers: String(form["decision_makers"] ?? "").trim() || null,
    decision_makers: [],
    is_decision_maker: form["is_decision_maker"] === true ? "Sim" : "Não",
    competitors_present: form["competitors_present"] === true ? "Sim" : "Não",
    need_level: String(form["need_level"] ?? 3),
    interest_level: String(form["interest_level"] ?? 4),
  };
}
