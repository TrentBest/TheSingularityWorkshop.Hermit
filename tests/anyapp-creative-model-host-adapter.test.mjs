import test from "node:test";
import assert from "node:assert/strict";
import {
  AnyAppCreativeModelHostError,
  createAnyAppCreativeModelHostAdapter
} from "../src/anyapp-creative-model-host-adapter.js";

const endpoint = "http://127.0.0.1:48156";
const token = "launch-session-secret";
const correlationId = "123e4567-e89b-42d3-a456-426614174000";
const provenance = {
  profileId: "local-creative",
  adapterId: "openai-responses",
  modelId: "configured-model",
  modelRevision: "provider-revision",
  providerRequestId: "request-123",
  responseStatus: "succeeded",
  completedAt: "2026-12-15T05:00:00.000Z"
};
const responsePayload = {
  schema: "hermit.model-generation-response/1",
  correlationId,
  text: "A surprising creative spark.",
  provenance
};
const response = (payload = responsePayload, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => JSON.stringify(payload)
});
const request = {
  purpose: "topic",
  system: "You are Hermit.",
  prompt: "Choose one unusual topic."
};
const adapter = fetchImpl => createAnyAppCreativeModelHostAdapter({
  endpoint, launchToken: token, fetchImpl,
  createCorrelationId: () => correlationId
});

test("maps the AnyApp response and immutable host provenance to Hermit generateText", async () => {
  let captured;
  const host = adapter(async (url, options) => {
    captured = { url, options };
    return response();
  });
  const result = await host.generateText(request);

  assert.equal(captured.url, endpoint + "/creative/generate");
  assert.equal(captured.options.method, "POST");
  assert.equal(captured.options.credentials, "omit");
  assert.equal(captured.options.redirect, "error");
  assert.equal(captured.options.headers["X-AnyApp-Launch-Token"], token);
  assert.equal(captured.options.body.includes(token), false);
  assert.deepEqual(JSON.parse(captured.options.body), {
    schema: "hermit.model-generation-request/1",
    correlationId,
    purpose: "topic",
    systemPrompt: request.system,
    prompt: request.prompt
  });
  assert.equal(result.text, responsePayload.text);
  assert.deepEqual(result.provenance, {
    ...provenance,
    completedAt: new Date(provenance.completedAt).toISOString()
  });
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.provenance));
});

test("rejects non-loopback endpoints and unsafe launch tokens at composition", () => {
  assert.throws(() => createAnyAppCreativeModelHostAdapter({
    endpoint: "https://example.com", launchToken: token, fetchImpl: async () => response()
  }), /loopback/);
  assert.throws(() => createAnyAppCreativeModelHostAdapter({
    endpoint, launchToken: "bad\ntoken", fetchImpl: async () => response()
  }), /per-launch token/);
});

test("rejects unsupported purpose before transport", async () => {
  let calls = 0;
  const host = adapter(async () => { calls += 1; return response(); });
  await assert.rejects(host.generateText({ ...request, purpose: "tool-execution" }), /Unsupported Hermit creative purpose/);
  assert.equal(calls, 0);
});

test("rejects response correlation mismatch", async () => {
  const host = adapter(async () => response({ ...responsePayload, correlationId: "123e4567-e89b-42d3-a456-426614174001" }));
  await assert.rejects(host.generateText(request), /correlation did not match/);
});

test("rejects unexpected response and provenance fields", async () => {
  const hostExtra = adapter(async () => response({ ...responsePayload, endpoint: "http://127.0.0.1/" }));
  await assert.rejects(hostExtra.generateText(request), /unsupported/);
  const provenanceExtra = adapter(async () => response({
    ...responsePayload,
    provenance: { ...provenance, apiKey: "never" }
  }));
  await assert.rejects(provenanceExtra.generateText(request), /unsupported/);
});

test("maps host failures to bounded error classifications without reading provider error bodies", async () => {
  const host = adapter(async () => ({
    ok: false, status: 503, text: async () => "sensitive provider configuration"
  }));
  await assert.rejects(host.generateText(request), error => {
    assert.ok(error instanceof AnyAppCreativeModelHostError);
    assert.equal(error.code, "HOST_NOT_CONFIGURED");
    assert.equal(error.status, 503);
    assert.equal(error.message.includes("sensitive"), false);
    return true;
  });
});

test("propagates caller cancellation to the local host transport", async () => {
  const controller = new AbortController();
  let capturedSignal;
  const host = adapter(async (_url, options) => {
    capturedSignal = options.signal;
    return await new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
    });
  });
  const pending = host.generateText({ ...request, signal: controller.signal });
  await new Promise(resolve => setImmediate(resolve));
  controller.abort(new Error("Creator cancelled."));
  await assert.rejects(pending, /Creator cancelled/);
  assert.equal(capturedSignal.aborted, true);
});


test("enforces the response limit in UTF-8 bytes rather than JavaScript characters", async () => {
  const oversizedUnicode = { ...responsePayload, text: "🪐".repeat(17_000) };
  assert.ok(oversizedUnicode.text.length < 64 * 1024);
  assert.ok(new TextEncoder().encode(JSON.stringify(oversizedUnicode)).byteLength > 64 * 1024);
  const host = adapter(async () => response(oversizedUnicode));
  await assert.rejects(host.generateText(request), error => {
    assert.ok(error instanceof AnyAppCreativeModelHostError);
    assert.equal(error.code, "RESPONSE_TOO_LARGE");
    return true;
  });
});
