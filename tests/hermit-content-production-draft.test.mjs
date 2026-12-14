import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorDraftFromProduction } from "../src/hermit-content-production-draft.js";
import { createHermitContentProductionJournal, createHermitContentProductionPlan } from "../src/hermit-content-production.js";

const digest = "sha-256:" + "b".repeat(64);
const sourceRevisions = { hermit: "a".repeat(40), gestures: "b".repeat(40), neuralNetworks: "c".repeat(40), visualize: "d".repeat(40), fsmApi: "e".repeat(40), microBundleDomain: "f".repeat(40) };
function productionJournal({ narrativeAuthority = "local-outline", format = "tutorial" } = {}) {
  // The StoryBuilder reference below is a synthetic shape fixture only; no live StoryBuilder plan DTO/adapter exists.
  const plan = createHermitContentProductionPlan({
    productionId: "production-draft-1",
    title: "A neural network, explained by making",
    objective: "Explain a bounded inference result without claiming training.",
    format,
    narrativeAuthority,
    storyPlanRef: narrativeAuthority === "storybuilder" ? {
      storyId: "story-neural",
      planId: "episode-1",
      revision: "4",
      sourceRevision: "a".repeat(40)
    } : null,
    segments: [
      { segmentId: "opening", title: "Opening", purpose: "Set the question." },
      { segmentId: "experiment", title: "Experiment", purpose: "Explain the measured result.", toolCapabilityIds: ["diagram.render"] }
    ],
    budgets: { maxToolCalls: 2, maxDurationMs: 30_000 }
  });
  const inference = {
    eventId: "inference-1", sequence: 1, kind: "inference-result", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:00.000Z", summary: "The reference graph evaluated.",
    evidence: { modelId: "dense-demo", modelRevision: "2", inputDigest: digest, outputDigest: digest, traceDigest: digest, executionKind: "inference", sourceRevisions }
  };
  const commentary = {
    eventId: "commentary-1", sequence: 2, kind: "commentary", segmentId: "experiment",
    occurredAt: "2026-12-08T00:00:01.000Z", summary: "Explain the inference result.",
    narration: "The graph produced this output during inference; this is not evidence of training.",
    evidenceEventIds: ["inference-1"]
  };
  return createHermitContentProductionJournal({ plan, events: [inference, commentary] });
}

test("production journal becomes an unpublished text draft with pinned story and evidence lineage", () => {
  const draft = createHermitCreatorDraftFromProduction({ journal: productionJournal(), draftId: "draft-production-1" });
  assert.equal(draft.status, "draft");
  assert.equal(draft.format, "tutorial");
  assert.equal(draft.publication.status, "not-published");
  assert.equal(draft.creatorReview.status, "pending");
  assert.equal(draft.rightsReview.status, "pending");
  assert.match(draft.body, /Narrative authority: local non-canonical outline/);
  assert.match(draft.body, /The graph produced this output during inference/);
  assert.match(draft.body, /inference-1/);
  assert.match(draft.body, /sha-256:/);
  assert.match(draft.body, /sources=Hermit@a{40}; Gestures@b{40}; NeuralNetworks@c{40}; Visualize@d{40}; FSM_API@e{40}; MicroBundleDomain@f{40}/);
  assert.match(draft.body, /contains no generated media bytes/);
});

test("production-to-draft handoff preserves each declared production content format", () => {
  const cases = [
    ["tutorial", "tutorial"],
    ["podcast", "podcast-script"],
    ["video", "video-script"],
    ["interactive-experience", "interactive-concept"],
    ["other", "other"]
  ];
  for (const [productionFormat, draftFormat] of cases) {
    const draft = createHermitCreatorDraftFromProduction({
      journal: productionJournal({ format: productionFormat }),
      draftId: "draft-format-" + productionFormat
    });
    assert.equal(draft.format, draftFormat, productionFormat);
    assert.equal(draft.contractVersion, "1.1.0");
  }
});

test("production-to-draft handoff preserves a host-supplied StoryBuilder reference fixture", () => {
  const draft = createHermitCreatorDraftFromProduction({
    journal: productionJournal({ narrativeAuthority: "storybuilder" }),
    draftId: "draft-story-reference-fixture"
  });
  assert.match(draft.body, /story-neural \/ episode-1 revision 4/);
  assert.match(draft.body, /source a{40}/);
});

test("production-to-draft handoff rejects journals without evidence-linked narration", () => {
  const source = productionJournal();
  const journal = createHermitContentProductionJournal({
    plan: source.plan,
    events: [source.events[0]]
  });
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal,
    draftId: "draft-no-commentary"
  }), /commentary event/);
});

test("production-to-draft handoff rejects inconsistent journal envelope metadata", () => {
  const journal = productionJournal();
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal: { ...journal, lastSequence: journal.lastSequence + 1 },
    draftId: "draft-inconsistent-envelope"
  }), /envelope is inconsistent/);
});

test("production-to-draft handoff revalidates the journal rather than trusting forged records", () => {
  const journal = productionJournal();
  const altered = {
    ...journal,
    events: journal.events.map((event, index) => index === 1 ? { ...event, evidenceEventIds: ["missing"] } : event)
  };
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal: altered,
    draftId: "draft-forged"
  }), /earlier event/);
});

test("production-to-draft handoff rejects a forged journal envelope", () => {
  const journal = productionJournal();
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal: { ...journal, lastSequence: 999 },
    draftId: "draft-forged-envelope"
  }), /envelope is inconsistent/);
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal: { ...journal, productionId: "another-production" },
    draftId: "draft-wrong-production"
  }), /envelope is inconsistent/);
});

test("production-to-draft handoff rejects an oversized rendered draft instead of truncating evidence", () => {
  const journal = productionJournal();
  const longNarration = "x".repeat(2000);
  const events = Array.from({ length: 8 }, (_, index) => ({
    ...journal.events[1],
    eventId: "commentary-" + index,
    sequence: index + 2,
    occurredAt: new Date(Date.parse(journal.events[0].occurredAt) + (index + 1) * 1000).toISOString(),
    narration: longNarration,
    evidenceEventIds: ["inference-1"]
  }));
  const bounded = createHermitContentProductionJournal({ plan: journal.plan, events: [journal.events[0], ...events] });
  assert.throws(() => createHermitCreatorDraftFromProduction({
    journal: bounded,
    draftId: "draft-too-large"
  }), /Body must contain/);
});

test("Creator Workbench exposes the production-journal-to-draft handoff", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../creator-workbench.html", import.meta.url), "utf8");
  const script = await readFile(new URL("../assets/hermit-creator-workbench.js", import.meta.url), "utf8");
  assert.match(html, /id="production-journal-file"/);
  assert.match(html, /Continue from a production trace/);
  assert.match(script, /createHermitCreatorDraftFromProduction/);
  assert.match(script, /importProductionJournal/);
  assert.match(script, /createHermitCreatorJournal\(\{/);
});
