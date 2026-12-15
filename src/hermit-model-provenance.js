const MODEL_STAGES = ["topic", "creation", "reflection", "revision"];
const MAX_MODEL_TRACE_ENTRIES = 6;
const MAX_STAGE_CHARACTERS = 12_000;

function plainDataRecord(value, label, allowedKeys) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !allowedKeys.has(key) ||
    !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " contains unsupported, hidden, or accessor-backed fields.");
  }
  return value;
}

function boundedIdentity(value, field, maximum, optional = false) {
  if (optional && (value === undefined || value === null || value === "")) return null;
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new TypeError("Model provenance " + field + " must be bounded non-empty text.");
  }
  return value.trim();
}

export function snapshotHermitModelProvenance(value) {
  const keys = new Set([
    "profileId", "adapterId", "modelId", "modelRevision",
    "providerRequestId", "responseStatus", "completedAt"
  ]);
  plainDataRecord(value, "Model provenance", keys);
  const completedAt = boundedIdentity(value.completedAt, "completedAt", 80);
  if (!Number.isFinite(Date.parse(completedAt))) {
    throw new TypeError("Model provenance completedAt must be a valid timestamp.");
  }
  return Object.freeze({
    profileId: boundedIdentity(value.profileId, "profileId", 160),
    adapterId: boundedIdentity(value.adapterId, "adapterId", 160),
    modelId: boundedIdentity(value.modelId, "modelId", 200),
    modelRevision: boundedIdentity(value.modelRevision, "modelRevision", 200, true),
    providerRequestId: boundedIdentity(value.providerRequestId, "providerRequestId", 200, true),
    responseStatus: boundedIdentity(value.responseStatus, "responseStatus", 80),
    completedAt: new Date(completedAt).toISOString()
  });
}

/** Validate and freeze the creative-stage trace carried with an immutable draft revision. */
export function snapshotHermitModelTrace(value = []) {
  if (!Array.isArray(value) || value.length > MAX_MODEL_TRACE_ENTRIES) {
    throw new RangeError("Model trace must contain at most six creative-stage records.");
  }
  const entries = value.map((entry, index) => {
    const keys = new Set(["stage", "characters", "modelProvenance"]);
    plainDataRecord(entry, "Model trace entry " + (index + 1), keys);
    if (!MODEL_STAGES.includes(entry.stage)) {
      throw new TypeError("Model trace contains an unsupported creative stage.");
    }
    if (!Number.isSafeInteger(entry.characters) || entry.characters < 1 ||
        entry.characters > MAX_STAGE_CHARACTERS) {
      throw new RangeError("Model trace character count is outside the stage bound.");
    }
    return Object.freeze({
      stage: entry.stage,
      characters: entry.characters,
      modelProvenance: entry.modelProvenance === null
        ? null
        : snapshotHermitModelProvenance(entry.modelProvenance)
    });
  });
  const stages = entries.map(entry => entry.stage);
  if (entries.length !== 0 &&
      (stages[0] !== "topic" || stages[1] !== "creation" ||
       (stages.length !== 2 && stages.length !== 4 && stages.length !== 6))) {
    throw new TypeError("Model trace must begin with topic and creation, followed by complete reflection/revision pairs.");
  }
  for (let index = 2; index < stages.length; index += 1) {
    const expected = index % 2 === 0 ? "reflection" : "revision";
    if (stages[index] !== expected) {
      throw new TypeError("Model trace stages must preserve the creative session order.");
    }
  }
  return Object.freeze(entries);
}

/** Safely select only model-stage records from the richer session trace. */
export function selectHermitModelTrace(trace = []) {
  if (!Array.isArray(trace) || trace.length > 16) {
    throw new RangeError("Creative session trace exceeds its selection bound.");
  }
  const selected = [];
  for (let index = 0; index < trace.length; index += 1) {
    const entry = trace[index];
    if (!entry || typeof entry !== "object" || Array.isArray(entry) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(entry))) {
      throw new TypeError("Creative session trace entries must be plain data records.");
    }
    const descriptors = Object.getOwnPropertyDescriptors(entry);
    if (Reflect.ownKeys(descriptors).some(key =>
      typeof key !== "string" || !descriptors[key].enumerable ||
      !Object.hasOwn(descriptors[key], "value"))) {
      throw new TypeError("Creative session trace cannot contain hidden or accessor-backed fields.");
    }
    const stage = descriptors.stage?.value;
    if (!Object.hasOwn(descriptors, "stage") || !MODEL_STAGES.includes(stage)) continue;
    selected.push(entry);
  }
  return snapshotHermitModelTrace(selected);
}
