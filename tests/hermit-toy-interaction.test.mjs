import test from "node:test";
import assert from "node:assert/strict";
import {
  createToyInteractionRequest,
  validateToyInteractionRequest,
  createToyInteractionAdapter
} from "../src/hermit-toy-interaction.js";

const makeRequest = (sequence = 1, sceneRevision = 7) => createToyInteractionRequest({
  sessionId: "workshop-test-session", sequence, rigId: "dragon",
  toyId: "wind-ribbons", sceneRevision
});
const providers = (overrides = {}) => ({
  getActiveRig: async () => ({ id: "dragon", capabilities: ["physics", "gestures"] }),
  getSceneRevision: async () => 7,
  authorizeInteraction: async () => ({ allowed: true }),
  requestInteraction: async ({ request }) => ({ accepted: true, requestId: request.requestId }),
  ...overrides
});

test("requests are immutable, session-scoped, sequential, and require Physics plus Gestures", () => {
  const request = makeRequest();
  assert.equal(request.schema, "hermit.toy-interaction-request.v1");
  assert.equal(request.requestId, "toy:workshop-test-session:1");
  assert.deepEqual(request.requiredCapabilities, ["physics", "gestures"]);
  assert.equal(Object.isFrozen(request), true);
  assert.equal(validateToyInteractionRequest(request).requestId, request.requestId);
  assert.throws(() => createToyInteractionRequest({ ...request, rigId: "snake", toyId: "wind-ribbons" }), /not available/);
  assert.throws(() => makeRequest(0), /sequence/);
  assert.throws(() => createToyInteractionRequest({ ...request, sessionId: "" }), /session ID/);
});

test("request validation rejects forged schemas, IDs, sequence, and weakened requirements", () => {
  const request = makeRequest();
  assert.equal(validateToyInteractionRequest({ ...request, schema: "forged" }), null);
  assert.equal(validateToyInteractionRequest({ ...request, requestId: "other" }), null);
  assert.equal(validateToyInteractionRequest({ ...request, sequence: 2 }), null);
  assert.equal(validateToyInteractionRequest({ ...request, requiredCapabilities: [] }), null);
  assert.equal(validateToyInteractionRequest({ ...request, rigId: "dog" }), null);
});

test("adapter rejects replayed and out-of-order requests per session", async () => {
  const adapter = createToyInteractionAdapter(providers());
  assert.equal((await adapter.request(makeRequest(2))).status, "accepted-by-host");
  const replay = await adapter.request(makeRequest(2));
  assert.equal(replay.reason, "replayed-or-out-of-order-request");
  assert.equal((await adapter.request(makeRequest(1))).status, "rejected");
  assert.equal((await adapter.request(makeRequest(3))).status, "accepted-by-host");
});

test("adapter fails closed for wrong rig, missing capabilities, and stale scene", async () => {
  const wrongRig = createToyInteractionAdapter(providers({
    getActiveRig: async () => ({ id: "dog", capabilities: ["physics", "gestures"] })
  }));
  assert.equal((await wrongRig.request(makeRequest())).reason, "active-rig-mismatch");
  const noPhysics = createToyInteractionAdapter(providers({
    getActiveRig: async () => ({ id: "dragon", capabilities: ["gestures"] })
  }));
  assert.deepEqual((await noPhysics.request(makeRequest())).missing, ["physics"]);
  const stale = createToyInteractionAdapter(providers({ getSceneRevision: async () => 8 }));
  assert.equal((await stale.request(makeRequest())).reason, "stale-scene-revision");
});

test("authorization is mandatory and denied requests never reach the provider", async () => {
  let calls = 0;
  const denied = createToyInteractionAdapter(providers({
    authorizeInteraction: async () => ({ allowed: false }),
    requestInteraction: async () => { calls += 1; }
  }));
  assert.equal((await denied.request(makeRequest())).status, "denied");
  assert.equal(calls, 0);
  await assert.rejects(async () => createToyInteractionAdapter({
    getActiveRig: async () => ({}), getSceneRevision: async () => 7,
    requestInteraction: async () => ({})
  }), /authorization/);
});

test("adapter rechecks mutable host state after authorization", async () => {
  let revision = 7;
  const adapter = createToyInteractionAdapter(providers({
    getSceneRevision: async () => revision,
    authorizeInteraction: async () => { revision = 8; return { allowed: true }; },
    requestInteraction: async () => { throw new Error("must not dispatch"); }
  }));
  assert.equal((await adapter.request(makeRequest())).reason, "host-state-changed-before-dispatch");
});

test("host submission is not accepted without a matching receipt", async () => {
  const unconfirmed = createToyInteractionAdapter(providers({
    requestInteraction: async () => ({ accepted: true, requestId: "wrong" })
  }));
  assert.equal((await unconfirmed.request(makeRequest())).status, "unconfirmed");
  const accepted = createToyInteractionAdapter(providers());
  assert.equal((await accepted.request(makeRequest())).status, "accepted-by-host");
});

test("adapter contains provider failures and rejects invalid payloads before host calls", async () => {
  let calls = 0;
  const adapter = createToyInteractionAdapter(providers({
    getActiveRig: async () => { throw new Error("private host detail"); },
    requestInteraction: async () => { calls += 1; }
  }));
  assert.equal((await adapter.request(makeRequest())).stage, "resolve-host-state");
  assert.equal((await adapter.request({ ...makeRequest(), requestId: "forged" })).status, "rejected");
  assert.equal(calls, 0);
});
