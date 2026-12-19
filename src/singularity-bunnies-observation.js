const SCHEMA = "hermit.singularity-bunnies-observation.v1";
const MAX_RABBITS = 128;
const MAX_SESSIONS = 1_024;
const MAX_ID = 128;
const COMMIT = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/;
const STAT_KEYS = Object.freeze([
  "tick", "count", "capacity", "totalBirths", "ageDeaths", "energyDeaths",
  "meanAgeTicks", "meanEnergy", "minimumEnergy", "maximumEnergy",
  "restingCount", "totalWanderingRabbitTicks", "totalRestingRabbitTicks"
]);
const ROOT_KEYS = Object.freeze([
  "schema", "sourceCommit", "hostId", "sessionId", "scenarioId", "worldFrame",
  "revision", "capturedAt", "population", "rabbitSample"
]);

function fail(message) {
  throw new TypeError(`Invalid Singularity Bunnies observation: ${message}`);
}

function record(value, allowed, required, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    fail(`${label} must be a plain object.`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string" || !allowed.includes(key))) {
    fail(`${label} contains unsupported properties.`);
  }
  for (const key of keys) {
    const descriptor = descriptors[key];
    if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      fail(`${label} must contain enumerable data properties only.`);
    }
  }
  for (const key of required) {
    if (!Object.hasOwn(descriptors, key)) fail(`${label} is missing ${key}.`);
  }
  return Object.fromEntries(keys.map(key => [key, descriptors[key].value]));
}

function id(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_ID || !ID.test(value)) {
    fail(`${label} must be a bounded identifier.`);
  }
  return value;
}

function integer(value, label, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) fail(`${label} must be a safe integer >= ${minimum}.`);
  return value;
}

function finite(value, label, minimum = -Infinity) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum) {
    fail(`${label} must be finite and >= ${minimum}.`);
  }
  return value;
}

