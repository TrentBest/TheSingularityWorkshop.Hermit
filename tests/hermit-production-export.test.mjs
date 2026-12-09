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
  occurredAtUtc: "2026-12-09T07:15:00.000Z",
  seed: 42,
  occurredAtUtc: "2026-12-09T07:15:00.000Z",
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

const diagram = () => ({
  svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img"><polygon data-entity-id="101" data-representation="near" points="0,0 1,1 2,2"/><polygon data-entity-id="303" data-representation="near" points="2,2 3,3 4,4"/></svg>',
  backend: "Visualize.SvgVisualizerBackend",
  execution: "CPU/static SVG",
  gpuExecution: false,
  wasPresented: false,
  drawCommandCount: 2,
  startedAtUtc: "2026-12-09T07:15:00.010Z",
  completedAtUtc: "2026-12-09T07:15:00.015Z"
});

const diagram = () => ({
  svg: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><polygon data-entity-id="101" points="0,0 10,0 10,10"/></svg>',
  backend: "Visualize.SvgVisualizerBackend",
  execution: "CPU/static SVG",
  gpuExecution: false,
  wasPresented: false,
  drawCommandCount: 3,
  startedAtUtc: "2026-12-09T07:15:00.001Z",
  completedAtUtc: "2026-12-09T07:15:00.002Z"
});

async function sha256Text(value) {
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await webcrypto.subtle.digest("SHA-256", bytes);
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

async function sha256Text(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await webcrypto.subtle.digest("SHA-256", bytes);
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

test("projects one actual reach step and Visualize artifact into a validated production journal", async () => {
  const journal = await createReachProductionJournal(evidence(), diagram(), {
    cryptoProvider: webcrypto,
    sourceRevisions
  });

  assert.equal(journal.recordType, "hermit.content-production-journal/1");
  assert.equal(journal.plan.narrativeAuthority, "local-outline");
  assert.equal(journal.plan.storyPlanRef, null);
  assert.equal(journal.plan.budgets.maxToolCalls, 0);
  assert.equal(journal.events.length, 6);
  assert.deepEqual(journal.events.map(item => item.kind), [
    "inference-result", "focus-selected", "tool-invocation", "tool-result", "verification", "commentary"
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
  const invocation = journal.events[2];
  const result = journal.events[3];
  const verification = journal.events[4];
  assert.equal(invocation.evidence.capabilityId, "visualize.svg.render");
  assert.equal(invocation.evidence.capabilityVersion, sourceRevisions.visualize);
  assert.equal(result.causationId, invocation.eventId);
  assert.equal(result.outcome, "succeeded");
  assert.equal(result.evidence.artifactRefs[0].revision, sourceRevisions.visualize);
  assert.equal(result.evidence.artifactRefs[0].digest, await sha256Text(diagram().svg));
  assert.equal(verification.causationId, result.eventId);
  assert.equal(verification.outcome, "verified");
  assert.deepEqual(journal.events[5].evidenceEventIds, [inference.eventId, journal.events[1].eventId, result.eventId, verification.eventId]);
  assert.match(journal.events[5].narration, /not a trained policy or physical simulation/);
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
  assert.match(draft.body, new RegExp(sourceRevisions.visualize));
  assert.match(draft.body, new RegExp(sourceRevisions.fsmApi));
  assert.match(draft.body, new RegExp(sourceRevisions.microBundleDomain));
  assert.match(draft.body, /visualize.svg.render/);
  assert.match(draft.body, /image\\/svg\\+xml/);
  assert.match(draft.body, /not a trained policy or physical simulation/);
  assert.match(draft.body, /text-only creator draft/);
});

test("rejects stale step pairs, missing trace capture, malformed trace, and non-finite outputs", async () => {
  const stale = evidence();
  stale.outputStepIndex = 3;
  await assert.rejects(() => createReachProductionJournal(stale, diagram(), { cryptoProvider: webcrypto, sourceRevisions }));

  const noTrace = evidence();
  noTrace.traceCaptured = false;
  await assert.rejects(() => createReachProductionJournal(noTrace, diagram(), { cryptoProvider: webcrypto, sourceRevisions }));

  const malformedTrace = evidence();
  malformedTrace.traceRecords[0].values[0] = Number.NaN;
  await assert.rejects(() => createReachProductionJournal(malformedTrace, diagram(), { cryptoProvider: webcrypto, sourceRevisions }));

  const invalidOutput = evidence();
  invalidOutput.rawShoulderCorrectionRadians = Infinity;
  await assert.rejects(() => createReachProductionJournal(invalidOutput, diagram(), { cryptoProvider: webcrypto, sourceRevisions }));
});

test("fails closed when Web Crypto SHA-256 is unavailable", async () => {
  await assert.rejects(() => createReachProductionJournal(evidence(), diagram(), {
    cryptoProvider: {},
    sourceRevisions
  }), /Web Crypto SHA-256 is required/);
});

test("requires full source revisions for the host and both pinned dependencies", async () => {
  await assert.rejects(() => createReachProductionJournal(evidence(), diagram(), {
    cryptoProvider: webcrypto,
    sourceRevisions: { ...sourceRevisions, gestures: "not-a-sha" }
  }), /full lowercase Git commit SHA/);
});

test("rejects active or mismatched Visualize SVG artifacts before journal creation", async () => {
  const active = diagram();
  active.svg = '<svg><script>alert(1)</script><polygon data-entity-id="1"/></svg>';
  await assert.rejects(() => createReachProductionJournal(evidence(), active, {
    cryptoProvider: webcrypto,
    sourceRevisions
  }), /active or unsupported markup/);

  const wrongBackend = diagram();
  wrongBackend.gpuExecution = true;
  await assert.rejects(() => createReachProductionJournal(evidence(), wrongBackend, {
    cryptoProvider: webcrypto,
    sourceRevisions
  }), /CPU static SVG backend/);

  const futureDiagram = diagram();
  futureDiagram.startedAtUtc = "2026-12-09T07:15:00.000Z";
  futureDiagram.completedAtUtc = "2026-12-09T07:15:00.002Z";
  await assert.rejects(() => createReachProductionJournal(evidence(), futureDiagram, {
    cryptoProvider: webcrypto,
    sourceRevisions
  }), /cannot precede the inference/);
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

test("rejects unsafe, mislabelled, presented, or chronologically stale SVG artifacts", async () => {
  const unsafe = diagram();
  unsafe.svg = unsafe.svg.replace("<svg", "<svg><script>");
  await assert.rejects(() => createReachProductionJournal(evidence(), unsafe, {
    cryptoProvider: webcrypto, sourceRevisions
  }), /active or unsupported markup/);

  const wrongBackend = diagram();
  wrongBackend.backend = "SomeOtherBackend";
  await assert.rejects(() => createReachProductionJournal(evidence(), wrongBackend, {
    cryptoProvider: webcrypto, sourceRevisions
  }), /CPU static SVG backend/);

  const presented = diagram();
  presented.wasPresented = true;
  await assert.rejects(() => createReachProductionJournal(evidence(), presented, {
    cryptoProvider: webcrypto, sourceRevisions
  }), /no presentation/);

  const stale = diagram();
  stale.startedAtUtc = "2026-12-09T07:14:59.000Z";
  await assert.rejects(() => createReachProductionJournal(evidence(), stale, {
    cryptoProvider: webcrypto, sourceRevisions
  }), /cannot precede the inference evidence/);
});
