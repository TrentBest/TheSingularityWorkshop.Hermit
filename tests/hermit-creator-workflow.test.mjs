import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorWorkflow, createHermitCreatorJournalFromWorkflow } from "../src/hermit-creator-workflow.js";

test("runs a creative session and packages its source-linked result as an unpublished creator draft", async () => {
  const source = {
    title: "A short archive note",
    url: "https://example.org/archive",
    snippet: "An excerpt supplied by the host research adapter."
  };
  const stages = [];
  const result = await createHermitCreatorWorkflow({
    maxRevisions: 0,
    draftMetadata: {
      draftId: "hermit-work:archive-note-001",
      title: "The Quiet Machinery of an Archive",
      format: "field-note",
      audienceIntent: "private"
    },
    research: { research: async () => [source] },
    generateText: async request => {
      stages.push(request.purpose);
      return request.purpose === "topic"
        ? "How archives preserve fragile knowledge."
        : "A field note about the quiet machinery of an archive.";
    }
  });

  assert.deepEqual(stages, ["topic", "creation"]);
  assert.equal(result.session.topic, "How archives preserve fragile knowledge.");
  assert.equal(result.draft.title, "The Quiet Machinery of an Archive");
  assert.equal(result.draft.body, result.session.creation);
  assert.equal(result.draft.provenance.sources[0].title, source.title);
  assert.equal(result.draft.creatorReview.status, "pending");
  assert.equal(result.draft.rightsReview.status, "pending");
  assert.equal(result.draft.publication.status, "not-published");
  assert.equal(result.draft.provenance.sourceClaimsVerified, false);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.draft));
});

test("validates host draft metadata before invoking the model", async () => {
  let modelCalls = 0;
  await assert.rejects(createHermitCreatorWorkflow({
    draftMetadata: { draftId: "x", title: "x", publishNow: true },
    generateText: async () => { modelCalls += 1; return "A topic."; }
  }), /unsupported, hidden, or accessor-backed/);
  await assert.rejects(createHermitCreatorWorkflow({
    draftMetadata: { draftId: "x" },
    generateText: async () => { modelCalls += 1; return "A topic."; }
  }), /requires a host-supplied draftId and title/);
  assert.equal(modelCalls, 0);
});

test("rejects accessor-backed draft metadata without invoking getters", async () => {
  let invoked = false;
  const metadata = { draftId: "x" };
  Object.defineProperty(metadata, "title", {
    enumerable: true,
    get() { invoked = true; throw new Error("must not run"); }
  });
  await assert.rejects(createHermitCreatorWorkflow({
    draftMetadata: metadata,
    generateText: async () => "A topic."
  }), /accessor-backed/);
  assert.equal(invoked, false);
});

test("does not package a failed creative session or continue after cancellation", async () => {
  await assert.rejects(createHermitCreatorWorkflow({
    draftMetadata: { draftId: "x", title: "x" },
    generateText: async () => { throw new Error("provider unavailable"); }
  }), /provider unavailable/);

  const controller = new AbortController();
  await assert.rejects(createHermitCreatorWorkflow({
    draftMetadata: { draftId: "x", title: "x" },
    signal: controller.signal,
    generateText: async request => {
      if (request.purpose === "topic") controller.abort();
      return "A topic.";
    }
  }), /cancelled|aborted/i);
});


test("hands a completed workflow draft into an immutable initial creator journal", async () => {
  const workflow = await createHermitCreatorWorkflow({
    maxRevisions: 0,
    draftMetadata: { draftId: "draft:episode-01", title: "A Workshop Dispatch" },
    generateText: async request => request.purpose === "topic"
      ? "A dispatch about the Workshop."
      : "The Workshop is a place where ideas become useful things."
  });
  const journal = createHermitCreatorJournalFromWorkflow({
    workflow,
    journalId: "journal:episode-01",
    revisionId: "revision:episode-01:1",
    createdAt: "2026-12-13T23:45:00Z"
  });

  assert.equal(journal.currentRevisionId, "revision:episode-01:1");
  assert.equal(journal.revisions.length, 1);
  assert.equal(journal.revisions[0].draft.body, workflow.draft.body);
  assert.equal(journal.revisions[0].draft.creatorReview.status, "pending");
  assert.equal(journal.revisions[0].draft.rightsReview.status, "pending");
  assert.equal(journal.revisions[0].draft.publication.status, "not-published");
  assert.ok(Object.isFrozen(journal));
  assert.ok(Object.isFrozen(journal.revisions[0].draft));
});

test("journal handoff rejects incomplete or accessor-backed workflow envelopes", () => {
  assert.throws(() => createHermitCreatorJournalFromWorkflow({
    workflow: { draft: {} },
    journalId: "j", revisionId: "r", createdAt: "2026-12-13T23:45:00Z"
  }), /only data-backed session and draft fields/);

  const workflow = { session: {}, draft: {} };
  Object.defineProperty(workflow, "hidden", { value: true });
  assert.throws(() => createHermitCreatorJournalFromWorkflow({
    workflow, journalId: "j", revisionId: "r", createdAt: "2026-12-13T23:45:00Z"
  }), /only data-backed session and draft fields/);
});

test("journal handoff rejects accessor-backed workflow fields without invoking getters", () => {
  let invoked = false;
  const workflow = { session: {} };
  Object.defineProperty(workflow, "draft", {
    enumerable: true,
    get() { invoked = true; throw new Error("must not run"); }
  });

  assert.throws(() => createHermitCreatorJournalFromWorkflow({
    workflow, journalId: "j", revisionId: "r", createdAt: "2026-12-13T23:45:00Z"
  }), /only data-backed session and draft fields/);
  assert.equal(invoked, false);
});

test("journal handoff rejects symbol-backed workflow fields", () => {
  const workflow = { session: {}, draft: {} };
  workflow[Symbol("untrusted")] = true;
  assert.throws(() => createHermitCreatorJournalFromWorkflow({
    workflow, journalId: "j", revisionId: "r", createdAt: "2026-12-13T23:45:00Z"
  }), /only data-backed session and draft fields/);
});
