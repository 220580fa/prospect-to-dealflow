import { test } from "node:test";
import { strict as assert } from "node:assert";
import { cardPlacement, destinationStages, visibleFunnelCards } from "./card-placement";
import { SQL_STAGE_ID } from "./funnel-management";

const funnels = [{ id: "prospect", kind: "prospeccao" }, { id: "sales", kind: "venda" }, { id: "archived", archived: true }];
const stages = [{ id: "p", funnel_id: "prospect", position: 0 }, { id: "s2", funnel_id: "sales", position: 1 }, { id: "s", funnel_id: "sales", position: 0 }, { id: SQL_STAGE_ID, funnel_id: "prospect", position: 2 }];

test("new leads can choose a sales funnel and its stage", () => {
  assert.deepEqual(cardPlacement(funnels, stages, "sales", "s", "leads"), { funnel_id: "sales", stage_id: "s" });
  assert.equal(destinationStages(stages, "sales")[0]?.["id"], "s");
});
test("changing a card's funnel rejects a stage from the previous funnel", () => {
  assert.throws(() => cardPlacement(funnels, stages, "sales", "p", "leads"), /etapa disponível/);
  assert.throws(() => cardPlacement(funnels, stages, "archived", "s", "leads"), /funil ativo/);
  assert.throws(() => cardPlacement(funnels, [], "sales", "", "leads"), /etapa disponível/);
});
test("moving a card keeps its original lead or opportunity identity visible in either funnel", () => {
  const lead = { id: "lead", funnel_id: "sales", status: "ativo", contact_id: "contact" };
  const deal = { id: "deal", funnel_id: "sales", status: "aberto", lead_id: "linked" };
  const cards = visibleFunnelCards([lead], [deal], "sales");
  assert.deepEqual(cards.map((r) => [r["id"], r["__table"]]), [["lead", "leads"], ["deal", "deals"]]);
  assert.equal(cards[0]?.["contact_id"], "contact");
  assert.equal(cards[1]?.["lead_id"], "linked");
  assert.equal(visibleFunnelCards([{ ...lead, funnel_id: "prospect" }], [{ ...deal, funnel_id: "prospect" }], "prospect").length, 2);
  assert.equal(visibleFunnelCards([{ ...lead, status: "convertido" }], [{ ...deal, status: "ganho" }], "sales").length, 0);
});
test("choosing or moving to SQL cannot skip mandatory qualification", () => {
  assert.throws(() => cardPlacement(funnels, stages, "prospect", SQL_STAGE_ID, "leads", "p"), /qualificação/);
  assert.equal(cardPlacement(funnels, stages, "prospect", SQL_STAGE_ID, "leads", SQL_STAGE_ID).stage_id, SQL_STAGE_ID);
});