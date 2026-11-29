import test from "node:test";
import assert from "node:assert/strict";
import {
  createToyInteractionRequest,
  validateToyInteractionRequest,
  createToyInteractionAdapter
} from "../src/hermit-toy-interaction.js";

const request = createToyInteractionRequest({ rigId: "dragon", toyId: "wind-ribbons", sceneRevision: 7 });

test("requests are immutable, rig-specific, and require Physics plus Gestures", () => {
  assert.equal(request.schema, "hermit.toy-interaction-request.v1");
  assert.deepEqual(request.requiredCapabilities, ["physics", "gestures"]);
  assert.equal(Object.isFrozen(request), true);
  assert.equal(validateToyInteractionRequest(request).requestId, request.requestId);
  assert.throws(() => createToyInteractionRequest({ rigId: "snake", toyId: "wind-ribbons", sceneRevision: 7 }), /not available/);
  assert.throws(() => createToyInteractionRequest({ rigId: "dragon", toyId: "wind-ribbons", sceneRevision: 0 }), /Scene revision/);
});

test("request validation rejects forged schemas, mismatched IDs, and weakened requirements", () => {
  assert.equal(validateToyInteractionRequest({ ...request, schema: "forged" }), null);
  assert.equal(validateToyInteractionRequest({ ...request, requestId: "other" }), null);
  assert.equal(validateToyInteractionRequest({ ...request, requiredCapabilities: [] }), null);
  assert.equal(validateToyInteractionRequest({ ...request, rigId: "dog" }), null);
});

test("adapter fails closed for wrong rig and missing physical capabilities", async () => {
  const wrongRig = createToyInteractionAdapter({
    getActiveRig: async () => ({ id: "dog", capabilities: ["physics", "gestures"] }),
    requestInteraction: async () => ({ accepted: true, requestId: request.requestId })
  });
  assert.equal((await wrongRig.request(request)).reason, "active-rig-mismatch");
  const noPhysics = createToyInteractionAdapter({
    getActiveRig: async () => ({ id: "dragon", capabilities: ["gestures"] }),
    requestInteraction: async () => { throw new Error("must not run"); }
  });
  const unsupported = await noPhysics.request(request);
  assert.equal(unsupported.status, "unsupported");
  assert.deepEqual(unsupported.missing, ["physics"]);
});

test("host submission is not reported as accepted without a matching receipt", async () => {
  const unconfirmed = createToyInteractionAdapter({
    getActiveRig: async () => ({ id: "dragon", capabilities: ["physics", "gestures"] }),
    requestInteraction: async () => ({ accepted: true, requestId: "wrong" })
  });
  assert.equal((await unconfirmed.request(request)).status, "unconfirmed");
  const accepted = createToyInteractionAdapter({
    getActiveRig: async () => ({ id: "dragon", capabilities: ["physics", "gestures"] }),
    requestInteraction: async value => ({ accepted: true, requestId: value.requestId, hostRevision: 12 })
  });
  assert.equal((await accepted.request(request)).status, "accepted-by-host");
});

test("adapter contains provider failures and rejects invalid payloads before host calls", async () => {
  let calls = 0;
  const adapter = createToyInteractionAdapter({
    getActiveRig: async () => { throw new Error("private host detail"); },
    requestInteraction: async () => { calls++; }
  });
  assert.equal((await adapter.request(request)).stage, "resolve-rig");
  assert.equal((await adapter.request({ ...request, requestId: "forged" })).status, "rejected");
  assert.equal(calls, 0);
});
