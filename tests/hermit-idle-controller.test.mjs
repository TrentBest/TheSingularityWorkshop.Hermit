import test from "node:test";
import assert from "node:assert/strict";
import { createHermitIdleController } from "../src/hermit-idle-controller.js";

const budget = Object.freeze({
  expiresAtMs: 10_000, maxActions: 2, actionsUsed: 0,
  maxDistanceMetres: 2, maxEnergyUnits: 4
});
const activity = Object.freeze({
  userSpoke: false, criticalInteraction: false, paused: false, capabilityRevoked: false
});
const candidate = Object.freeze({
  id: "watch-conveyor", kind: "watch-machine", distanceMetres: 1,
  energyUnits: 1, reversible: true, mutatesProject: false,
  requiresExternalEffect: false, requiresApproval: false
});
const frame = (patch = {}) => ({
  nowMs: 1_000, budget, activity, candidate, ...patch
});

test("revalidates fresh host state and dispatches only an unchanged admitted candidate", async () => {
  let reads = 0;
  const calls = [];
  const controller = createHermitIdleController({
    readFrame: async () => { reads += 1; return frame(); },
    dispatch: async request => {
      calls.push(request);
      return { accepted: true, candidateId: request.candidate.id };
    }
  });
  const result = await controller.run();
  assert.equal(reads, 2);
  assert.equal(calls.length, 1);
  assert.equal(result.status, "accepted-by-host");
  assert.equal(result.receipt.candidateId, candidate.id);
  assert.equal(Object.isFrozen(calls[0]), true);
});

test("a new user interruption between admission and dispatch yields without dispatch", async () => {
  let reads = 0;
  let dispatches = 0;
  const controller = createHermitIdleController({
    readFrame: async () => {
      reads += 1;
      return frame(reads === 2 ? { activity: { ...activity, userSpoke: true } } : {});
    },
    dispatch: async () => { dispatches += 1; return { accepted: true, candidateId: candidate.id }; }
  });
  const result = await controller.run();
  assert.equal(result.status, "yield");
  assert.equal(result.reason, "user-interrupted");
  assert.equal(dispatches, 0);
});

test("a changed candidate between admission and dispatch is rejected", async () => {
  let reads = 0;
  let dispatches = 0;
  const controller = createHermitIdleController({
    readFrame: async () => {
      reads += 1;
      return frame(reads === 2 ? { candidate: { ...candidate, energyUnits: 2 } } : {});
    },
    dispatch: async () => { dispatches += 1; return { accepted: true, candidateId: candidate.id }; }
  });
  const result = await controller.run();
  assert.equal(result.status, "rest");
  assert.equal(result.reason, "idle-candidate-changed-before-dispatch");
  assert.equal(dispatches, 0);
});

test("invalid host frames and unconfirmed receipts fail closed", async () => {
  const invalid = createHermitIdleController({
    readFrame: async () => null,
    dispatch: async () => ({ accepted: true, candidateId: candidate.id })
  });
  assert.equal((await invalid.run()).status, "failed-closed");

  const unconfirmed = createHermitIdleController({
    readFrame: async () => frame(),
    dispatch: async () => ({ accepted: true, candidateId: "different-candidate" })
  });
  assert.equal((await unconfirmed.run()).status, "unconfirmed");
});

test("controller serializes concurrent idle attempts", async () => {
  let activeDispatches = 0;
  let maximumActiveDispatches = 0;
  const controller = createHermitIdleController({
    readFrame: async () => frame(),
    dispatch: async request => {
      activeDispatches += 1;
      maximumActiveDispatches = Math.max(maximumActiveDispatches, activeDispatches);
      await new Promise(resolve => setTimeout(resolve, 5));
      activeDispatches -= 1;
      return { accepted: true, candidateId: request.candidate.id };
    }
  });
  const results = await Promise.all([controller.run(), controller.run()]);
  assert.equal(results.length, 2);
  assert.equal(results.every(result => result.status === "accepted-by-host"), true);
  assert.equal(maximumActiveDispatches, 1);
});


test("accessor-backed and unknown host-frame fields fail closed without evaluation", async () => {
  let getterCalls = 0;
  const accessorFrame = frame();
  Object.defineProperty(accessorFrame, "nowMs", {
    enumerable: true,
    get() { getterCalls += 1; return 1_000; }
  });
  const accessorController = createHermitIdleController({
    readFrame: async () => accessorFrame,
    dispatch: async () => ({ accepted: true, candidateId: candidate.id })
  });
  assert.equal((await accessorController.run()).status, "failed-closed");
  assert.equal(getterCalls, 0);

  const unknownController = createHermitIdleController({
    readFrame: async () => frame({ surprise: true }),
    dispatch: async () => ({ accepted: true, candidateId: candidate.id })
  });
  assert.equal((await unknownController.run()).status, "failed-closed");
});

test("accessor-backed and malformed host receipts are never accepted", async () => {
  let getterCalls = 0;
  const accessorReceipt = {};
  Object.defineProperties(accessorReceipt, {
    accepted: { enumerable: true, get() { getterCalls += 1; return true; } },
    candidateId: { enumerable: true, value: candidate.id }
  });
  const accessorController = createHermitIdleController({
    readFrame: async () => frame(),
    dispatch: async () => accessorReceipt
  });
  assert.equal((await accessorController.run()).status, "unconfirmed");
  assert.equal(getterCalls, 0);

  const extraFieldController = createHermitIdleController({
    readFrame: async () => frame(),
    dispatch: async () => ({ accepted: true, candidateId: candidate.id, physicalCompletion: true })
  });
  assert.equal((await extraFieldController.run()).status, "unconfirmed");
});
