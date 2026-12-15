import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorDraft, createHermitCreatorDraftFromSession } from "../src/hermit-creator-draft.js";

const source = {
  id: "source-1", title: "Tidal mill survey", url: "https://example.org/tidal-mills",
  snippet: "A short source excerpt.", sourceName: "Example Archive",
  retrievedAt: "2026-12-06T00:00:00.000Z", previewUrl: "https://example.org/tidal-mills.jpg"
};

test("packages a Hermit creation as an immutable, unpublished creator draft", () => {
  const draft = createHermitCreatorDraft({
    draftId: "work:tidal-mills-001", title: "The Patient Mathematics of the Tide",
    description: "A field note about tidal mills.", format: "field-note",
    body: "The tide is a clock that never needed hands.", sources: [source], audienceIntent: "private"
  });
  assert.equal(draft.contractVersion, "1.1.0");
  assert.equal(draft.status, "draft");
  const tutorial = createHermitCreatorDraft({
    draftId: "tutorial:creator-network", title: "Publishing a Workshop tutorial",
    format: "tutorial", body: "Step-by-step tutorial content."
  });
  assert.equal(tutorial.format, "tutorial");
  assert.equal(tutorial.contractVersion, "1.1.0");
  assert.throws(() => createHermitCreatorDraft({
    draftId: "legacy:unsupported", title: "Legacy format",
    format: "tutorial", body: "Not valid in v1.",
    contractVersion: "1.0.0"
  }), /selected.*version/);
  assert.equal(draft.publication.status, "not-published");
  assert.equal(draft.authorship.agent, "Hermit");
  assert.equal(draft.creatorReview.status, "pending");
  assert.equal(draft.rightsReview.status, "pending");
  assert.equal(draft.provenance.sourceClaimsVerified, false);
  assert.deepEqual(draft.provenance.sources[0], source);
  assert.ok(Object.isFrozen(draft));
  assert.ok(Object.isFrozen(draft.provenance.sources));
  assert.ok(Object.isFrozen(draft.provenance.sources[0]));
});

test("supports a local draft without research references or publication intent", () => {
  const draft = createHermitCreatorDraft({ draftId: "draft-2", title: "An Unreferenced Sketch", body: "A small original thought." });
  assert.deepEqual(draft.provenance.sources, []);
  assert.equal(draft.audienceIntent, null);
  assert.equal(draft.publication.status, "not-published");
});

test("rejects unsafe, duplicate, malformed, or accessor-backed source references", () => {
  assert.throws(() => createHermitCreatorDraft({
    draftId: "x", title: "Unsafe", body: "Text", sources: [{ ...source, url: "http://example.org" }]
  }), /HTTPS/);
  assert.throws(() => createHermitCreatorDraft({
    draftId: "x", title: "Duplicate", body: "Text", sources: [source, source]
  }), /unique/);
  const hostile = { id: "x", url: "https://example.org", snippet: "" };
  Object.defineProperty(hostile, "title", { enumerable: true, get() { throw new Error("must not run"); } });
  assert.throws(() => createHermitCreatorDraft({
    draftId: "x", title: "Hostile", body: "Text", sources: [hostile]
  }), /accessor-backed/);
});

test("rejects invalid identifiers, oversized content, unsupported formats and audience values", () => {
  assert.throws(() => createHermitCreatorDraft({ draftId: "../escape", title: "x", body: "x" }), /unsupported characters/);
  assert.throws(() => createHermitCreatorDraft({ draftId: "x", title: "x".repeat(181), body: "x" }), /Title/);
  assert.throws(() => createHermitCreatorDraft({ draftId: "x", title: "x", body: "x".repeat(12001) }), /Body/);
  assert.throws(() => createHermitCreatorDraft({ draftId: "x", title: "x", body: "x", format: "channel-publication" }), /Format/);
  assert.throws(() => createHermitCreatorDraft({ draftId: "x", title: "x", body: "x", audienceIntent: "world-readable-now" }), /Audience intent/);
});

