/**
 * Music perception is supplied by a trusted host/audio-analysis adapter.
 * This policy consumes compact features; it does not capture microphone audio.
 */
const OBSERVATION_SCHEMA = "hermit.music-observation.v1";
const RESPONSE_SCHEMA = "hermit.music-response.v1";
const OBSERVATION_KEYS = new Set([
  "schema", "source", "revision", "observedAt", "energy", "groove", "confidence", "bpm"
]);

function snapshotObservation(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return null;

  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string" || !OBSERVATION_KEYS.has(key) ||
      !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) return null;

  const required = ["schema", "source", "revision", "observedAt", "energy", "groove", "confidence"];
  if (required.some(key => !Object.hasOwn(descriptors, key))) return null;
  const snapshot = Object.create(null);
  for (const key of keys) snapshot[key] = descriptors[key].value;
  return snapshot;
}

function validUnitInterval(value) {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Validate and detach a host observation before deriving any companion response. */
export function validateMusicObservation(value) {
  const observation = snapshotObservation(value);
  if (!observation || observation.schema !== OBSERVATION_SCHEMA || observation.source !== "host") return null;
  if (!Number.isSafeInteger(observation.revision) || observation.revision < 1) return null;
  if (typeof observation.observedAt !== "string" || !observation.observedAt.trim() ||
      !Number.isFinite(Date.parse(observation.observedAt))) return null;
  for (const key of ["energy", "groove", "confidence"]) {
    if (!validUnitInterval(observation[key])) return null;
  }
  if (Object.hasOwn(observation, "bpm") && observation.bpm !== null &&
      (!Number.isFinite(observation.bpm) || observation.bpm < 30 || observation.bpm > 300)) return null;
  return Object.freeze(observation);
}

export function evaluateMusicObservation(value, { threshold = 0.72 } = {}) {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError("Threshold must be between 0 and 1.");
  }
  const observation = validateMusicObservation(value);
  if (!observation) return null;

  const score = observation.energy * observation.groove * observation.confidence;
  const dance = score >= threshold;
  return Object.freeze({
    schema: RESPONSE_SCHEMA,
    sourceRevision: observation.revision,
    score: Number(score.toFixed(4)),
    expression: dance ? "dance" : "attend",
    intensity: dance ? Math.min(1, Math.max(0.35, observation.energy)) : 0.25,
    durationMs: dance ? 8000 : 1800,
    utterance: dance ? "DANCE PARTY!!!!!!!" : null
  });
}

/**
 * Stateful stream guard for host observations. Revisions advance only when a
 * valid observation is accepted, so malformed events cannot consume a revision.
 */
export function createMusicResponsePolicy(options) {
  let latestRevision = 0;
  return Object.freeze({
    evaluate(value) {
      const observation = validateMusicObservation(value);
      if (!observation || observation.revision <= latestRevision) return null;
      const response = evaluateMusicObservation(observation, options);
      if (!response) return null;
      latestRevision = observation.revision;
      return response;
    },
    get latestRevision() {
      return latestRevision;
    }
  });
}
