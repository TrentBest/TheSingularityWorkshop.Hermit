import test from "node:test";
import assert from "node:assert/strict";
import {
  createHermitContentProductionEvent,
  createHermitContentProductionJournal,
  createHermitContentProductionPlan
} from "../src/hermit-content-production.js";

const digest = "sha-256:" + "a".repeat(64);
const plan = () => createHermitContentProductionPlan({
  productionId: "episode-001",
  title: "A neural network, explained by making",
  objective: "Teach one real Workshop building block through a narrated demonstration.",
  format: "podcast",
  narrativeAuthority: "storybuilder",
  storyPlanRef: {
    storyId: "story-neural-intro",
    planId: "episode-plan-001",
    revision: "3",
    sourceRevision: "a".repeat(40)
  },
  segments: [
    { segmentId: "opening", title: "Opening", purpose: "Explain the question.", narrationIntent: "Welcome the listener." },
    { segmentId: "experiment", title: "Experiment", purpose: "Show an actual inference.", toolCapabilityIds: ["neural.evaluate", "diagram.render"] }
  ],
  acceptanceCriteria: ["The output is from the exact evaluated model revision."],
  budgets: { maxToolCalls: 4, maxDurationMs: 120000 }
});

const event = (overrides = {}) => ({
  eventId: "event-" + (overrides.sequence ?? 1),
  sequence: 1,
  kind: "inference-result",
  segmentId: "experiment",
  occurredAt: "2026-12-08T00:00:00.000Z",
  summary: "The reference graph evaluated successfully.",
  evidence: {
    modelId: "dense-relu-demo",
    modelRevision: "1",
    inputDigest: digest,
    outputDigest: digest,
    traceDigest: digest,
    executionKind: "inference"
  },
  ...overrides
});

test("production plan snapshots a revision-bound StoryBuilder plan and bounded segments", () => {
  const input = {
    productionId: "episode-001",
    title: "A neural network, explained by making",
    objective: "Teach one real Workshop building block.",
    narrativeAuthority: "storybuilder",
    storyPlanRef: { storyId: "story-1", planId: "plan-1", revision: "2", sourceRevision: "b".repeat(40) },
    segments: [{ segmentId: "opening", title: "Opening", purpose: "Set the scene." }]
  };
  const result = createHermitContentProductionPlan(input);
  input.segments[0].title = "Tampered";
  assert.equal(result.segments[0].title, "Opening");
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.segments[0]));
  assert.equal(result.narrativeAuthority, "storybuilder");
});

test("local outline cannot claim a StoryBuilder reference", () => {
  assert.throws(() => createHermitContentProductionPlan({
    productionId: "local-1", title: "Local", objective: "Test",
    narrativeAuthority: "local-outline",
    storyPlanRef: { storyId: "fiction", planId: "fiction", revision: "1", sourceRevision: "a".repeat(40) },
    segments: [{ segmentId: "one", title: "One", purpose: "Test" }]
  }), /must not claim a canonical StoryBuilder/);
});

test("production plan rejects duplicate segment IDs and invalid budgets", () => {
  assert.throws(() => createHermitContentProductionPlan({
    productionId: "bad", title: "Bad", objective: "Bad",
    segments: [
      { segmentId: "same", title: "One", purpose: "One" },
      { segmentId: "same", title: "Two", purpose: "Two" }
    ]
  }), /unique/);
  assert.throws(() => createHermitContentProductionPlan({
    productionId: "bad", title: "Bad", objective: "Bad",
    segments: [{ segmentId: "one", title: "One", purpose: "One" }],
    budgets: { maxToolCalls: 999 }
  }), /maxToolCalls/);
});

