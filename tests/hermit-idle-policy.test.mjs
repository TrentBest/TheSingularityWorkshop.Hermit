import test from "node:test";
import assert from "node:assert/strict";
import { evaluateHermitIdlePolicy } from "../src/hermit-idle-policy.js";

const budget = Object.freeze({
  expiresAtMs: 10_000, maxActions: 3, actionsUsed: 1,
  maxDistanceMetres: 2, maxEnergyUnits: 5
});
const activity = Object.freeze({
  userSpoke: false, criticalInteraction: false, paused: false, capabilityRevoked: false
});
const candidate = Object.freeze({
  id: "inspect-lathe", kind: "watch-machine", distanceMetres: 1, energyUnits: 2,
  reversible: true, mutatesProject: false, requiresExternalEffect: false, requiresApproval: false
});

test("admits a reversible, local, bounded idle observation", () => {
  assert.deepEqual(evaluateHermitIdlePolicy({
    nowMs: 1_000, budget, activity, candidate
  }), {
    mode: "idle", reason: "safe-bounded-idle-candidate",
    candidateId: "inspect-lathe", remainingActions: 2
  });
});

test("human activity, pause, critical work and revoked capability preempt idle", () => {
  for (const [key, reason] of [
    ["userSpoke", "user-interrupted"], ["criticalInteraction", "critical-interaction"],
    ["paused", "paused-by-host"], ["capabilityRevoked", "capability-revoked"]
  ]) {
    const result = evaluateHermitIdlePolicy({
      nowMs: 1_000, budget, activity: { ...activity, [key]: true }, candidate
    });
    assert.equal(result.mode, "yield");
    assert.equal(result.reason, reason);
    assert.equal(result.candidateId, null);
  }
});

test("project edits, external effects, approval and non-reversible actions are never idle", () => {
  for (const [patch, reason] of [
    [{ mutatesProject: true }, "project-mutation-forbidden-during-idle"],
    [{ requiresExternalEffect: true }, "external-effect-forbidden-during-idle"],
    [{ requiresApproval: true }, "approval-required-during-idle"],
    [{ reversible: false }, "idle-action-not-reversible"]
  ]) {
    const result = evaluateHermitIdlePolicy({
      nowMs: 1_000, budget, activity, candidate: { ...candidate, ...patch }
    });
    assert.equal(result.mode, "rest");
    assert.equal(result.reason, reason);
  }
});

test("unknown action kinds and exhausted budgets fail closed", () => {
  assert.equal(evaluateHermitIdlePolicy({
    nowMs: 1_000, budget, activity, candidate: { ...candidate, kind: "publish-video" }
  }).mode, "rest");
  assert.equal(evaluateHermitIdlePolicy({
    nowMs: 10_000, budget, activity, candidate
  }).reason, "idle-time-budget-exhausted");
  assert.equal(evaluateHermitIdlePolicy({
    nowMs: 1_000, budget: { ...budget, actionsUsed: 3 }, activity, candidate
  }).reason, "idle-action-budget-exhausted");
});

test("rejects accessor-backed, non-plain and unknown input fields", () => {
  const accessorActivity = { ...activity };
  Object.defineProperty(accessorActivity, "userSpoke", { enumerable: true, get: () => false });
  assert.throws(() => evaluateHermitIdlePolicy({
    nowMs: 1_000, budget, activity: accessorActivity, candidate
  }), /plain data record/);
  assert.throws(() => evaluateHermitIdlePolicy({
    nowMs: 1_000, budget: { ...budget, surprise: true }, activity, candidate
  }), /unsupported field/);
  assert.throws(() => evaluateHermitIdlePolicy({
    nowMs: 1_000, budget, activity, candidate: Object.create({ ...candidate })
  }), /plain data record/);
});
