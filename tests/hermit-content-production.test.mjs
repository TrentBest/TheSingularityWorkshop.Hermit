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
    { segmentId: "experiment", title: "Experiment", purpose: "Show an actual inference.", toolCapabilityIds: ["neural.evaluate"] }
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

test("inference result must carry digests and identify inference rather than implied training", () => {
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: { modelId: "m", modelRevision: "1", inputDigest: "bad", outputDigest: digest, traceDigest: digest, executionKind: "inference" }
  })), /SHA-256 digest/);
  assert.throws(() => createHermitContentProductionEvent(event({
    evidence: { modelId: "m", modelRevision: "1", inputDigest: digest, outputDigest: digest, traceDigest: digest, executionKind: "training" }
  })), /records inference/);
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
    events: [{ ...focus, evidenceEventIds: ["missing"] }]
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
  }), /Commentary must reference/);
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
  const malformedPlan = { ...plan(), segments: [{ segmentId: "x", title: "x", purpose: "x" }] };
  assert.throws(() => createHermitContentProductionJournal({
    plan: malformedPlan,
    events: [{ ...event(), segmentId: "x" }]
  }), /production plan|segment/);
  assert.throws(() => createHermitContentProductionJournal({
    plan: plan(),
    events: [{ ...event(), sequence: 2 }]
  }), /contiguous/);
});
