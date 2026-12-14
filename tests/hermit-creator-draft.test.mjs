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
