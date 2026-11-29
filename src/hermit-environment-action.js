import { HERMIT_ENVIRONMENTS, getEnvironmentRigs } from "./hermit-environment-catalog.js";

const SCHEMA = "hermit.environment-action-request.v1";
const SESSION = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/;
const REQUIRED_CAPABILITIES = Object.freeze(["gestures", "physics"]);
const KEYS = Object.freeze([
  "schema", "requestId", "sessionId", "sequence", "environmentId",
  "rigId", "stepId", "actionId", "targetId", "gestureIntent",
  "sceneRevision", "requiredCapabilities"
]);

function validId(value) {
  return typeof value === "string" && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value);
}

/**
 * Creates a bounded proposal for one environment demonstration step.
 * It is intent only: it neither invokes Gestures/Physics nor grants authority.
 */
export function createEnvironmentActionRequest({
  sessionId, sequence, environmentId, rigId, stepId, sceneRevision
} = {}) {
  if (typeof sessionId !== "string" || !SESSION.test(sessionId)) {
    throw new TypeError("A valid host-issued environment session ID is required.");
  }
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("Request sequence must be a positive safe integer.");
  }
  if (!Number.isSafeInteger(sceneRevision) || sceneRevision < 1) {
    throw new RangeError("A positive scene revision is required.");
  }
  const environment = HERMIT_ENVIRONMENTS[environmentId];
  if (!environment || !getEnvironmentRigs(environmentId).some(rig => rig.id === rigId)) {
    throw new TypeError("The selected rig is not available in this environment.");
  }
  const step = environment.demonstration.find(item => item.id === stepId);
  if (!step || !validId(step.actionId) || !validId(step.targetId) ||
      !environment.objects.some(item => item.id === step.targetId)) {
    throw new TypeError("The selected step does not declare a valid environment action target.");
  }
  return Object.freeze({
    schema: SCHEMA,
    requestId: "environment:" + sessionId + ":" + sequence,
    sessionId, sequence, environmentId, rigId, stepId,
    actionId: step.actionId,
    targetId: step.targetId,
    gestureIntent: step.gesture,
    sceneRevision,
    requiredCapabilities: REQUIRED_CAPABILITIES
  });
}

/** Validate a proposal against the environment catalog; never authorizes it. */
export function validateEnvironmentActionRequest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return null;
  const keys = Object.keys(value);
  if (keys.length !== KEYS.length || KEYS.some(key => !Object.hasOwn(value, key)) ||
      keys.some(key => !KEYS.includes(key))) return null;
  if (value.schema !== SCHEMA || typeof value.sessionId !== "string" ||
      !SESSION.test(value.sessionId) || !Number.isSafeInteger(value.sequence) ||
      value.sequence < 1 || value.requestId !== "environment:" + value.sessionId + ":" + value.sequence ||
      !Number.isSafeInteger(value.sceneRevision) || value.sceneRevision < 1) return null;
  let expected;
  try {
    expected = createEnvironmentActionRequest(value);
  } catch {
    return null;
  }
  if (value.actionId !== expected.actionId || value.targetId !== expected.targetId ||
      value.gestureIntent !== expected.gestureIntent ||
      !Array.isArray(value.requiredCapabilities) ||
      value.requiredCapabilities.length !== REQUIRED_CAPABILITIES.length ||
      value.requiredCapabilities.some((item, index) => item !== REQUIRED_CAPABILITIES[index])) return null;
  return expected;
}

export const ENVIRONMENT_ACTION_REQUIRED_CAPABILITIES = REQUIRED_CAPABILITIES;