test("production event timestamps require an unambiguous ISO 8601 instant", () => {
  assert.doesNotThrow(() => createHermitContentProductionEvent(event({
    occurredAt: "2026-12-08T01:30:00+01:30"
  })));
  for (const occurredAt of [
    "2026-12-08",
    "2026-12-08T00:00:00",
    "2026-02-30T00:00:00Z",
    "2026-12-08T24:00:00Z",
    "2026-12-08T00:00:00+25:00"
  ]) {
    assert.throws(() => createHermitContentProductionEvent(event({ occurredAt })), /ISO 8601 timestamp/);
  }
});

test("inference result must carry digests and identify inference rather than implied training", () => {
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: { modelId: "m", modelRevision: "1", inputDigest: "bad", outputDigest: digest, traceDigest: digest, executionKind: "inference" }
  })), /SHA-256 digest/);
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: { modelId: "m", modelRevision: "1", inputDigest: digest, outputDigest: digest, traceDigest: digest, executionKind: "training" }
  })), /records inference/);
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: { modelId: "m", modelRevision: "1", inputDigest: digest, outputDigest: digest, traceDigest: digest, executionKind: "inference", untrustedExtra: "not part of the contract" }
  })), /unsupported fields/);
});

test("inference execution details use a bounded versioned reach-evidence shape", () => {
  const executionDetails = {
    adapterSchemaVersion: 1,
    observationContractVersion: 1,
    scenarioId: "scenario-1",
    episodeId: "episode-1",
    seed: 7,
    inputStepIndex: 1,
    outputStepIndex: 2,
    inputValues: [0.1, 0.2],
    targetJointAngles: [0.8, -0.4],
    observedJointState: [0, 0],
    rawOutputValues: [0.4, -0.2],
    boundedOutputValues: [0.05, -0.05],
    maximumCorrectionRadiansPerStep: 0.05,
    requestedTargets: [0.8, -0.4],
    gesturesAcceptedTargets: [0.05, -0.05],
    achievedJointState: [0.05, -0.05],
    achievedEndEffectorPosition: [0.9, 0.1],
    deltaTimeSeconds: 0.016,
    traceCaptured: true,
    traceTruncated: false,
    traceRecords: [],
    diagnostics: { validationTicks: 1, inferenceTicks: 2, commandMappingTicks: 3, gesturesAdvanceTicks: 4 }
  };
  assert.doesNotThrow(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      executionDetails
    }
  })));
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      executionDetails: { ...executionDetails, untrustedExtra: true }
    }
  })), /declared reach-evaluation evidence shape/);
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      executionDetails: { ...executionDetails, rawOutputValues: [0.1, Number.NaN] }
    }
  })), /bounded JSON data without cycles/);
});

test("inference evidence optionally validates an exact source-revision set", () => {
  const sourceRevisions = {
    hermit: "a".repeat(40),
    gestures: "b".repeat(40),
    neuralNetworks: "c".repeat(40),
    visualize: "d".repeat(40),
    fsmApi: "e".repeat(40),
    microBundleDomain: "f".repeat(40)
  };
  assert.doesNotThrow(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      sourceRevisions
    }
  })));
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      sourceRevisions: { hermit: "a".repeat(40), gestures: "b".repeat(40), neuralNetworks: "c".repeat(40), visualize: "d".repeat(40), fsmApi: "e".repeat(40), microBundleDomain: "f".repeat(40), unexpected: "0".repeat(40) }
    }
  })), /identify Hermit, Gestures, NeuralNetworks, Visualize, FSM_API, and MicroBundleDomain exactly/);
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: {
      modelId: "m", modelRevision: "1", inputDigest: digest,
      outputDigest: digest, traceDigest: digest, executionKind: "inference",
      sourceRevisions: { hermit: "a".repeat(40), gestures: "b".repeat(40), neuralNetworks: "c".repeat(40), visualize: "d".repeat(40), fsmApi: "e".repeat(40), microBundleDomain: "not-a-sha" }
    }
  })), /full lowercase Git commit SHAs/);
});

