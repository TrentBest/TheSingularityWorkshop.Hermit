import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorWorkflow } from "../src/hermit-creator-workflow.js";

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
