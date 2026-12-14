import { test } from "node:test";
import { strict as assert } from "node:assert";
import { canRemoveFunnel, funnelSaveError, nextPosition, SQL_STAGE_ID, WON_STAGE_ID } from "./funnel-management";

test("additional empty funnels can be removed", () => {
  assert.equal(canRemoveFunnel("33333333-3333-4333-8333-333333333333", 0), true);
});
test("funnels with cards cannot be removed", () => {
  assert.equal(canRemoveFunnel("33333333-3333-4333-8333-333333333333", 1), false);
});
test("integrated funnels remain protected", () => {
  assert.equal(canRemoveFunnel("11111111-1111-4111-8111-111111111111", 0), false);
  assert.equal(canRemoveFunnel("22222222-2222-4222-8222-222222222222", 0), false);
});
test("a new stage is appended after existing positions", () => {
  assert.equal(nextPosition([{ position: 0 }, { position: 5 }, { position: 2 }]), 6);
  assert.equal(nextPosition([]), 0);
});
test("qualification and won stages use stable identifiers", () => {
  assert.equal(SQL_STAGE_ID, "a0df6b84-7c70-4fd8-88bb-ce1a3d861bf1");
  assert.equal(WON_STAGE_ID, "0d646224-d3f2-4d6f-b589-b2d634f0eefb");
});
test("funnel permission failures explain how to restore access", () => {
  const message = funnelSaveError({ code: "42501", message: "permission denied for table funnels" }, "funil");
  assert.match(message, /Seu acesso não permite/);
  assert.match(message, /administrador/);
});
test("funnel network failures preserve the entered data", () => {
  assert.match(funnelSaveError(new Error("Failed to fetch"), "funil"), /dados digitados foram mantidos/);
});
test("duplicate funnel failures ask for another name", () => {
  assert.match(funnelSaveError({ code: "23505" }, "funil"), /Escolha outro nome/);
});
