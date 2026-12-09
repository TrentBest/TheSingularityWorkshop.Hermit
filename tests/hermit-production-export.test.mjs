import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { createReachProductionJournal } from "../assets/hermit-production-export.js";
import { createHermitCreatorDraftFromProduction } from "../src/hermit-content-production-draft.js";

const sourceRevisions = { hermit: "a".repeat(40), gestures: "8ee61dc6bf07cc5dca072d6e7b91601ae9e807e8", neuralNetworks: "5b8c9163c8f33e3d5c26940942d96cb9316b9e2c", visualize: "4f0ad4a7762b860459455416dbc45d52c9e88611", fsmApi: "c8f7c8fd02f383f71254f36fd7231a2cc72214a1", microBundleDomain: "45a355251591ad2c679cbaa019e3ad5e322f7409" };

const evidence = () => ({
  adapterSchemaVersion: 1,
  modelVersion: "planar-reach-proposal-v1",
  observationContractVersion: 1,
  scenarioId: "hermit-reach-fixture",
  episodeId: "browser-reach",
  seed: 42,
  inputStepIndex: 0,
  targetShoulderAngleRadians: 0.8,
  targetElbowAngleRadians: -0.4,
  shoulderErrorRadians: 0.8,
  elbowErrorRadians: -0.4,
  rawShoulderCorrectionRadians: 0.4,
  rawElbowCorrectionRadians: -0.2,
  boundedShoulderCorrectionRadians: 0.12,
  boundedElbowCorrectionRadians: -0.12,
  maximumCorrectionRadiansPerStep: 0.12,
  requestedShoulderTargetRadians: 0.12,
  requestedElbowTargetRadians: -0.12,
  gesturesAcceptedShoulderTargetRadians: 0.05,
  gesturesAcceptedElbowTargetRadians: -0.05,
  achievedShoulderAngleRadians: 0.05,
  achievedElbowAngleRadians: -0.05,
  achievedEndEffectorX: 1.99,
  achievedEndEffectorY: 0.05,
  outputStepIndex: 1,
  deltaTimeSeconds: 0.1,
  traceCaptured: true,
  traceTruncated: false,
  traceRecords: [
    { nodeId: "joint-errors", outputPort: "values", values: [0.8, -0.4] },
    { nodeId: "joint-proposals", outputPort: "pre-activation", values: [0.4, -0.2] }
  ],
  validationElapsedTicks: 100,
  inferenceElapsedTicks: 200,
  commandMappingElapsedTicks: 50,
  gesturesAdvanceElapsedTicks: 75
});