function denseDataArray(value, maximum, label) {
  if (!Array.isArray(value) || value.length > maximum) {
    fail(`${label} must be an array with at most ${maximum} entries.`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors).filter(key => key !== "length");
  if (keys.length !== value.length) fail(`${label} must not be sparse.`);
  const items = [];
  for (let index = 0; index < value.length; index++) {
    const descriptor = descriptors[String(index)];
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      fail(`${label} must contain enumerable data entries only.`);
    }
    items.push(descriptor.value);
  }
  if (keys.some(key => typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)) {
    fail(`${label} contains unsupported array properties.`);
  }
  return items;
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function normalizePopulation(value) {
  const stats = record(value, STAT_KEYS, STAT_KEYS, "population");
  const result = {
    tick: integer(stats.tick, "population.tick"),
    count: integer(stats.count, "population.count"),
    capacity: integer(stats.capacity, "population.capacity", 1),
    totalBirths: integer(stats.totalBirths, "population.totalBirths"),
    ageDeaths: integer(stats.ageDeaths, "population.ageDeaths"),
    energyDeaths: integer(stats.energyDeaths, "population.energyDeaths"),
    meanAgeTicks: finite(stats.meanAgeTicks, "population.meanAgeTicks", 0),
    meanEnergy: finite(stats.meanEnergy, "population.meanEnergy", 0),
    minimumEnergy: finite(stats.minimumEnergy, "population.minimumEnergy", 0),
    maximumEnergy: finite(stats.maximumEnergy, "population.maximumEnergy", 0),
    restingCount: integer(stats.restingCount, "population.restingCount"),
    totalWanderingRabbitTicks: integer(stats.totalWanderingRabbitTicks, "population.totalWanderingRabbitTicks"),
    totalRestingRabbitTicks: integer(stats.totalRestingRabbitTicks, "population.totalRestingRabbitTicks")
  };
  if (result.count > result.capacity) fail("population.count cannot exceed capacity.");
  if (result.restingCount > result.count) fail("population.restingCount cannot exceed count.");
  if (result.minimumEnergy > result.maximumEnergy) fail("population energy range is inverted.");
  if (result.count === 0) {
    if (result.restingCount !== 0 || result.meanAgeTicks !== 0 || result.meanEnergy !== 0 ||
        result.minimumEnergy !== 0 || result.maximumEnergy !== 0) {
      fail("empty population statistics must use zero-valued aggregates.");
    }
  } else if (result.meanEnergy < result.minimumEnergy || result.meanEnergy > result.maximumEnergy) {
    fail("population.meanEnergy must be within the reported energy range.");
  }
  return result;
}

function normalizeRabbit(value, index, seen) {
  const rabbit = record(value,
    ["id", "ageTicks", "x", "y", "energy", "behavior"],
    ["id", "ageTicks", "x", "y", "energy", "behavior"],
    `rabbitSample.rabbits[${index}]`);
  const rabbitId = integer(rabbit.id, `rabbitSample.rabbits[${index}].id`, 1);
  if (seen.has(rabbitId)) fail(`duplicate rabbit identity ${rabbitId}.`);
  seen.add(rabbitId);
  if (!["Wandering", "Resting"].includes(rabbit.behavior)) {
    fail(`rabbitSample.rabbits[${index}].behavior is unsupported.`);
  }
  return {
    id: rabbitId,
    ageTicks: integer(rabbit.ageTicks, `rabbitSample.rabbits[${index}].ageTicks`),
    x: finite(rabbit.x, `rabbitSample.rabbits[${index}].x`),
    y: finite(rabbit.y, `rabbitSample.rabbits[${index}].y`),
    energy: finite(rabbit.energy, `rabbitSample.rabbits[${index}].energy`, 0),
    behavior: rabbit.behavior
  };
}

/**
 * Validates and freezes a host-projected, read-only observation of the native
 * SingularityBunnies simulation. This is a consumer contract, not a transport.
 */
export function createSingularityBunniesObservation(value = {}) {
  const root = record(value, ROOT_KEYS, ROOT_KEYS, "root");
  if (root.schema !== SCHEMA) fail("unsupported schema.");
  if (typeof root.sourceCommit !== "string" || !COMMIT.test(root.sourceCommit)) {
    fail("sourceCommit must identify the exact source commit.");
  }
  const hostId = id(root.hostId, "hostId");
  const sessionId = id(root.sessionId, "sessionId");
  const scenarioId = id(root.scenarioId, "scenarioId");
  const worldFrame = id(root.worldFrame, "worldFrame");
  const revision = integer(root.revision, "revision", 1);
  if (typeof root.capturedAt !== "string" || !Number.isFinite(Date.parse(root.capturedAt))) {
    fail("capturedAt must be a valid timestamp.");
  }

  const population = normalizePopulation(root.population);
  const sample = record(root.rabbitSample, ["mode", "rabbits"], ["mode", "rabbits"], "rabbitSample");
  if (!["selected", "complete"].includes(sample.mode)) fail("rabbitSample.mode must be selected or complete.");
  const sampledRabbits = denseDataArray(sample.rabbits, MAX_RABBITS, "rabbitSample.rabbits");
  if (sample.mode === "complete" && sampledRabbits.length !== population.count) {
    fail("a complete rabbit sample must contain exactly population.count entries.");
  }
  if (sample.mode === "selected" && sampledRabbits.length > population.count) {
    fail("a selected rabbit sample cannot exceed population.count.");
  }
  const seen = new Set();
  const rabbits = sampledRabbits.map((rabbit, index) => normalizeRabbit(rabbit, index, seen));

  return deepFreeze({
    schema: SCHEMA,
    sourceCommit: root.sourceCommit.toLowerCase(),
    hostId,
    sessionId,
    scenarioId,
    worldFrame,
    revision,
    capturedAt: root.capturedAt,
    population,
    rabbitSample: { mode: sample.mode, rabbits }
  });
}

/**
 * Creates a read-only adapter around a trusted host observation callback.
 * Session revision state is process-local and bounded. Hosts must release a
 * session when its trusted lifecycle ends; this is not durable replay storage.
 */
export function createSingularityBunniesObservationAdapter({ readObservation } = {}) {
  if (typeof readObservation !== "function") {
    throw new TypeError("A host-owned readObservation function is required.");
  }
  const latestRevision = new Map();
  const activeSessions = new Set();
  const firstObservationReservations = new Set();
  return Object.freeze({
    async observe(sessionId, { signal } = {}) {
      id(sessionId, "sessionId");
      if (signal?.aborted) throw signal.reason ?? new Error("Observation cancelled.");
      if (activeSessions.has(sessionId)) fail("an observation for this session is already in progress.");
      const isNewSession = !latestRevision.has(sessionId);
      if (isNewSession && latestRevision.size + firstObservationReservations.size >= MAX_SESSIONS) {
        fail("tracked session capacity reached; release a completed session before observing a new one.");
      }
      activeSessions.add(sessionId);
      if (isNewSession) firstObservationReservations.add(sessionId);
      try {
        const raw = await readObservation(sessionId, { signal });
        if (signal?.aborted) throw signal.reason ?? new Error("Observation cancelled.");
        const observation = createSingularityBunniesObservation(raw);
        if (observation.sessionId !== sessionId) fail("host returned a different visitor session.");
        const previous = latestRevision.get(sessionId) ?? 0;
        if (observation.revision <= previous) fail("observation revision did not advance.");
        latestRevision.set(sessionId, observation.revision);
        return observation;
      } finally {
        activeSessions.delete(sessionId);
        firstObservationReservations.delete(sessionId);
      }
    },
    releaseSession(sessionId) {
      id(sessionId, "sessionId");
      if (activeSessions.has(sessionId)) fail("cannot release a session while its observation is in progress.");
      return latestRevision.delete(sessionId);
    }
  });
}

export const SINGULARITY_BUNNIES_OBSERVATION_SCHEMA = SCHEMA;
export const SINGULARITY_BUNNIES_OBSERVATION_MAX_RABBITS = MAX_RABBITS;
export const SINGULARITY_BUNNIES_OBSERVATION_MAX_SESSIONS = MAX_SESSIONS;