test("focus selection must cite earlier inference/tool evidence", () => {
  const inference = event();
  const focus = {
    eventId: "focus", sequence: 2, kind: "focus-selected", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "Use the output as the episode focus.",
    evidenceEventIds: ["inference"]
  };
  const result = createHermitContentProductionJournal({
    plan: plan(),
    events: [ { ...inference, eventId: "inference" }, focus ]
  });
  assert.equal(result.events.length, 2);
  assert.ok(Object.isFrozen(result.events));
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(),
    events: [{ ...focus, sequence: 1, evidenceEventIds: ["missing"] }]
  }), /earlier event/);
});

test("tool results must match an exact prior invocation and successful results need artifacts", () => {
  const invocation = {
    eventId: "invoke", sequence: 1, kind: "tool-invocation", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Run the diagram renderer.",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest }
  };
  const result = {
    eventId: "result", sequence: 2, kind: "tool-result", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "The renderer returned an SVG.",
    causationId: "invoke", outcome: "succeeded",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest, artifactRefs: [{ artifactId: "svg-1", artifactType: "image/svg+xml", revision: "1", digest }] }
  };
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [invocation, { ...result, causationId: "wrong" }]
  }), /earlier event/);
  assert.throws(() => createHermitContentProductionEvent({
    ...invocation,
    evidence: { ...invocation.evidence, untrustedExtra: "must not cross the invocation contract" }
  }), /must contain only capability ID, version, and input digest/);
  assert.throws(() => createHermitContentProductionEvent({
    ...result, evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest, artifactRefs: [] }
  }), /at least one artifact/);
  const journal = createHermitContentProductionJournal({ plan: plan(), events: [invocation, result] });
  assert.equal(journal.events[1].causationId, "invoke");
});

test("commentary must cite earlier evidence and cannot invent an ungrounded result", () => {
  const commentary = {
    eventId: "voice", sequence: 2, kind: "commentary", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:02.000Z", summary: "Explain the measured result.",
    narration: "The model returned the documented output.", evidenceEventIds: ["inference"]
  };
  const journal = createHermitContentProductionJournal({
    plan: plan(),
    events: [{ ...event(), eventId: "inference" }, commentary]
  });
  assert.equal(journal.events[1].narration, commentary.narration);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [{ ...commentary, sequence: 1, evidenceEventIds: [] }]
  }), /Commentary must include narration/);
});

test("verification must follow a tool result; journal rejects unknown segments and duplicate IDs", () => {
  const invocation = {
    eventId: "invoke", sequence: 1, kind: "tool-invocation", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Render.",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest }
  };
  const result = {
    eventId: "result", sequence: 2, kind: "tool-result", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "SVG created.",
    causationId: "invoke", outcome: "succeeded",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest, artifactRefs: [{ artifactId: "svg-1", artifactType: "image/svg+xml", revision: "1", digest }] }
  };
  const verification = {
    eventId: "verified", sequence: 3, kind: "verification", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:02.000Z", summary: "SVG passed structural checks.",
    causationId: "result", outcome: "verified"
  };
  assert.equal(createHermitContentProductionJournal({ plan: plan(), events: [invocation, result, verification] }).lastSequence, 3);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [ { ...event(), segmentId: "not-in-plan" } ]
  }), /segment in the plan/);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [{ ...event(), eventId: "same" }, { ...event(), eventId: "same", sequence: 2 }]
  }), /unique/);
});

test("journal rejects tampered plan data and non-contiguous event sequences", () => {
  const malformedPlan = { ...plan(), budgets: { maxToolCalls: 999, maxDurationMs: 120000 } };
  assert.throws(() => createHermitContentProductionJournal({
    plan: malformedPlan,
    events: []
  }), /maxToolCalls/);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(),
    events: [{ ...event(), sequence: 2 }]
  }), /contiguous/);
});