test("does not infer rights, creator identity, verification, or publication from possession of a draft", () => {
  const draft = createHermitCreatorDraft({ draftId: "x", title: "x", body: "x" });
  assert.equal(Object.hasOwn(draft, "creatorIdentity"), false);
  assert.equal(Object.hasOwn(draft, "rightsGranted"), false);
  assert.equal(draft.rightsReview.status, "pending");
  assert.equal(draft.provenance.sourceClaimsVerified, false);
  assert.equal(draft.publication.status, "not-published");
});


test("converts an existing creative-session result into a reviewable creator draft", () => {
  const draft = createHermitCreatorDraftFromSession({
    session: { creation: "A finished field note.", sources: [source] },
    draftId: "session-1", title: "A Field Note", format: "field-note"
  });
  assert.equal(draft.body, "A finished field note.");
  assert.equal(draft.provenance.sources[0].id, "source-1");
  assert.equal(draft.publication.status, "not-published");
});


test("preserves immutable per-stage provider provenance in the creator draft", () => {
  const modelProvenance = {
    profileId: "local-creative", adapterId: "openai-responses", modelId: "configured-model",
    modelRevision: "provider-revision", providerRequestId: "request-123",
    responseStatus: "succeeded", completedAt: "2026-12-15T05:00:00.000Z"
  };
  const draft = createHermitCreatorDraftFromSession({
    session: {
      creation: "A finished field note.", sources: [],
      trace: [
        { stage: "environment-observation", sourceKind: "fixture", environmentId: "workshop", revision: 1, visibleObjects: 0 },
        { stage: "topic", characters: 24, modelProvenance },
        { stage: "research", sources: 0 },
        { stage: "creation", characters: 24, modelProvenance: null }
      ]
    },
    draftId: "session-provenance-1", title: "A Field Note"
  });
  assert.deepEqual(draft.provenance.modelTrace, [
    { stage: "topic", characters: 24, modelProvenance: {
      ...modelProvenance, completedAt: new Date(modelProvenance.completedAt).toISOString()
    }},
    { stage: "creation", characters: 24, modelProvenance: null }
  ]);
  assert.ok(Object.isFrozen(draft.provenance.modelTrace));
  assert.ok(Object.isFrozen(draft.provenance.modelTrace[0]));
  assert.ok(Object.isFrozen(draft.provenance.modelTrace[0].modelProvenance));
});

test("rejects malformed, unordered, accessor-backed, or secret-bearing model trace entries", () => {
  const valid = {
    stage: "topic", characters: 12, modelProvenance: {
      profileId: "profile", adapterId: "adapter", modelId: "model",
      modelRevision: null, providerRequestId: null,
      responseStatus: "succeeded", completedAt: "2026-12-15T05:00:00.000Z"
    }
  };
  assert.throws(() => createHermitCreatorDraft({
    draftId: "bad-trace", title: "Bad trace", body: "Text",
    modelTrace: [valid, { stage: "creation", characters: 12, modelProvenance: null }, { stage: "reflection", characters: 12, modelProvenance: null }]
  }), /complete reflection\/revision pairs/);
  const secret = { ...valid.modelProvenance, apiKey: "never" };
  assert.throws(() => createHermitCreatorDraft({
    draftId: "secret-trace", title: "Secret trace", body: "Text",
    modelTrace: [{ ...valid }, { stage: "creation", characters: 12, modelProvenance: secret }]
  }), /unsupported/);
  const accessor = { stage: "topic", characters: 12, modelProvenance: null };
  Object.defineProperty(accessor, "characters", { enumerable: true, get() { throw new Error("must not run"); } });
  assert.throws(() => createHermitCreatorDraft({
    draftId: "accessor-trace", title: "Accessor trace", body: "Text",
    modelTrace: [accessor, { stage: "creation", characters: 12, modelProvenance: null }]
  }), /accessor-backed/);
});
