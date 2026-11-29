import test from "node:test";
import assert from "node:assert/strict";
import { HERMIT_ENVIRONMENTS } from "../src/hermit-environment-catalog.js";
import {
  createEnvironmentActionRequest,
  validateEnvironmentActionRequest,
  ENVIRONMENT_ACTION_REQUIRED_CAPABILITIES
} from "../src/hermit-environment-action.js";

const base = {
  sessionId: "hermit-host-session",
  sequence: 1,
  environmentId: "woodland-coop",
  rigId: "fox",
  stepId: "jump-sleeping-dog",
  sceneRevision: 7
};

test("environment steps declare stable action and target identities", () => {
  for (const environment of Object.values(HERMIT_ENVIRONMENTS)) {
    for (const step of environment.demonstration) {
      assert.match(step.actionId, /^[a-z][a-z0-9-]+$/);
      assert.ok(environment.objects.some(item => item.id === step.targetId),
        environment.id + "/" + step.id + " must target an object in its environment");
    }
  }
});

test("fox obstacle-clearance request is a typed intent tied to the sleeping dog", () => {
  const request = createEnvironmentActionRequest(base);
  assert.equal(request.schema, "hermit.environment-action-request.v1");
  assert.equal(request.requestId, "environment:hermit-host-session:1");
  assert.equal(request.actionId, "clear-obstacle");
  assert.equal(request.targetId, "sleeping-dog");
  assert.equal(request.gestureIntent, "jump-clearance");
  assert.deepEqual(request.requiredCapabilities, ["gestures", "physics"]);
  assert.deepEqual(ENVIRONMENT_ACTION_REQUIRED_CAPABILITIES, ["gestures", "physics"]);
  assert.deepEqual(validateEnvironmentActionRequest(request), request);
});

test("environment action requests reject forms not offered by the chosen world", () => {
  assert.throws(() => createEnvironmentActionRequest({
    ...base, environmentId: "snake-terrarium", rigId: "fox"
  }), /not available/);
  assert.throws(() => createEnvironmentActionRequest({
    ...base, stepId: "invented-step"
  }), /valid environment action target/);
});

test("validator rejects altered action, target, capability, and correlation fields", () => {
  const request = createEnvironmentActionRequest(base);
  assert.equal(validateEnvironmentActionRequest({ ...request, targetId: "woodland-exit" }), null);
  assert.equal(validateEnvironmentActionRequest({ ...request, actionId: "teleport" }), null);
  assert.equal(validateEnvironmentActionRequest({ ...request, gestureIntent: "jump-anywhere" }), null);
  assert.equal(validateEnvironmentActionRequest({
    ...request, requiredCapabilities: ["gestures"]
  }), null);
  assert.equal(validateEnvironmentActionRequest({
    ...request, requestId: "environment:other-session:1"
  }), null);
});

test("requests require positive monotonic coordinates and scene revisions", () => {
  assert.throws(() => createEnvironmentActionRequest({ ...base, sequence: 0 }), /positive safe integer/);
  assert.throws(() => createEnvironmentActionRequest({ ...base, sceneRevision: 0 }), /scene revision/);
});
