import { HERMIT_RIGS } from "./hermit-rig-catalog.js";

const REQUIRED_CAPABILITIES = Object.freeze(["physics", "gestures"]);
const schema = "hermit.toy-interaction-request.v1";

export function createToyInteractionRequest({ rigId, toyId, sceneRevision } = {}) {
  const rig = HERMIT_RIGS[rigId];
  if (!rig || typeof toyId !== "string" || !rig.toys.includes(toyId)) {
    throw new TypeError("The selected toy is not available to the active rig.");
  }
  if (!Number.isSafeInteger(sceneRevision) || sceneRevision < 1) {
    throw new RangeError("Scene revision must be a positive safe integer.");
  }
  return Object.freeze({
    schema,
    requestId: "toy:" + rigId + ":" + toyId + ":" + sceneRevision,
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
      value.requestId !== "toy:" + value.rigId + ":" + value.toyId + ":" + value.sceneRevision ||
      !Number.isSafeInteger(value.sceneRevision) || value.sceneRevision < 1 ||
      value.intent !== "interact" ||
      !Array.isArray(value.requiredCapabilities) ||
      value.requiredCapabilities.length !== 2 ||
      value.requiredCapabilities[0] !== "physics" ||
      value.requiredCapabilities[1] !== "gestures") return null;
  return Object.freeze({
    schema,
    requestId: value.requestId,
    rigId: value.rigId,
    toyId: value.toyId,
    sceneRevision: value.sceneRevision,
    intent: value.intent,
    requiredCapabilities: REQUIRED_CAPABILITIES
  });
}

/**
 * Provider-neutral host seam. A submitted request is not a completed action.
 * The host must independently authorize it and emit a separately validated
 * completion observation before the UI may report movement as performed.
 */
export function createToyInteractionAdapter({ getActiveRig, requestInteraction } = {}) {
  if (typeof getActiveRig !== "function" || typeof requestInteraction !== "function") {
    throw new TypeError("Active-rig and interaction host providers are required.");
  }
  return Object.freeze({
    async request(value) {
      const request = validateToyInteractionRequest(value);
      if (!request) return Object.freeze({ status: "rejected", reason: "invalid-request" });
      let active;
      try { active = await getActiveRig(); }
      catch { return Object.freeze({ status: "failed", stage: "resolve-rig" }); }
      if (!active || active.id !== request.rigId) {
        return Object.freeze({ status: "rejected", reason: "active-rig-mismatch" });
      }
      const capabilities = Array.isArray(active.capabilities) ? active.capabilities : [];
      const missing = REQUIRED_CAPABILITIES.filter(capability => !capabilities.includes(capability));
      if (missing.length) return Object.freeze({ status: "unsupported", rigId: active.id, missing });
      try {
        const receipt = await requestInteraction(request);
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
