import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorDraft } from "../src/hermit-creator-draft.js";
import { createHermitCreatorJournal, createHermitCreatorRevision, createHermitCreatorReview, parseHermitCreatorJournalJson } from "../src/hermit-creator-journal.js";

const draft = (body = "First draft.") => createHermitCreatorDraft({
  draftId: "article:tidal-mills", title: "The Patient Mathematics of the Tide",
  format: "field-note", body
});
const revision = (revisionId, parentRevisionId, body, createdAt) => createHermitCreatorRevision({
  revisionId, parentRevisionId, createdAt, changeSummary: "Creator-directed revision", draft: draft(body)
});

test("creates immutable revisions with a frozen content snapshot", () => {
  const first = revision("r1", null, "First draft.", "2026-12-06T10:00:00Z");
  assert.equal(first.recordType, "hermit.creator-revision/1");
  assert.equal(first.draft.body, "First draft.");
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.draft));
  assert.equal(first.draft.publication.status, "not-published");
  assert.equal(first.draft.rightsReview.status, "pending");
});

test("preserves legacy v1.0.0 creator drafts in immutable revision snapshots", () => {
  const legacy = createHermitCreatorDraft({
    draftId: "legacy:field-note", title: "Legacy Field Note",
    format: "field-note", body: "An existing v1.0.0 draft.",
    contractVersion: "1.0.0"
  });
  const snapshot = createHermitCreatorRevision({
    revisionId: "legacy-revision-1", createdAt: "2026-12-06T10:00:00Z", draft: legacy
  });
  assert.equal(snapshot.draft.contractVersion, "1.0.0");
  assert.equal(snapshot.draft.format, "field-note");
  const journal = createHermitCreatorJournal({ journalId: "legacy-journal", revisions: [snapshot] });
  const imported = parseHermitCreatorJournalJson(JSON.stringify(journal));
  assert.equal(imported.revisions[0].draft.contractVersion, "1.0.0");
  assert.equal(imported.revisions[0].draft.format, "field-note");
});

test("rejects malformed revision identity, timestamps, and hostile draft records", () => {
  assert.throws(() => revision("../r1", null, "x", "2026-12-06T10:00:00Z"), /unsupported characters/);
  assert.throws(() => revision("r1", null, "x", "not-a-date"), /timestamp/);
  const hostile = { ...draft() };
  Object.defineProperty(hostile, "title", { enumerable: true, get() { throw new Error("must not execute"); } });
  assert.throws(() => createHermitCreatorRevision({
    revisionId: "r1", createdAt: "2026-12-06T10:00:00Z", draft: hostile
  }), /accessors/);
});

test("creates host-authenticated review records without granting rights or publishing", () => {
  const review = createHermitCreatorReview({
    reviewId: "review-1", revisionId: "r1", reviewerRef: "host-reviewer:primary",
    decision: "accepted", reviewedAt: "2026-12-06T11:00:00Z", note: "Ready for the next host-controlled step."
  });
  assert.equal(review.recordType, "hermit.creator-review/1");
  assert.equal(review.decision, "accepted");
  assert.equal(Object.hasOwn(review, "rightsGranted"), false);
  assert.equal(Object.hasOwn(review, "publishApproved"), false);
  assert.throws(() => createHermitCreatorReview({
    reviewId: "r2", revisionId: "r1", reviewerRef: "host-reviewer:primary",
    decision: "published", reviewedAt: "2026-12-06T11:00:00Z"
  }), /Review decision/);
});

test("builds a linear immutable journal with reviews bound to exact revisions", () => {
  const first = revision("r1", null, "First draft.", "2026-12-06T10:00:00Z");
  const second = revision("r2", "r1", "Revised draft.", "2026-12-06T10:30:00Z");
  const review = createHermitCreatorReview({
    reviewId: "review-1", revisionId: "r1", reviewerRef: "host-reviewer:primary",
    decision: "changes-requested", reviewedAt: "2026-12-06T10:15:00Z"
  });
  const journal = createHermitCreatorJournal({ journalId: "journal-1", revisions: [first, second], reviews: [review] });
  assert.equal(journal.currentRevisionId, "r2");
  assert.deepEqual(journal.revisions.map(item => item.revisionId), ["r1", "r2"]);
  assert.equal(journal.reviews[0].revisionId, "r1");
  assert.ok(Object.isFrozen(journal));
  assert.ok(Object.isFrozen(journal.revisions));
  assert.ok(Object.isFrozen(journal.reviews));
  assert.equal(journal.revisions[1].draft.body, "Revised draft.");
  assert.equal(journal.revisions[1].draft.publication.status, "not-published");
});

