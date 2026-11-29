import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreativeSession } from "../src/hermit-creative-session.js";

test("Hermit chooses a topic, creates, reflects, and revises through the injected model", async () => {
  const calls = [];
  const stages = [];
  const responses = [
    "A forgotten lighthouse that used moonlight to signal migrating birds.",
    "THE MOONKEEPER'S SIGNAL\nA field note about a lighthouse whose pale mirror...",
    "The bird migration is only implied. Make the birds' response more vivid and connect it to the lighthouse keeper.",
    "THE MOONKEEPER'S SIGNAL\nAt the first silver flash, the migrating birds turned..."
  ];
  const result = await createHermitCreativeSession({
    generateText: async request => {
      calls.push(request);
      return responses[calls.length - 1];
    },
    onStage: stage => stages.push(stage)
  });

  assert.equal(calls.length, 4);
  assert.deepEqual(stages, ["topic", "creation", "reflection", "revision"]);
  assert.match(calls[0].prompt, /genuinely random spark/);
  assert.match(calls[1].prompt, /A forgotten lighthouse/);
  assert.match(calls[3].prompt, /Make the birds' response more vivid/);
  assert.match(result.creation, /migrating birds turned/);
  assert.equal(result.revisions.length, 1);
  assert.deepEqual(result.trace.map(item => item.stage), stages);
});

test("Hermit can create without a revision when explicitly configured", async () => {
  const responses = ["An unexpected topic.", "A small creative piece."];
  const result = await createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async () => responses.shift()
  });
  assert.equal(result.creation, "A small creative piece.");
  assert.equal(result.critique, "");
  assert.deepEqual(result.revisions, []);
  assert.equal(result.trace.length, 2);
});

test("creative iteration is bounded", async () => {
  await assert.rejects(
    createHermitCreativeSession({ generateText: async () => "ok", maxRevisions: 3 }),
    RangeError
  );
});

test("a missing model adapter is not replaced by fake content", async () => {
  await assert.rejects(createHermitCreativeSession(), /host-supplied generateText model adapter/);
});

test("empty model output fails rather than inventing a topic or creation", async () => {
  await assert.rejects(
    createHermitCreativeSession({ generateText: async () => "  " }),
    /empty or oversized topic/
  );
});

test("cancellation is checked between model turns", async () => {
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(
    createHermitCreativeSession({
      signal: controller.signal,
      generateText: async () => {
        calls += 1;
        controller.abort(new Error("Stopped by host."));
        return "A topic.";
      }
    }),
    /Stopped by host/
  );
  assert.equal(calls, 1);
});
