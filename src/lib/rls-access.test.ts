import { after, test } from "node:test";
import { strict as assert } from "node:assert";
import postgres from "postgres";

const sql = postgres({ max: 1 });

type PolicyRow = {
  tablename: string;
  policyname: string;
  cmd: string;
  qual: string | null;
  with_check: string | null;
};

const SHARED_TABLES = [
  "activities",
  "ai_actions",
  "app_settings",
  "automation_rules",
  "companies",
  "contacts",
  "deal_products",
  "deals",
  "funnels",
  "goals",
  "lead_tags",
  "leads",
  "loss_reasons",
  "meeting_qualifications",
  "meetings",
  "message_templates",
  "products",
  "profiles",
  "stages",
  "tags",
  "tasks",
  "teams",
  "whatsapp_connections",
  "whatsapp_conversations",
  "whatsapp_messages",
  "whatsapp_quick_replies",
] as const;

async function policiesFor(table: string) {
  return sql<PolicyRow[]>`
    SELECT tablename, policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = ${table}
    ORDER BY policyname
  `;
}

function expressionFor(policy: PolicyRow) {
  return `${policy.qual ?? ""} ${policy.with_check ?? ""}`;
}

for (const table of SHARED_TABLES) {
  test(`${table}: every operation requires an authorized CRM role`, async () => {
    const policies = await policiesFor(table);
    assert.equal(policies.length, 4);
    assert.deepEqual(
      policies.map((policy) => policy.cmd).sort(),
      ["DELETE", "INSERT", "SELECT", "UPDATE"],
    );
    for (const policy of policies) {
      assert.match(expressionFor(policy), /is_crm_user/);
      assert.doesNotMatch(expressionFor(policy), /^\s*true\s*$/);
    }
  });
}

test("notifications: access is limited to their recipient or managers", async () => {
  const policies = await policiesFor("notifications");
  assert.equal(policies.length, 4);
  for (const policy of policies) {
    const expression = expressionFor(policy);
    assert.match(expression, /profile_id/);
    assert.match(expression, /can_view_all/);
    assert.doesNotMatch(expression, /^\s*true\s*$/);
  }
});

test("user roles: users can only list their own role unless they manage the team", async () => {
  const policies = await policiesFor("user_roles");
  const select = policies.find((policy) => policy.cmd === "SELECT");
  assert.ok(select);
  assert.match(expressionFor(select), /user_id/);
  assert.match(expressionFor(select), /can_view_all/);
  assert.doesNotMatch(expressionFor(select), /^\s*true\s*$/);
});

after(async () => {
  await sql.end();
});