async function sha256(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await webcrypto.subtle.digest("SHA-256", bytes);
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

test("projects one actual reach step into a validated, non-canonical production journal", async () => {
  const journal = await createReachProductionJournal(evidence(), {
    cryptoProvider: webcrypto,
    now: () => Date.parse("2026-12-09T07:15:00.000Z"),
    sourceRevisions
  });

  assert.equal(journal.recordType, "hermit.content-production-journal/1");
  assert.equal(journal.plan.narrativeAuthority, "local-outline");
  assert.equal(journal.plan.storyPlanRef, null);
  assert.equal(journal.plan.budgets.maxToolCalls, 0);
  assert.equal(journal.events.length, 3);
  assert.deepEqual(journal.events.map(item => item.kind), [
    "inference-result", "focus-selected", "commentary"
  ]);

  const inference = journal.events[0];
  assert.equal(inference.evidence.executionKind, "inference");
  assert.equal(inference.evidence.modelRevision, "planar-reach-proposal-v1");
  assert.deepEqual(inference.evidence.sourceRevisions, sourceRevisions);
  assert.deepEqual(inference.evidence.targetJointAngles, [0.8, -0.4]);
  assert.deepEqual(inference.evidence.observedJointState, [0, 0]);
  assert.equal(inference.evidence.inputDigest, await sha256([0.8, -0.4]));
  assert.equal(inference.evidence.outputDigest, await sha256([0.4, -0.2]));
  assert.equal(inference.evidence.traceDigest, await sha256(evidence().traceRecords));
  assert.deepEqual(inference.evidence.gesturesAcceptedTargets, [0.05, -0.05]);
  assert.deepEqual(inference.evidence.achievedJointState, [0.05, -0.05]);
  assert.equal(journal.events[1].evidenceEventIds[0], inference.eventId);
  assert.deepEqual(journal.events[2].evidenceEventIds, [inference.eventId, journal.events[1].eventId]);
  assert.match(journal.events[2].narration, /not a trained policy or physical simulation/);
  assert.ok(Object.isFrozen(journal));
  assert.ok(Object.isFrozen(journal.events[0].evidence.traceRecords));

  const draft = createHermitCreatorDraftFromProduction({
    journal,
    draftId: "draft-reach-export-1"
  });
  assert.equal(draft.status, "draft");
  assert.equal(draft.publication.status, "not-published");
  assert.equal(draft.creatorReview.status, "pending");
  assert.equal(draft.rightsReview.status, "pending");
  assert.match(draft.body, /Narrative authority: local non-canonical outline/);
  assert.match(draft.body, new RegExp(sourceRevisions.gestures));
  assert.match(draft.body, new RegExp(sourceRevisions.neuralNetworks));
  assert.match(draft.body, /not a trained policy or physical simulation/);
  assert.match(draft.body, /text-only creator draft/);
});

test("rejects stale step pairs, missing trace capture, malformed trace, and non-finite outputs", async () => {
  const stale = evidence();
  stale.outputStepIndex = 3;
  await assert.rejects(() => createReachProductionJournal(stale, { cryptoProvider: webcrypto, sourceRevisions }));

  const noTrace = evidence();
  noTrace.traceCaptured = false;
  await assert.rejects(() => createReachProductionJournal(noTrace, { cryptoProvider: webcrypto, sourceRevisions }));

  const malformedTrace = evidence();
  malformedTrace.traceRecords[0].values[0] = Number.NaN;
  await assert.rejects(() => createReachProductionJournal(malformedTrace, { cryptoProvider: webcrypto, sourceRevisions }));

  const invalidOutput = evidence();
  invalidOutput.rawShoulderCorrectionRadians = Infinity;
  await assert.rejects(() => createReachProductionJournal(invalidOutput, { cryptoProvider: webcrypto, sourceRevisions }));
});

test("fails closed when Web Crypto SHA-256 is unavailable", async () => {
  await assert.rejects(() => createReachProductionJournal(evidence(), {
    cryptoProvider: {},
    now: () => Date.parse("2026-12-09T07:15:00.000Z"),
    sourceRevisions
  }), /Web Crypto SHA-256 is required/);
});

test("requires full source revisions for the host and both pinned dependencies", async () => {
  await assert.rejects(() => createReachProductionJournal(evidence(), {
    cryptoProvider: webcrypto,
    sourceRevisions: { hermit: "a".repeat(40), gestures: "not-a-sha", neuralNetworks: "c".repeat(40) }
  }), /full lowercase Git commit SHA/);
});

test("keeps evidence source pins aligned with the Pages build checkouts", () => {
  const workflow = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.ok(workflow.includes("ref: " + sourceRevisions.gestures));
  assert.ok(workflow.includes("ref: " + sourceRevisions.neuralNetworks));
  assert.ok(workflow.includes("ref: " + sourceRevisions.visualize));
  assert.ok(workflow.includes("ref: " + sourceRevisions.fsmApi));
  assert.ok(workflow.includes("ref: " + sourceRevisions.microBundleDomain));
  assert.ok(workflow.includes("__HERMIT_SOURCE_REVISION__"));
  assert.ok(workflow.includes("__GESTURES_SOURCE_REVISION__"));
  assert.ok(workflow.includes("__NEURALNETWORKS_SOURCE_REVISION__"));
});
