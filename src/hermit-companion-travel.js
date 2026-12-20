const SCHEMA = "hermit.companion-travel.v1";
const IDENTITY_ID = "hermit";
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const PROFILE_KEYS = new Set(["schema", "identityId", "revision", "relationship", "travelPreference", "firstMetAt"]);
const ENCOUNTER_KEYS = new Set(["experienceId", "encounterId"]);

export class HermitTravelError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HermitTravelError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new HermitTravelError(code, message);
}

function readRecord(value, allowedKeys, requiredKeys, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    fail("INVALID_PROFILE", `${label} must be a plain data object.`);
  }
  const result = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !allowedKeys.has(key)) {
      fail("INVALID_PROFILE", `${label} contains an unsupported property.`);
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      fail("INVALID_PROFILE", `${label} must contain enumerable data properties only.`);
    }
    result[key] = descriptor.value;
  }
  for (const key of requiredKeys) {
    if (!Object.hasOwn(result, key)) fail("INVALID_PROFILE", `${label} is missing ${key}.`);
  }
  return result;
}

function identifier(value, label) {
  if (typeof value !== "string" || !IDENTIFIER.test(value)) {
    fail("INVALID_IDENTIFIER", `${label} must be a 1-128 character stable identifier.`);
  }
  return value;
}

function revision(value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    fail("INVALID_REVISION", "Revision must be a non-negative safe integer.");
  }
  return value;
}

function nextRevision(current, expectedRevision) {
  revision(expectedRevision);
  if (current.revision !== expectedRevision) {
    fail("STALE_REVISION", "Companion travel state changed; reload before retrying.");
  }
  if (current.revision === Number.MAX_SAFE_INTEGER) {
    fail("INVALID_REVISION", "Companion travel revision cannot be incremented safely.");
  }
  return current.revision + 1;
}

/** Validates a portable companion relationship snapshot; storage is host-owned. */
export function validateHermitTravelProfile(input) {
  const value = readRecord(input, PROFILE_KEYS,
    ["schema", "identityId", "revision", "relationship", "travelPreference", "firstMetAt"],
    "Companion travel profile");
  if (value.schema !== SCHEMA) fail("UNSUPPORTED_SCHEMA", "Unsupported companion travel schema.");
  if (value.identityId !== IDENTITY_ID) fail("IDENTITY_MISMATCH", "Travel profile must retain Hermit's stable identity.");
  revision(value.revision);
  if (!["unmet", "met"].includes(value.relationship)) {
    fail("INVALID_RELATIONSHIP", "relationship must be unmet or met.");
  }
  if (!["paused", "follow"].includes(value.travelPreference)) {
    fail("INVALID_PREFERENCE", "travelPreference must be paused or follow.");
  }
  let firstMetAt = null;
  if (value.firstMetAt !== null) {
    const encounter = readRecord(value.firstMetAt, ENCOUNTER_KEYS,
      ["experienceId", "encounterId"], "firstMetAt");
    firstMetAt = Object.freeze({
      experienceId: identifier(encounter.experienceId, "firstMetAt.experienceId"),
      encounterId: identifier(encounter.encounterId, "firstMetAt.encounterId")
    });
  }
  if (value.relationship === "unmet" && (firstMetAt !== null || value.travelPreference !== "paused")) {
    fail("INVALID_RELATIONSHIP", "An unmet visitor cannot have a first encounter or traveling preference.");
  }
  if (value.relationship === "met" && firstMetAt === null) {
    fail("INVALID_RELATIONSHIP", "A met relationship requires its first encounter reference.");
  }
  return Object.freeze({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    revision: value.revision,
    relationship: value.relationship,
    travelPreference: value.travelPreference,
    firstMetAt
  });
}

/** Creates an un-met profile. The authenticated host persists it using CAS. */
export function createHermitTravelProfile() {
  return validateHermitTravelProfile({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    revision: 0,
    relationship: "unmet",
    travelPreference: "paused",
    firstMetAt: null
  });
}

/** First contact establishes the relationship and defaults to accompanying the visitor. */
export function recordHermitMeeting(profile, expectedRevision, encounter) {
  const current = validateHermitTravelProfile(profile);
  if (current.relationship === "met") return current;
  const next = nextRevision(current, expectedRevision);
  const source = readRecord(encounter, ENCOUNTER_KEYS,
    ["experienceId", "encounterId"], "encounter");
  return validateHermitTravelProfile({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    revision: next,
    relationship: "met",
    travelPreference: "follow",
    firstMetAt: {
      experienceId: identifier(source.experienceId, "encounter.experienceId"),
      encounterId: identifier(source.encounterId, "encounter.encounterId")
    }
  });
}

/** A visitor can pause or resume Hermit's travel without erasing the relationship. */
export function setHermitTravelPreference(profile, preference, expectedRevision) {
  const current = validateHermitTravelProfile(profile);
  if (current.relationship !== "met") {
    fail("NOT_MET", "Hermit cannot travel with a visitor before their first meeting.");
  }
  if (!["paused", "follow"].includes(preference)) {
    fail("INVALID_PREFERENCE", "Preference must be paused or follow.");
  }
  if (current.travelPreference === preference) return current;
  const next = nextRevision(current, expectedRevision);
  return validateHermitTravelProfile({
    ...current,
    revision: next,
    travelPreference: preference
  });
}

/**
 * Resolves companion eligibility for any destination, including an Experience
 * the visitor has never visited. This is a data decision, not a spawn or grant.
 */
export function resolveHermitTravelPresence(profile, destinationExperienceId) {
  const current = validateHermitTravelProfile(profile);
  const destination = identifier(destinationExperienceId, "destinationExperienceId");
  const accompanies = current.relationship === "met" && current.travelPreference === "follow";
  return Object.freeze({
    identityId: IDENTITY_ID,
    destinationExperienceId: destination,
    status: accompanies ? "accompanies" : current.relationship === "unmet" ? "not-met" : "paused",
    accompanies,
    relationshipRevision: current.revision
  });
}

export const hermitTravelContract = Object.freeze({
  schema: SCHEMA,
  identityId: IDENTITY_ID,
  relationshipStates: Object.freeze(["unmet", "met"]),
  travelPreferences: Object.freeze(["paused", "follow"])
});
