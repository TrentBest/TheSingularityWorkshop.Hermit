const MAX_LOCATIONS = 37;
const MAX_SLOTS = 128;
const MAX_COORDINATE = 10_000;
const QUEST_ARCHETYPES = new Set(["rescue", "beast", "mystery"]);
const SLOT_KINDS = new Set(["objective", "encounter", "landmark", "prop", "clue", "exit"]);

function record(value, label, allowed, required) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data object.");
  }
  const keys = Reflect.ownKeys(value);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !allowed.includes(key) ||
        !descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " contains unsupported or executable properties.");
    }
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) throw new TypeError(label + " is missing " + key + ".");
  }
  return value;
}

function id(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > 128 ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(value)) {
    throw new TypeError(label + " must be a stable non-empty identity.");
  }
  return value;
}

function digest(value, label) {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) {
    throw new TypeError(label + " must be a SHA-256 digest.");
  }
  return value.toLowerCase();
}

function text(value, label, max = 256) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max) {
    throw new TypeError(label + " must be non-empty text within its limit.");
  }
  return value;
}

function denseArray(value, label, maximum) {
  if (!Array.isArray(value) || value.length > maximum) {
    throw new RangeError(label + " must be a bounded array.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.length !== value.length + 1 || keys.some(key =>
    key !== "length" && (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) ||
      Number(key) >= value.length || !descriptors[key].enumerable ||
      !Object.hasOwn(descriptors[key], "value")))) {
    throw new TypeError(label + " must be a dense data array without extra properties.");
  }
  return value;
}

function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Creates an immutable, source-pinned playable slice of a prepared world.
 *
 * The derivative selects existing source biome/region/location identities and
 * declares a small set of local tabletop coordinates and bounded content slots.
 * It does not create canonical geography, world facts, actors, or executable
 * behavior. Domain hosts remain authoritative for source resolution and state.
 */
export function createPreparedWorldDerivative(input) {
  record(input, "Prepared world derivative", [
    "schemaVersion", "derivativeId", "revision", "source", "biomeId",
    "regionId", "title", "description", "allowedQuestArchetypes", "locations", "slots"
  ], [
    "schemaVersion", "derivativeId", "revision", "source", "biomeId",
    "regionId", "title", "description", "allowedQuestArchetypes", "locations", "slots"
  ]);
  if (input.schemaVersion !== 1) throw new TypeError("Unsupported prepared world derivative schema.");
  const derivativeId = id(input.derivativeId, "Derivative identity");
  if (!Number.isSafeInteger(input.revision) || input.revision < 1) {
    throw new RangeError("Derivative revision must be a positive safe integer.");
  }
  const source = record(input.source, "Prepared world source",
    ["domainId", "artifactId", "artifactRevision", "sha256"],
    ["domainId", "artifactId", "artifactRevision", "sha256"]);
  const stableSource = {
    domainId: id(source.domainId, "Source domain identity"),
    artifactId: id(source.artifactId, "Source artifact identity"),
    artifactRevision: id(source.artifactRevision, "Source artifact revision"),
    sha256: digest(source.sha256, "Source artifact digest")
  };
  const biomeId = id(input.biomeId, "Source biome identity");
  const regionId = id(input.regionId, "Source region identity");
  const title = text(input.title, "Derivative title", 120);
  const description = text(input.description, "Derivative description", 1024);

  denseArray(input.allowedQuestArchetypes, "Allowed quest archetypes", QUEST_ARCHETYPES.size);
  if (input.allowedQuestArchetypes.length === 0) {
    throw new RangeError("Allowed quest archetypes must be a non-empty bounded array.");
  }
  const archetypes = [];
  for (const item of input.allowedQuestArchetypes) {
    if (!QUEST_ARCHETYPES.has(item) || archetypes.includes(item)) {
      throw new TypeError("Allowed quest archetypes contain an unsupported or duplicate value.");
    }
    archetypes.push(item);
  }

  denseArray(input.locations, "Prepared world derivative locations", MAX_LOCATIONS);
  if (input.locations.length === 0) {
    throw new RangeError("Prepared world derivative locations must contain 1 to " + MAX_LOCATIONS + " entries.");
  }
  const locationIds = new Set();
  const sourceLocationIds = new Set();
  const coordinates = new Set();
  const locations = input.locations.map((item, index) => {
    record(item, "Location " + index,
      ["locationId", "sourceLocationId", "name", "description", "q", "r"],
      ["locationId", "sourceLocationId", "name", "description", "q", "r"]);
    const locationId = id(item.locationId, "Derivative location identity");
    const sourceLocationId = id(item.sourceLocationId, "Source location identity");
    const name = text(item.name, "Location name", 120);
    const detail = text(item.description, "Location description", 512);
    if (!Number.isSafeInteger(item.q) || Math.abs(item.q) > MAX_COORDINATE ||
        !Number.isSafeInteger(item.r) || Math.abs(item.r) > MAX_COORDINATE) {
      throw new RangeError("Location axial coordinates must be bounded integers.");
    }
    const coordinate = item.q + "," + item.r;
    if (locationIds.has(locationId)) throw new TypeError("Duplicate derivative location identity.");
    if (sourceLocationIds.has(sourceLocationId)) throw new TypeError("Duplicate source location identity.");
    if (coordinates.has(coordinate)) throw new TypeError("Duplicate derivative axial coordinate.");
    locationIds.add(locationId);
    sourceLocationIds.add(sourceLocationId);
    coordinates.add(coordinate);
    return { locationId, sourceLocationId, name, description: detail, q: item.q, r: item.r };
  });

  denseArray(input.slots, "Prepared world derivative slots", MAX_SLOTS);
  if (input.slots.length > MAX_SLOTS) {
    throw new RangeError("Prepared world derivative slots exceed their bound.");
  }
  const slotIds = new Set();
  const slots = input.slots.map((item, index) => {
    record(item, "Content slot " + index,
      ["slotId", "locationId", "kind", "capacity"], ["slotId", "locationId", "kind", "capacity"]);
    const slotId = id(item.slotId, "Content slot identity");
    if (slotIds.has(slotId)) throw new TypeError("Duplicate content slot identity.");
    slotIds.add(slotId);
    if (!locationIds.has(item.locationId)) throw new TypeError("Content slot references an unknown derivative location.");
    if (!SLOT_KINDS.has(item.kind)) throw new TypeError("Unsupported prepared-world content slot kind.");
    if (!Number.isSafeInteger(item.capacity) || item.capacity < 1 || item.capacity > 16) {
      throw new RangeError("Content slot capacity must be between 1 and 16.");
    }
    return { slotId, locationId: item.locationId, kind: item.kind, capacity: item.capacity };
  });

  return freezeDeep({
    schemaVersion: 1,
    derivativeId,
    revision: input.revision,
    source: stableSource,
    biomeId,
    regionId,
    title,
    description,
    allowedQuestArchetypes: archetypes,
    locations,
    slots
  });
}

/** Revalidates untrusted derivative data and returns a detached immutable copy. */
export function validatePreparedWorldDerivative(value) {
  return createPreparedWorldDerivative(value);
}
