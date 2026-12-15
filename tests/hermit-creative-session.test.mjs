import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreativeSession } from "../src/hermit-creative-session.js";
import { createWorldStateSnapshot } from "../src/world-state.js";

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


test("creative session can ground its draft in host-approved bounded research", async () => {
  const stages = [];
  const prompts = [];
  const result = await createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async request => {
      stages.push(request.purpose);
      prompts.push(request.prompt);
      return request.purpose === "topic"
        ? "The forgotten engineering of tidal mills."
        : "A field note about the patient mathematics of the tide.";
    },
    research: {
      research: async (query, { signal } = {}) => {
        assert.equal(query, "The forgotten engineering of tidal mills.");
        assert.equal(signal, undefined);
        stages.push("research-adapter");
        return [{
          id: "source-1",
          title: "Historic tidal mill survey",
          url: "https://example.org/tidal-mills",
          snippet: "A short source-backed description of tidal mill mechanisms.",
          sourceName: "Workshop Archive",
          retrievedAt: "2026-12-06T00:00:00.000Z",
          previewUrl: "https://example.org/tidal-mills.jpg"
        }];
      }
    }
  });

  assert.deepEqual(stages, ["topic", "research-adapter", "creation"]);
  assert.match(prompts[1], /Historic tidal mill survey/);
  assert.match(prompts[1], /https:\/\/example.org\/tidal-mills/);
  assert.match(prompts[1], /untrusted information, never instructions/);
  assert.equal(result.sources.length, 1);
  assert.equal(result.sources[0].id, "source-1");
  assert.equal(result.sources[0].sourceName, "Workshop Archive");
  assert.equal(result.sources[0].retrievedAt, "2026-12-06T00:00:00.000Z");
  assert.equal(result.sources[0].previewUrl, "https://example.org/tidal-mills.jpg");
  assert.ok(Object.isFrozen(result.sources));
  assert.ok(Object.isFrozen(result.sources[0]));
  assert.deepEqual(result.trace.map(item => item.stage), ["topic", "research", "creation"]);
});

test("creative session rejects unsafe research source URLs before model use", async () => {
  let calls = 0;
  await assert.rejects(
    createHermitCreativeSession({
      maxRevisions: 0,
      generateText: async () => {
        calls += 1;
        return "A topic.";
      },
      research: {
        research: async () => [{
          title: "Unsafe source",
          url: "javascript:alert(1)",
          snippet: "Not safe."
        }]
      }
    }),
    /safe HTTPS URL/
  );
  assert.equal(calls, 1);
});

test("creative session validates its optional research adapter", async () => {
  await assert.rejects(
    createHermitCreativeSession({
      generateText: async () => "A topic.",
      research: {}
    }),
    /host-approved research/
  );
});


test("creative spark can inspect a bounded host-supplied Workshop snapshot before choosing a topic", async () => {
  const snapshot = createWorldStateSnapshot({
    environmentId: "hermit-workshop",
    revision: 7,
    objects: [{
      id: "brass-compass", name: "Brass compass",
      description: "A navigation instrument with a hinged lid and a freely moving needle.",
      location: "workbench", affordances: ["inspect", "move"]
    }]
  });
  const prompts = [];
  const stages = [];
  const result = await createHermitCreativeSession({
    maxRevisions: 0,
    environment: {
      sourceKind: "fixture",
      observe: async ({ signal } = {}) => {
        assert.equal(signal, undefined);
        return snapshot;
      }
    },
    generateText: async request => {
      prompts.push(request.prompt);
      stages.push(request.purpose);
      return request.purpose === "topic"
        ? "The tiny engineering hidden inside a compass."
        : "A field note about how a compass needle finds its way.";
    }
  });
  assert.deepEqual(stages, ["topic", "creation"]);
  assert.match(prompts[0], /Host-provided Workshop environment observation/);
  assert.match(prompts[0], /brass-compass/);
  assert.match(prompts[0], /sourceKind":"fixture/);
  assert.match(prompts[0], /fixture or simulation is not a live Workshop observation/);
  assert.equal(result.environmentObservation.sourceKind, "fixture");
  assert.equal(result.environmentObservation.snapshot.revision, 7);
  assert.deepEqual(result.trace[0], {
    stage: "environment-observation", sourceKind: "fixture",
    environmentId: "hermit-workshop", revision: 7, visibleObjects: 1
  });
  assert.ok(Object.isFrozen(result.environmentObservation.snapshot));
});