test("production journal enforces declared tool capabilities and tool-call budgets", () => {
  const invocation = {
    eventId: "invoke", sequence: 1, kind: "tool-invocation", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Run the neural evaluator.",
    evidence: { capabilityId: "neural.evaluate", capabilityVersion: "1.0.0", inputDigest: digest }
  };
  assert.equal(createHermitContentProductionJournal({ plan: plan(), events: [invocation] }).events.length, 1);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(),
    events: [{ ...invocation, evidence: { ...invocation.evidence, capabilityId: "shell.execute" } }]
  }), /capability declared/);
  const zeroToolBudget = createHermitContentProductionPlan({
    productionId: "no-tools", title: "No tools", objective: "No tool execution.",
    budgets: { maxToolCalls: 0 },
    segments: [{ segmentId: "only", title: "Only", purpose: "Narrate only." }]
  });
  assert.throws(() => createHermitContentProductionJournal({
    plan: zeroToolBudget,
    events: [{ ...invocation, segmentId: "only" }]
  }), /tool-call budget/);
});

test("production journal enforces chronological events and total duration budget", () => {
  const boundedPlan = createHermitContentProductionPlan({
    productionId: "short", title: "Short production", objective: "Stay within a short duration.",
    budgets: { maxDurationMs: 1000 },
    segments: [{ segmentId: "only", title: "Only", purpose: "A bounded segment." }]
  });
  const first = {
    eventId: "first", sequence: 1, kind: "inference-result", segmentId: "only",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Inference completed.",
    evidence: { modelId: "model", modelRevision: "1", inputDigest: digest, outputDigest: digest, traceDigest: digest, executionKind: "inference" }
  };
  const second = {
    eventId: "second", sequence: 2, kind: "commentary", segmentId: "only",
    occurredAt: "2026-12-08T00:00:02.000Z", summary: "Explain the result.",
    evidenceEventIds: ["first"], narration: "The measured output is ready."
  };
  assert.throws(() => createHermitContentProductionJournal({
    plan: boundedPlan, events: [first, second]
  }), /duration budget/);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [
      { ...first, segmentId: "experiment", occurredAt: "2026-12-08T00:00:02.000Z" },
      { ...second, segmentId: "experiment", occurredAt: "2026-12-08T00:00:01.000Z" }
    ]
  }), /chronological/);
});

test("failed tool results cannot be described as verified", () => {
  const invocation = {
    eventId: "invoke-failed", sequence: 1, kind: "tool-invocation", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Run renderer.",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest }
  };
  const result = {
    eventId: "failed-result", sequence: 2, kind: "tool-result", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "Renderer failed.",
    causationId: "invoke-failed", outcome: "failed",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest, artifactRefs: [] }
  };
  const verification = {
    eventId: "false-verification", sequence: 3, kind: "verification", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:02.000Z", summary: "Cannot verify a failed result.",
    causationId: "failed-result", outcome: "verified"
  };
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [invocation, result, verification]
  }), /cannot be marked verified/);
});


test("tool results and verification cannot cross production-segment boundaries", () => {
  const invocation = {
    eventId: "segment-invoke", sequence: 1, kind: "tool-invocation", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "Render the diagram.",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest }
  };
  const result = {
    eventId: "segment-result", sequence: 2, kind: "tool-result", segmentId: "opening",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "The renderer returned an SVG.",
    causationId: "segment-invoke", outcome: "succeeded",
    evidence: { capabilityId: "diagram.render", capabilityVersion: "1.0.0", inputDigest: digest,
      artifactRefs: [{ artifactId: "svg-1", artifactType: "image/svg+xml", revision: "1", digest }] }
  };
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [invocation, result]
  }), /same production segment/);

  const sameSegmentResult = { ...result, segmentId: "experiment" };
  const crossSegmentVerification = {
    eventId: "segment-verification", sequence: 3, kind: "verification", segmentId: "opening",
    occurredAt: "2026-12-08T00:00:02.000Z", summary: "Verify the returned SVG.",
    causationId: "segment-result", outcome: "verified"
  };
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(), events: [invocation, sameSegmentResult, crossSegmentVerification]
  }), /same production segment/);
});
