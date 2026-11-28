import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validatePortableBotIntent } from "../src/portable-bot-intent-validator.js";

const fixtures = JSON.parse(await readFile(new URL("./fixtures/portable-bot-intent.fixtures.json", import.meta.url), "utf8"));

test("portable intent validator accepts the supported structural and cross-field fixtures", () => {
  for (const fixture of fixtures.valid) {
    const result = validatePortableBotIntent(fixture.intent);
    assert.equal(result.valid, true, `${fixture.name}: ${JSON.stringify(result.diagnostics)}`);
    assert.deepEqual(result.diagnostics, []);
    assert.ok(Object.isFrozen(result));
    assert.ok(Object.isFrozen(result.diagnostics));
  }
});

test("portable intent validator rejects each adversarial fixture with a stable diagnostic code", () => {
  for (const fixture of fixtures.invalid) {
    const result = validatePortableBotIntent(fixture.intent);
    assert.equal(result.valid, false, `${fixture.name} unexpectedly passed`);
    assert.ok(
      result.diagnostics.some(diagnostic => diagnostic.code === fixture.code),
      `${fixture.name}: expected ${fixture.code}, got ${JSON.stringify(result.diagnostics)}`
    );
  }
});

test("portable intent validator reports all missing branch references and never mutates input", () => {
  const intent = structuredClone(fixtures.valid[1].intent);
  intent.branches[0].goals = ["missing-a", "missing-b"];
  const before = JSON.stringify(intent);
  const result = validatePortableBotIntent(intent);
  assert.deepEqual(
    result.diagnostics.filter(item => item.code === "unknown-goal-reference").map(item => item.path),
    ["branches[0].goals[0]", "branches[0].goals[1]"]
  );
  assert.equal(JSON.stringify(intent), before);
});

test("portable intent validator rejects malformed top-level values without throwing", () => {
  for (const value of [null, [], "intent", 42]) {
    const result = validatePortableBotIntent(value);
    assert.equal(result.valid, false);
    assert.equal(result.diagnostics[0].code, "invalid-object");
  }
});