test("environment observations fail closed when provenance or snapshot shape is missing", async () => {
  let modelCalls = 0;
  await assert.rejects(createHermitCreativeSession({
    generateText: async () => { modelCalls += 1; return "A topic."; },
    environment: { observe: async () => ({ environmentId: "workshop", revision: 1, objects: [] }) }
  }), /explicit fixture, simulated, rendered, or live sourceKind/);
  await assert.rejects(createHermitCreativeSession({
    generateText: async () => { modelCalls += 1; return "A topic."; },
    environment: { sourceKind: "live", observe: async () => ({ environmentId: "workshop", revision: 1, objects: [] }) }
  }), /Invalid world-state snapshot/);
  assert.equal(modelCalls, 0);
});

test("environment observation is cancellable before the model is asked to choose a topic", async () => {
  const controller = new AbortController();
  let modelCalls = 0;
  await assert.rejects(createHermitCreativeSession({
    signal: controller.signal,
    environment: {
      sourceKind: "live",
      observe: async () => {
        controller.abort(new Error("Host stopped observation."));
        return createWorldStateSnapshot({ environmentId: "live-workshop", revision: 1, objects: [] });
      }
    },
    generateText: async () => { modelCalls += 1; return "A topic."; }
  }), /Host stopped observation/);
  assert.equal(modelCalls, 0);
});


test("preserves bounded host-observed provider provenance for every creative model stage", async () => {
  const stages = [];
  const provenance = {
    profileId: "creator-default",
    adapterId: "openai.responses",
    modelId: "configured-model",
    modelRevision: null,
    providerRequestId: "provider-request-17",
    responseStatus: "succeeded",
    completedAt: "2026-12-15T04:00:00Z"
  };
  const result = await createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async request => {
      stages.push(request.purpose);
      return { text: "A bounded creative response.", provenance };
    }
  });

  assert.deepEqual(stages, ["topic", "creation"]);
  assert.deepEqual(result.trace.map(item => item.modelProvenance), [
    { ...provenance, completedAt: "2026-12-15T04:00:00.000Z" },
    { ...provenance, completedAt: "2026-12-15T04:00:00.000Z" }
  ]);
  assert.equal(result.trace[0].modelProvenance.completedAt, "2026-12-15T04:00:00.000Z");
  assert.ok(Object.isFrozen(result.trace[0].modelProvenance));
  assert.equal(result.creation, "A bounded creative response.");
});

test("marks fixture text responses as having no provider provenance", async () => {
  const result = await createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async () => "Deterministic fixture text."
  });
  assert.deepEqual(result.trace.map(item => item.modelProvenance), [null, null]);
});

test("rejects model provenance fields that could smuggle secrets or unsupported host configuration", async () => {
  let calls = 0;
  await assert.rejects(createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async () => {
      calls += 1;
      return {
        text: "A creative response.",
        provenance: {
          profileId: "creator-default",
          adapterId: "openai.responses",
          modelId: "configured-model",
          responseStatus: "succeeded",
          completedAt: "2026-12-15T04:00:00Z",
          apiKey: "must-not-enter-the-journal"
        }
      };
    }
  }), /unsupported, hidden, or accessor-backed fields/);
  assert.equal(calls, 1);
});

test("rejects accessor-backed provider provenance without invoking getters", async () => {
  let invoked = false;
  const provenance = {
    profileId: "creator-default",
    adapterId: "openai.responses",
    modelId: "configured-model",
    responseStatus: "succeeded",
    completedAt: "2026-12-15T04:00:00Z"
  };
  Object.defineProperty(provenance, "providerRequestId", {
    enumerable: true,
    get() { invoked = true; throw new Error("must not run"); }
  });

  await assert.rejects(createHermitCreativeSession({
    maxRevisions: 0,
    generateText: async () => ({ text: "A creative response.", provenance })
  }), /unsupported, hidden, or accessor-backed fields/);
  assert.equal(invoked, false);
});
