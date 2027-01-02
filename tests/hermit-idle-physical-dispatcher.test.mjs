import test from "node:test";
import assert from "node:assert/strict";
import { createHermitIdlePhysicalDispatcher } from "../src/hermit-idle-physical-dispatcher.js";

function snapshot(revision, x = 0) {
  return {
    schemaVersion: 2, environmentId: "idle-physics", revision,
    objects: [{
      id: "crate", name: "Crate", description: "Idle bridge fixture",
      location: "floor", position: { x, y: 0, z: 0 }
    }]
  };
}
const candidate = Object.freeze({
  id: "inspect-and-nudge-crate", kind: "inspect-object", distanceMetres: 0,
  energyUnits: 1, reversible: true, mutatesProject: false,
  requiresExternalEffect: false, requiresApproval: false
});
const dispatchInput = Object.freeze({
  candidate,
  decision: Object.freeze({ mode: "idle", candidateId: candidate.id }),
  observedAtMs: 100
});
function makeEnvironment({ verify = true, status = "achieved" } = {}) {
  let revision = 0;
  return {
    observe: async () => snapshot(revision),
    perform: async request => {
      assert.equal(request.expectedRevision, revision);
      revision += 1;
      return {
        status,
        verified: status === "achieved" && verify,
        requestId: request.requestId,
        observation: snapshot(revision, 1)
      };
    }
  };
}
function requestFactory({ candidate: selected, observation }) {
  return {
    schemaVersion: 1, requestId: "idle-action-1",
    environmentId: observation.environmentId, expectedRevision: observation.revision,
    actorId: "hermit", actionId: "nudge", targetId: "crate",
    parameters: { candidateId: selected.id }
  };
}

test("idle physical dispatch acknowledges only a domain-verified matching action", async () => {
  const dispatcher = createHermitIdlePhysicalDispatcher({
    environment: makeEnvironment(), createRequest: requestFactory
  });
  const receipt = await dispatcher.dispatch(dispatchInput);
  assert.deepEqual(receipt, { accepted: true, candidateId: candidate.id });
});

test("revision advancement without verified outcome is never acknowledged", async () => {
  const dispatcher = createHermitIdlePhysicalDispatcher({
    environment: makeEnvironment({ verify: false }), createRequest: requestFactory
  });
  const receipt = await dispatcher.dispatch(dispatchInput);
  assert.deepEqual(receipt, { accepted: false, reason: "physical-outcome-unverified" });
});

test("rejected and interrupted physical actions are never acknowledged", async () => {
  for (const status of ["rejected", "interrupted"]) {
    const dispatcher = createHermitIdlePhysicalDispatcher({
      environment: makeEnvironment({ status }), createRequest: requestFactory
    });
    const receipt = await dispatcher.dispatch(dispatchInput);
    assert.equal(receipt.accepted, false);
    assert.equal(receipt.reason, "physical-outcome-not-achieved");
  }
});

test("stale or mismatched host request is rejected before execution", async () => {
  let executions = 0;
  const environment = {
    observe: async () => snapshot(2),
    perform: async () => { executions += 1; return {}; }
  };
  const dispatcher = createHermitIdlePhysicalDispatcher({
    environment,
    createRequest: async () => ({
      schemaVersion: 1, requestId: "stale-idle-action",
      environmentId: "idle-physics", expectedRevision: 1,
      actorId: "hermit", actionId: "nudge", targetId: "crate", parameters: {}
    })
  });
  const receipt = await dispatcher.dispatch(dispatchInput);
  assert.deepEqual(receipt, { accepted: false, reason: "physical-request-does-not-match-observation" });
  assert.equal(executions, 0);
});

test("the host mapping cannot turn non-idle decisions into physical actions", async () => {
  let executions = 0;
  const dispatcher = createHermitIdlePhysicalDispatcher({
    environment: { observe: async () => snapshot(0), perform: async () => { executions += 1; } },
    createRequest: requestFactory
  });
  const receipt = await dispatcher.dispatch({
    ...dispatchInput, decision: { mode: "yield", candidateId: null }
  });
  assert.equal(receipt.accepted, false);
  assert.equal(executions, 0);
});

test("concurrent bridge calls serialize at the adapter boundary", async () => {
  let active = 0;
  let maximum = 0;
  let revision = 0;
  const environment = {
    observe: async () => snapshot(revision),
    perform: async request => {
      active += 1;
      maximum = Math.max(maximum, active);
      await new Promise(resolve => setTimeout(resolve, 5));
      revision += 1;
      active -= 1;
      return {
        status: "achieved", verified: true, requestId: request.requestId,
        observation: snapshot(revision, 1)
      };
    }
  };
  let requestNumber = 0;
  const dispatcher = createHermitIdlePhysicalDispatcher({
    environment,
    createRequest: ({ observation }) => ({
      schemaVersion: 1, requestId: "serial-" + (++requestNumber),
      environmentId: observation.environmentId, expectedRevision: observation.revision,
      actorId: "hermit", actionId: "nudge", targetId: "crate", parameters: {}
    })
  });
  const results = await Promise.all([
    dispatcher.dispatch(dispatchInput), dispatcher.dispatch(dispatchInput)
  ]);
  assert.equal(results.every(item => item.accepted), true);
  assert.equal(maximum, 1);
});
