import test from "node:test";
import assert from "node:assert/strict";
import { validatePortableBotIntent } from "../src/portable-bot-intent-validator.js";

test("portable intent constraint variants reject fields belonging to the other variant", () => {
  const intent = {
    schema: "hermit.portable-bot-intent",
    version: "0.1.0",
    intentId: "urn:example:constraint-variant",
    goals: [{
      id: "scout",
      capability: "bot.strategy.scouting-policy",
      capabilityVersion: "1.0",
      parameters: {},
      priority: 10
    }],
    constraints: [{ kind: "budget", name: "actions", maximum: 5, capability: "bot.strategy.scouting-policy" }]
  };
  const result = validatePortableBotIntent(intent);
  assert.equal(result.valid, false);
  assert.ok(result.diagnostics.some(item => item.code === "unknown-field" && item.path === "constraints[0].capability"));
});
