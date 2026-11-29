import test from "node:test";
import assert from "node:assert/strict";
import {
  createToyInteractionRequest,
  validateToyInteractionRequest,
  createToyInteractionAdapter,
  createToyInteractionCapabilityProvider,
  createToyInteractionCompletionTracker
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

const toyCapabilityCatalog = () => ({
  version: 1,
  capabilities: [{
    id: "toy.interact", shell: "workshop", title: "Interact with toy",
    description: "Submit a validated physical toy interaction to the host.",
    risk: "consequential", approvalRequired: true, examples: ["Play with the selected toy"],
    inputSchema: {
      type: "object",
      properties: {
        requestId: { type: "string", maxLength: 160 },
        sessionId: { type: "string", maxLength: 96 },
        sequence: { type: "integer", minimum: 1 },
        rigId: { type: "string", maxLength: 32 },
        toyId: { type: "string", maxLength: 64 },
        sceneRevision: { type: "integer", minimum: 1 }
      },
      required: ["requestId", "sessionId", "sequence", "rigId", "toyId", "sceneRevision"],
      additionalProperties: false
    }
  }]
});

test("toy capability provider routes exact request through host policy and approval", async () => {
  const order = [];
  let handled;
  const provider = createToyInteractionCapabilityProvider({
    catalog: toyCapabilityCatalog(), shell: "workshop",
    authorize: async ({ capability, input }) => {
      order.push("authorize");
      assert.equal(capability.id, "toy.interact");
      assert.equal(input.requestId, "toy:workshop-test-session:1");
      return { allowed: true };
    },
    requestApproval: async ({ input }) => {
      order.push("approval");
      assert.equal(input.toyId, "wind-ribbons");
      return true;
    },
    handleInteraction: async input => {
      order.push("trusted-physics-gestures-handler");
      handled = input;
      return { accepted: true, requestId: input.requestId };
    }
  });
  const request = makeRequest();
  const receipt = await provider.request({ request, authorization: { allowed: false } });
  assert.deepEqual(order, ["authorize", "approval", "authorize", "trusted-physics-gestures-handler"]);
  assert.equal(handled.requestId, request.requestId);
  assert.equal(handled.approvalGranted, true);
  assert.deepEqual(receipt, { accepted: true, requestId: request.requestId });
});

test("toy capability provider fails closed on denial and mismatched receipts", async t => {
  const cases = [
    ["policy denial", { authorize: async () => ({ allowed: false }) }, "host-policy-denied"],
    ["approval denial", { requestApproval: async () => false }, "approval-denied"],
    ["receipt mismatch", { handleInteraction: async () => ({ accepted: true, requestId: "other" }) }, "unconfirmed-host-receipt"]
  ];
  for (const [name, overrides, expected] of cases) {
    await t.test(name, async () => {
      const provider = createToyInteractionCapabilityProvider({
        catalog: toyCapabilityCatalog(), shell: "workshop",
        authorize: async () => ({ allowed: true }), requestApproval: async () => true,
        handleInteraction: async input => ({ accepted: true, requestId: input.requestId }),
        ...overrides
      });
      const result = await provider.request({ request: makeRequest() });
      assert.equal(result.accepted, false);
      assert.equal(result.reason, expected);
    });
  }
});
