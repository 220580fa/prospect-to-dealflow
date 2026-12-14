import { test } from "node:test";
import { strict as assert } from "node:assert";
import { crmSaveError, requiredDate, nonNegativeNumber, resolveLeadStage, qualificationPayload, writeError } from "./crm-write";

test("creation and editing surface plain database errors without granting access", () => {
  assert.match(crmSaveError({ code: "42501", message: "new row violates row-level security policy" }), /conta conectada.*autorização/);
  assert.ok(writeError({ message: "Specific failure" }) instanceof Error);
  assert.equal(writeError({ message: "Specific failure" }).message, "Specific failure");
});
test("network failures preserve entered data", () => {
  assert.match(crmSaveError(new Error("Failed to fetch")), /dados digitados foram mantidos/);
});
test("task and meeting dates are validated before creating records", () => {
  assert.throws(() => requiredDate("", "o vencimento da tarefa"), /Informe o vencimento/);
  assert.throws(() => requiredDate("invalid", "a data da reunião"), /data válida/);
  assert.equal(requiredDate("2026-12-14T13:00:00Z", "data"), "2026-12-14T13:00:00.000Z");
});
test("a card's chosen stage must remain in its own funnel during edits", () => {
  const stages = [{ id: "custom-stage", funnel_id: "custom-funnel" }];
  assert.deepEqual(resolveLeadStage(stages, "custom-stage", "custom-funnel"), { stage_id: "custom-stage", funnel_id: "custom-funnel" });
  assert.throws(() => resolveLeadStage(stages, "custom-stage", "other-funnel"), /não pertence/);
  assert.throws(() => resolveLeadStage([], undefined, "custom-funnel"), /etapa disponível/);
});
test("qualification uses arrays and text compatible with the existing questionnaire", () => {
  const result = qualificationPayload({ problem: " Problema ", next_action: "Enviar proposta", next_action_at: "2026-12-15T13:00:00Z", interest_products: "Produto A; Produto B", decision_makers: "Maria e João", is_decision_maker: true, competitors_present: false });
  assert.deepEqual(result.interest_products, ["Produto A", "Produto B"]);
  assert.deepEqual(result.decision_makers, []);
  assert.equal(result.other_decision_makers, "Maria e João");
  assert.equal(result.is_decision_maker, "Sim");
  assert.equal(result.competitors_present, "Não");
});
test("qualification requires the problem and next action before conversion", () => {
  assert.throws(() => qualificationPayload({ problem: "", next_action: "Enviar" }), /obrigatórios/);
});
test("potential values reject invalid and negative amounts", () => {
  assert.equal(nonNegativeNumber("1250", "Valor"), 1250);
  assert.throws(() => nonNegativeNumber(-1, "Valor"), /maior ou igual/);
  assert.throws(() => nonNegativeNumber("invalid", "Valor"), /número/);
});
