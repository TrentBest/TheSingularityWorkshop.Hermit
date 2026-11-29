import { HERMIT_RIGS } from "./hermit-rig-catalog.js";
import { createCapabilityDispatcher } from "./capability-dispatcher.js";

const REQUIRED_CAPABILITIES = Object.freeze(["physics", "gestures"]);
const schema = "hermit.toy-interaction-request.v1";
const SESSION_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/;

export function createToyInteractionRequest({ sessionId, sequence, rigId, toyId, sceneRevision } = {}) {
  const rig = HERMIT_RIGS[rigId];
  if (!rig || typeof toyId !== "string" || !rig.toys.includes(toyId)) {
    throw new TypeError("The selected toy is not available to the active rig.");
  }
  if (typeof sessionId !== "string" || !SESSION_PATTERN.test(sessionId)) {
    throw new TypeError("A valid host-issued interaction session ID is required.");
  }
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("Request sequence must be a positive safe integer.");
  }
  if (!Number.isSafeInteger(sceneRevision) || sceneRevision < 1) {
    throw new RangeError("Scene revision must be a positive safe integer.");
  }
  return Object.freeze({
    schema,
    requestId: "toy:" + sessionId + ":" + sequence,
    sessionId,
    sequence,
    rigId,
    toyId,
    sceneRevision,
    intent: "interact",
    requiredCapabilities: REQUIRED_CAPABILITIES
  });
}

export function validateToyInteractionRequest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const rig = HERMIT_RIGS[value.rigId];
  if (value.schema !== schema || !rig || typeof value.toyId !== "string" ||
      !rig.toys.includes(value.toyId) ||
      typeof value.sessionId !== "string" || !SESSION_PATTERN.test(value.sessionId) ||
      !Number.isSafeInteger(value.sequence) || value.sequence < 1 ||
      value.requestId !== "toy:" + value.sessionId + ":" + value.sequence ||
      !Number.isSafeInteger(value.sceneRevision) || value.sceneRevision < 1 ||
      value.intent !== "interact" ||
      !Array.isArray(value.requiredCapabilities) ||
      value.requiredCapabilities.length !== 2 ||
      value.requiredCapabilities[0] !== "physics" ||
      value.requiredCapabilities[1] !== "gestures") return null;
  return Object.freeze({
    schema,
    requestId: value.requestId,
    sessionId: value.sessionId,
    sequence: value.sequence,
    rigId: value.rigId,
    toyId: value.toyId,
    sceneRevision: value.sceneRevision,
    intent: value.intent,
    requiredCapabilities: REQUIRED_CAPABILITIES
  });
}

/**
 * Adapts the generic host capability dispatcher to the toy interaction request contract.
 * The host catalog must advertise the selected capability with a closed scalar
 * input schema for these exact request fields. Only the injected trusted handler
 * may touch Physics/Gestures.
 */
export function createToyInteractionCapabilityProvider({
  catalog, shell, authorize, requestApproval, handleInteraction,
  capabilityId = "toy.interact"
} = {}) {
  if (typeof handleInteraction !== "function") {
    throw new TypeError("A trusted host toy-interaction handler is required.");
  }
  const dispatcher = createCapabilityDispatcher({
    catalog, shell, authorize, requestApproval,
    handlers: {
      [capabilityId]: async ({ input, approvalGranted }) =>
        handleInteraction(Object.freeze({ ...input, approvalGranted }))
    }
  });
  return Object.freeze({
    async request({ request } = {}) {
      const validated = validateToyInteractionRequest(request);
      if (!validated) return Object.freeze({ accepted: false, reason: "invalid-request" });
      const result = await dispatcher.invoke(capabilityId, {
        requestId: validated.requestId, sessionId: validated.sessionId,
        sequence: validated.sequence, rigId: validated.rigId,
        toyId: validated.toyId, sceneRevision: validated.sceneRevision
      });
      if (result.status !== "completed") {
        return Object.freeze({ accepted: false, reason: result.reason ?? result.status });
      }
      if (result.result?.accepted !== true || result.result?.requestId !== validated.requestId) {
        return Object.freeze({ accepted: false, reason: "unconfirmed-host-receipt" });
      }
      return Object.freeze({ accepted: true, requestId: validated.requestId });
    }
  });
}

/**
 * Host-owned gate. Authorization, active rig, capabilities, and scene revision
 * are re-resolved for every request. Sequence numbers are monotonic per
 * session and consumed before dispatch, so retries need a new sequence.
 */
