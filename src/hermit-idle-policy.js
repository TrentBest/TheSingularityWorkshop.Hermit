/**
 * Deterministic guard for Hermit's autonomous idle proposals.
 * Selects or rejects a host-supplied candidate; never executes it.
 */
const SAFE_IDLE_KINDS = new Set([
  "look-around", "inspect-object", "return-to-rest", "sandbox-play",
  "watch-machine", "explore-region", "gesture-practice"
]);

function isPlainDataRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Reflect.ownKeys(value).every(key => {
    if (typeof key !== "string") return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return Boolean(descriptor && "value" in descriptor && descriptor.enumerable);
  });
}

function requireRecord(value, name, allowedKeys) {
  if (!isPlainDataRecord(value)) throw new TypeError(name + " must be a plain data record.");
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) throw new TypeError(name + " contains unsupported field: " + key);
  }
}

function finiteNonNegative(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new TypeError(name + " must be a finite non-negative number.");
  }
}

function decision(mode, reason, candidateId, remainingActions) {
  return Object.freeze({ mode, reason, candidateId, remainingActions });
}

/**
 * Evaluate one candidate against host-owned interruption and resource facts.
 * Time and budgets are supplied by the host; this function reads no clock.
 */
export function evaluateHermitIdlePolicy({ nowMs, budget, activity, candidate = null } = {}) {
  finiteNonNegative(nowMs, "nowMs");
  requireRecord(budget, "budget", [
    "expiresAtMs", "maxActions", "actionsUsed", "maxDistanceMetres", "maxEnergyUnits"
  ]);
  requireRecord(activity, "activity", [
    "userSpoke", "criticalInteraction", "paused", "capabilityRevoked"
  ]);

  finiteNonNegative(budget.expiresAtMs, "budget.expiresAtMs");
  finiteNonNegative(budget.maxActions, "budget.maxActions");
  finiteNonNegative(budget.actionsUsed, "budget.actionsUsed");
  finiteNonNegative(budget.maxDistanceMetres, "budget.maxDistanceMetres");
  finiteNonNegative(budget.maxEnergyUnits, "budget.maxEnergyUnits");
  if (!Number.isInteger(budget.maxActions) || !Number.isInteger(budget.actionsUsed)) {
    throw new TypeError("Idle action counts must be integers.");
  }
  for (const key of ["userSpoke", "criticalInteraction", "paused", "capabilityRevoked"]) {
    if (typeof activity[key] !== "boolean") throw new TypeError("activity." + key + " must be boolean.");
  }

  const remaining = Math.max(0, budget.maxActions - budget.actionsUsed);
  if (activity.paused) return decision("yield", "paused-by-host", null, remaining);
  if (activity.capabilityRevoked) return decision("yield", "capability-revoked", null, remaining);
  if (activity.criticalInteraction) return decision("yield", "critical-interaction", null, remaining);
  if (activity.userSpoke) return decision("yield", "user-interrupted", null, remaining);
  if (nowMs >= budget.expiresAtMs) return decision("rest", "idle-time-budget-exhausted", null, remaining);
  if (remaining === 0) return decision("rest", "idle-action-budget-exhausted", null, 0);
  if (candidate === null) return decision("rest", "no-safe-idle-candidate", null, remaining);

  requireRecord(candidate, "candidate", [
    "id", "kind", "distanceMetres", "energyUnits", "reversible",
    "mutatesProject", "requiresExternalEffect", "requiresApproval"
  ]);
  if (typeof candidate.id !== "string" || candidate.id.trim().length === 0) {
    throw new TypeError("candidate.id must be a non-empty string.");
  }
  if (!SAFE_IDLE_KINDS.has(candidate.kind)) {
    return decision("rest", "idle-action-kind-not-allowlisted", null, remaining);
  }
  finiteNonNegative(candidate.distanceMetres, "candidate.distanceMetres");
  finiteNonNegative(candidate.energyUnits, "candidate.energyUnits");
  for (const key of ["reversible", "mutatesProject", "requiresExternalEffect", "requiresApproval"]) {
    if (typeof candidate[key] !== "boolean") throw new TypeError("candidate." + key + " must be boolean.");
  }
  if (!candidate.reversible) return decision("rest", "idle-action-not-reversible", null, remaining);
  if (candidate.mutatesProject) return decision("rest", "project-mutation-forbidden-during-idle", null, remaining);
  if (candidate.requiresExternalEffect) return decision("rest", "external-effect-forbidden-during-idle", null, remaining);
  if (candidate.requiresApproval) return decision("rest", "approval-required-during-idle", null, remaining);
  if (candidate.distanceMetres > budget.maxDistanceMetres) {
    return decision("rest", "idle-distance-budget-exceeded", null, remaining);
  }
  if (candidate.energyUnits > budget.maxEnergyUnits) {
    return decision("rest", "idle-energy-budget-exceeded", null, remaining);
  }
  return decision("idle", "safe-bounded-idle-candidate", candidate.id, remaining);
}
