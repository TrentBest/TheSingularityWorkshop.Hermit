import { createPhysicalActionRequest } from "./physical-environment.js";

/**
 * Creates the host dispatch callback used by createHermitIdleController.
 *
 * Candidate-to-action mapping remains host/domain-owned. The bridge does not
 * infer physics, grant permissions, or treat an environment revision as proof.
 * It acknowledges an idle candidate only after the physical adapter returns a
 * domain-verified outcome for the exact request.
 */
export function createHermitIdlePhysicalDispatcher({ environment, createRequest } = {}) {
  if (!environment || typeof environment.observe !== "function" ||
      typeof environment.perform !== "function" || typeof createRequest !== "function") {
    throw new TypeError("A physical environment adapter and host createRequest callback are required.");
  }

  let queue = Promise.resolve();

  async function dispatchExclusive(value) {
    const input = value;
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Object.getPrototypeOf(input) !== Object.prototype ||
        Object.keys(input).some(key => !["candidate", "decision", "observedAtMs"].includes(key)) ||
        !input.candidate || typeof input.candidate !== "object" ||
        input.decision?.mode !== "idle" ||
        input.decision?.candidateId !== input.candidate.id ||
        !Number.isFinite(input.observedAtMs) || input.observedAtMs < 0) {
      return Object.freeze({ accepted: false, reason: "invalid-idle-dispatch" });
    }

    let observation;
    try {
      observation = await environment.observe();
    } catch {
      return Object.freeze({ accepted: false, reason: "physical-observation-unavailable" });
    }

    let request;
    try {
      request = createPhysicalActionRequest(await createRequest(Object.freeze({
        candidate: input.candidate,
        observation,
        observedAtMs: input.observedAtMs
      })));
      if (request.environmentId !== observation.environmentId ||
          request.expectedRevision !== observation.revision ||
          request.actorId !== "hermit") {
        return Object.freeze({ accepted: false, reason: "physical-request-does-not-match-observation" });
      }
    } catch {
      return Object.freeze({ accepted: false, reason: "physical-request-invalid" });
    }

    let result;
    try {
      result = await environment.perform(request);
    } catch {
      return Object.freeze({ accepted: false, reason: "physical-execution-failed" });
    }
    if (result?.status !== "achieved" || result.verified !== true) {
      return Object.freeze({
        accepted: false,
        reason: result?.status === "unverified" ||
          (result?.status === "achieved" && result.verified !== true)
          ? "physical-outcome-unverified"
          : "physical-outcome-not-achieved"
      });
    }
    if (result.requestId !== request.requestId ||
        result.observation?.environmentId !== request.environmentId ||
        !Number.isSafeInteger(result.observation?.revision) ||
        result.observation.revision <= request.expectedRevision) {
      return Object.freeze({ accepted: false, reason: "physical-outcome-evidence-mismatch" });
    }
    return Object.freeze({ accepted: true, candidateId: input.candidate.id });
  }

  return Object.freeze({
    dispatch(value) {
      const operation = queue.then(() => dispatchExclusive(value));
      queue = operation.catch(() => undefined);
      return operation;
    }
  });
}