export function createToyInteractionAdapter({
  getActiveRig,
  getSceneRevision,
  authorizeInteraction,
  requestInteraction
} = {}) {
  if (typeof getActiveRig !== "function" ||
      typeof getSceneRevision !== "function" ||
      typeof authorizeInteraction !== "function" ||
      typeof requestInteraction !== "function") {
    throw new TypeError("Active-rig, scene-revision, authorization, and interaction host providers are required.");
  }
  const latestSequenceBySession = new Map();
  return Object.freeze({
    async request(value) {
      const request = validateToyInteractionRequest(value);
      if (!request) return Object.freeze({ status: "rejected", reason: "invalid-request" });
      const latest = latestSequenceBySession.get(request.sessionId) ?? 0;
      if (request.sequence <= latest) {
        return Object.freeze({ status: "rejected", reason: "replayed-or-out-of-order-request", requestId: request.requestId });
      }
      // Consume before awaiting host callbacks: concurrent duplicate requests
      // cannot both pass the sequence gate.
      latestSequenceBySession.set(request.sessionId, request.sequence);

      let active;
      let sceneRevision;
      try {
        [active, sceneRevision] = await Promise.all([getActiveRig(), getSceneRevision()]);
      } catch {
        return Object.freeze({ status: "failed", stage: "resolve-host-state" });
      }
      if (!active || active.id !== request.rigId) {
        return Object.freeze({ status: "rejected", reason: "active-rig-mismatch" });
      }
      if (!Number.isSafeInteger(sceneRevision) || sceneRevision !== request.sceneRevision) {
        return Object.freeze({ status: "rejected", reason: "stale-scene-revision", currentRevision: Number.isSafeInteger(sceneRevision) ? sceneRevision : null });
      }
      const capabilities = Array.isArray(active.capabilities) ? active.capabilities : [];
      const missing = REQUIRED_CAPABILITIES.filter(capability => !capabilities.includes(capability));
      if (missing.length) return Object.freeze({ status: "unsupported", rigId: active.id, missing });

      let authorization;
      try {
        authorization = await authorizeInteraction(Object.freeze({
          request,
          activeRigId: active.id,
          sceneRevision
        }));
      } catch {
        return Object.freeze({ status: "denied", reason: "host-authorization-error" });
      }
      if (!authorization || authorization.allowed !== true) {
        return Object.freeze({ status: "denied", reason: "host-policy-denied" });
      }

      // Re-resolve mutable domain state immediately before dispatch.
      try {
        const [currentRig, currentRevision] = await Promise.all([getActiveRig(), getSceneRevision()]);
        if (!currentRig || currentRig.id !== request.rigId ||
            !Number.isSafeInteger(currentRevision) || currentRevision !== request.sceneRevision ||
            !Array.isArray(currentRig.capabilities) ||
            REQUIRED_CAPABILITIES.some(capability => !currentRig.capabilities.includes(capability))) {
          return Object.freeze({ status: "rejected", reason: "host-state-changed-before-dispatch" });
        }
      } catch {
        return Object.freeze({ status: "failed", stage: "revalidate-host-state" });
      }

      try {
        const receipt = await requestInteraction(Object.freeze({ request, authorization }));
        if (!receipt || receipt.accepted !== true || receipt.requestId !== request.requestId) {
          return Object.freeze({ status: "unconfirmed", requestId: request.requestId });
        }
        return Object.freeze({ status: "accepted-by-host", requestId: request.requestId, receipt });
      } catch {
        return Object.freeze({ status: "failed", stage: "submit-interaction", rigId: active.id });
      }
    }
  });
}


const COMPLETION_OUTCOMES = new Set(["completed", "rejected", "cancelled"]);

/**
 * Correlates post-submission observations to accepted requests. Authenticity
 * comes from the injected trusted host transport verifier, never a source flag.
 */
export function createToyInteractionCompletionTracker({ verifyHostObservation } = {}) {
  if (typeof verifyHostObservation !== "function") {
    throw new TypeError("A trusted host-observation verifier is required.");
  }
  const pending = new Map();
  const completed = new Set();
  let latestRevision = 0;

  return Object.freeze({
    trackAccepted(value) {
      const request = validateToyInteractionRequest(value);
      if (!request) return false;
      if (pending.has(request.requestId) || completed.has(request.requestId)) return false;
      pending.set(request.requestId, request);
      return true;
    },

    async observe(value) {
      if (!value || typeof value !== "object" || Array.isArray(value) ||
          Object.getPrototypeOf(value) !== Object.prototype) {
        return Object.freeze({ status: "rejected", reason: "invalid-observation" });
      }
      const keys = Object.keys(value);
      const expected = ["schema", "requestId", "sessionId", "sequence", "rigId", "toyId",
        "requestedSceneRevision", "observedSceneRevision", "outcome", "observedAt"];
      if (keys.length !== expected.length || expected.some(key => !Object.hasOwn(value, key)) ||
          value.schema !== "hermit.toy-interaction-completion.v1" ||
          typeof value.requestId !== "string" || typeof value.sessionId !== "string" ||
          !Number.isSafeInteger(value.sequence) || value.sequence < 1 ||
          typeof value.rigId !== "string" || typeof value.toyId !== "string" ||
          !Number.isSafeInteger(value.requestedSceneRevision) || value.requestedSceneRevision < 1 ||
          !Number.isSafeInteger(value.observedSceneRevision) ||
          value.observedSceneRevision < value.requestedSceneRevision ||
          !COMPLETION_OUTCOMES.has(value.outcome) ||
          typeof value.observedAt !== "string" || !Number.isFinite(Date.parse(value.observedAt))) {
        return Object.freeze({ status: "rejected", reason: "invalid-observation" });
      }
      const request = pending.get(value.requestId);
      if (!request || request.sessionId !== value.sessionId ||
          request.sequence !== value.sequence || request.rigId !== value.rigId ||
          request.toyId !== value.toyId || request.sceneRevision !== value.requestedSceneRevision) {
        return Object.freeze({ status: "rejected", reason: "request-correlation-failed" });
      }
      if (value.observedSceneRevision <= latestRevision ||
          (value.outcome === "completed" && value.observedSceneRevision <= request.sceneRevision)) {
        return Object.freeze({ status: "rejected", reason: "stale-completion-observation" });
      }
      let trusted = false;
      try {
        trusted = await verifyHostObservation(Object.freeze({ ...value })) === true;
      } catch {
        return Object.freeze({ status: "rejected", reason: "host-observation-verification-failed" });
      }
      if (!trusted) return Object.freeze({ status: "rejected", reason: "host-observation-untrusted" });
      pending.delete(value.requestId);
      completed.add(value.requestId);
      latestRevision = value.observedSceneRevision;
      return Object.freeze({
        status: value.outcome,
        requestId: value.requestId,
        observedSceneRevision: value.observedSceneRevision,
        observedAt: value.observedAt
      });
    }
  });
}
