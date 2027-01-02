import { evaluateHermitIdlePolicy } from "./hermit-idle-policy.js";

const FRAME_KEYS = ["nowMs", "budget", "activity", "candidate"];
const RECEIPT_KEYS = ["accepted", "candidateId"];

function dataRecord(value, allowedKeys, requiredKeys, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string" || !allowedKeys.includes(key))) {
    throw new TypeError(label + " contains unsupported properties.");
  }
  for (const key of keys) {
    const descriptor = descriptors[key];
    if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " must contain enumerable data properties only.");
    }
  }
  for (const key of requiredKeys) {
    if (!Object.hasOwn(descriptors, key)) throw new TypeError(label + " is missing " + key + ".");
  }
  return Object.fromEntries(keys.map(key => [key, descriptors[key].value]));
}

function sameCandidate(left, right) {
  if (left === null || right === null) return left === right;
  const keys = [
    "id", "kind", "distanceMetres", "energyUnits", "reversible",
    "mutatesProject", "requiresExternalEffect", "requiresApproval"
  ];
  return keys.every(key => left[key] === right[key]);
}

function snapshotCandidate(candidate) {
  return candidate === null ? null : Object.freeze({ ...candidate });
}

function outcome(status, reason, decision = null, receipt = null) {
  return Object.freeze({ status, reason, decision, receipt });
}

/**
 * Host adapter for one bounded idle dispatch.
 *
 * readFrame must return fresh host-owned time, budgets, interruption flags and
 * one candidate. The adapter reads twice and rejects changed candidates or
 * newly arrived interruptions. The host's dispatch callback remains the final
 * authority and must atomically recheck its own permissions and world state.
 */
export function createHermitIdleController({ readFrame, dispatch } = {}) {
  if (typeof readFrame !== "function" || typeof dispatch !== "function") {
    throw new TypeError("Host readFrame and dispatch callbacks are required.");
  }

  let queue = Promise.resolve();

  async function evaluateFrame() {
    const rawFrame = await readFrame();
    const frame = dataRecord(rawFrame, FRAME_KEYS, ["nowMs", "budget", "activity"], "host idle frame");
    const candidateInput = frame.candidate ?? null;
    const decision = evaluateHermitIdlePolicy({
      nowMs: frame.nowMs,
      budget: frame.budget,
      activity: frame.activity,
      candidate: candidateInput
    });
    const candidate = decision.mode === "idle" ? snapshotCandidate(candidateInput) : null;
    return Object.freeze({ candidate, decision, nowMs: frame.nowMs });
  }

  async function runExclusive() {
    let initial;
    try {
      initial = await evaluateFrame();
    } catch {
      return outcome("failed-closed", "initial-host-frame-invalid");
    }
    if (initial.decision.mode !== "idle") {
      return outcome(initial.decision.mode, initial.decision.reason, initial.decision);
    }

    let current;
    try {
      current = await evaluateFrame();
    } catch {
      return outcome("failed-closed", "pre-dispatch-host-frame-invalid", initial.decision);
    }
    if (current.decision.mode !== "idle") {
      return outcome(current.decision.mode, current.decision.reason, current.decision);
    }
    if (!sameCandidate(initial.candidate, current.candidate)) {
      return outcome("rest", "idle-candidate-changed-before-dispatch", current.decision);
    }

    let rawReceipt;
    try {
      rawReceipt = await dispatch(Object.freeze({
        candidate: current.candidate,
        decision: current.decision,
        observedAtMs: current.nowMs
      }));
    } catch {
      return outcome("failed", "host-dispatch-failed", current.decision);
    }
    let receipt;
    try {
      receipt = dataRecord(rawReceipt, RECEIPT_KEYS, RECEIPT_KEYS, "host idle receipt");
    } catch {
      return outcome("unconfirmed", "host-receipt-invalid", current.decision);
    }
    if (receipt.accepted !== true || receipt.candidateId !== current.candidate.id) {
      return outcome("unconfirmed", "host-receipt-did-not-confirm-candidate", current.decision);
    }
    return outcome("accepted-by-host", "host-confirmed-idle-dispatch", current.decision,
      Object.freeze({ accepted: true, candidateId: receipt.candidateId }));
  }

  return Object.freeze({
    run() {
      const operation = queue.then(runExclusive);
      queue = operation.catch(() => undefined);
      return operation;
    }
  });
}