test("rejects broken revision chains, duplicate IDs, orphan reviews, and empty journals", () => {
  const first = revision("r1", null, "First.", "2026-12-06T10:00:00Z");
  const second = revision("r2", null, "Second.", "2026-12-06T10:30:00Z");
  assert.throws(() => createHermitCreatorJournal({ journalId: "j", revisions: [first, second] }), /ordered parent-linked/);
  assert.throws(() => createHermitCreatorJournal({ journalId: "j", revisions: [first, first] }), /unique/);
  assert.throws(() => createHermitCreatorJournal({
    journalId: "j", revisions: [first],
    reviews: [{ reviewId: "orphan", revisionId: "missing", reviewerRef: "host:r", decision: "accepted", reviewedAt: "2026-12-06T11:00:00Z" }]
  }), /reference a revision/);
  assert.throws(() => createHermitCreatorJournal({ journalId: "j", revisions: [] }), /1 to 100/);
});

test("a creator acceptance remains distinct from rights clearance and publication", () => {
  const first = revision("r1", null, "Ready for review.", "2026-12-06T10:00:00Z");
  const accepted = createHermitCreatorReview({
    reviewId: "review-accepted", revisionId: "r1", reviewerRef: "host-reviewer:primary",
    decision: "accepted", reviewedAt: "2026-12-06T11:00:00Z"
  });
  const journal = createHermitCreatorJournal({ journalId: "j", revisions: [first], reviews: [accepted] });
  assert.equal(journal.revisions[0].draft.rightsReview.status, "pending");
  assert.equal(journal.revisions[0].draft.publication.status, "not-published");
});


test("exports and imports a validated journal without changing its meaning", () => {
  const first = revision("r1", null, "First.", "2026-12-06T10:00:00Z");
  const second = revision("r2", "r1", "Second.", "2026-12-06T10:30:00Z");
  const review = createHermitCreatorReview({
    reviewId: "review-1", revisionId: "r1", reviewerRef: "host:reviewer",
    decision: "changes-requested", reviewedAt: "2026-12-06T10:15:00Z"
  });
  const original = createHermitCreatorJournal({ journalId: "journal-1", revisions: [first, second], reviews: [review] });
  const imported = parseHermitCreatorJournalJson(JSON.stringify(original));
  assert.deepEqual(imported, original);
  assert.ok(Object.isFrozen(imported.revisions[0].draft));
});

test("rejects malformed, unsupported, oversized, and authority-escalating imports", () => {
  assert.throws(() => parseHermitCreatorJournalJson("{"), /valid JSON/);
  assert.throws(() => parseHermitCreatorJournalJson(" ".repeat(2 * 1024 * 1024 + 1)), /2 MiB/);
  assert.throws(() => parseHermitCreatorJournalJson(JSON.stringify({ recordType: "other" })), /supported/);
  const first = revision("r1", null, "First.", "2026-12-06T10:00:00Z");
  const journal = createHermitCreatorJournal({ journalId: "j", revisions: [first] });
  const escalated = JSON.parse(JSON.stringify(journal));
  escalated.revisions[0].draft.publication.status = "published";
  assert.throws(() => parseHermitCreatorJournalJson(JSON.stringify(escalated)), /authority and review states/);
  const stalePointer = JSON.parse(JSON.stringify(journal));
  stalePointer.currentRevisionId = "other";
  assert.throws(() => parseHermitCreatorJournalJson(JSON.stringify(stalePointer)), /current revision pointer/);
});


test("retains exact per-stage model provenance through immutable journal export and import", () => {
  const modelProvenance = {
    profileId: "local-creative", adapterId: "openai-responses", modelId: "configured-model",
    modelRevision: "provider-revision", providerRequestId: "request-456",
    responseStatus: "succeeded", completedAt: "2026-12-15T05:00:00.000Z"
  };
  const evidencedDraft = createHermitCreatorDraft({
    draftId: "evidenced:note", title: "An Evidenced Field Note", format: "field-note",
    body: "A creator-reviewed-later field note.",
    modelTrace: [
      { stage: "topic", characters: 18, modelProvenance },
      { stage: "creation", characters: 34, modelProvenance: null }
    ]
  });
  const first = createHermitCreatorRevision({
    revisionId: "evidenced-r1", createdAt: "2026-12-15T05:01:00.000Z", draft: evidencedDraft
  });
  const original = createHermitCreatorJournal({ journalId: "evidenced-journal", revisions: [first] });
  const imported = parseHermitCreatorJournalJson(JSON.stringify(original));
  assert.deepEqual(imported, original);
  assert.equal(imported.revisions[0].draft.provenance.modelTrace[0].modelProvenance.providerRequestId, "request-456");
  assert.ok(Object.isFrozen(imported.revisions[0].draft.provenance.modelTrace));
  const tampered = JSON.parse(JSON.stringify(original));
  tampered.revisions[0].draft.provenance.modelTrace[0].modelProvenance.apiKey = "secret";
  assert.throws(() => parseHermitCreatorJournalJson(JSON.stringify(tampered)), /unsupported/);
});
