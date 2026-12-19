import { HERMIT_RIGS } from "./hermit-rig-catalog.js";

const SCHEMA = "hermit.companion-profile.v1";
const IDENTITY_ID = "hermit";
const FORM_IDS = new Set(Object.keys(HERMIT_RIGS));
const ALLOWED_KEYS = new Set(["schema", "identityId", "preferredFormId", "revision"]);

export class HermitAvatarProfileError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HermitAvatarProfileError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new HermitAvatarProfileError(code, message);
}

function readDataRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    fail("INVALID_PROFILE", "Avatar profile must be a plain data object.");
  }
  const result = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !ALLOWED_KEYS.has(key)) {
      fail("INVALID_PROFILE", "Avatar profile contains an unsupported property.");
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor)) {
      fail("INVALID_PROFILE", "Avatar profile cannot contain accessors.");
    }
    result[key] = descriptor.value;
  }
  return result;
}

/**
 * Validates a portable preference snapshot. It contains semantic form identity
 * only: never an asset URL, rig handle, owner claim, permission, or executable.
 */
export function validateHermitAvatarProfile(input) {
  const value = readDataRecord(input);
  if (value.schema !== SCHEMA) fail("UNSUPPORTED_SCHEMA", "Unsupported Hermit avatar profile schema.");
  if (value.identityId !== IDENTITY_ID) fail("IDENTITY_MISMATCH", "Avatar profile must retain Hermit's stable identity.");
  if (!Number.isSafeInteger(value.revision) || value.revision < 0) {
    fail("INVALID_REVISION", "Avatar profile revision must be a non-negative safe integer.");
  }
  if (value.preferredFormId !== null && !FORM_IDS.has(value.preferredFormId)) {
    fail("UNKNOWN_FORM", "Preferred form must be a known stable semantic form ID or null.");
  }
  return Object.freeze({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    preferredFormId: value.preferredFormId,
    revision: value.revision
  });
}

/** Creates the initial profile; persistence remains the authenticated host's job. */
export function createHermitAvatarProfile({ preferredFormId = null } = {}) {
  return validateHermitAvatarProfile({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    preferredFormId,
    revision: 0
  });
}

/**
 * Applies an explicit user choice as a pure revisioned transition. The host
 * must persist it with its atomic CAS adapter; this function is not storage.
 */
export function selectHermitAvatarForm(profile, preferredFormId, expectedRevision) {
  const current = validateHermitAvatarProfile(profile);
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    fail("INVALID_REVISION", "Expected revision must be a non-negative safe integer.");
  }
  if (current.revision !== expectedRevision) {
    fail("STALE_REVISION", "Avatar preference changed; reload before selecting again.");
  }
  if (!FORM_IDS.has(preferredFormId)) fail("UNKNOWN_FORM", "Selected form is not in the semantic rig catalog.");
  if (current.revision === Number.MAX_SAFE_INTEGER) {
    fail("INVALID_REVISION", "Avatar profile revision cannot be incremented safely.");
  }
  return validateHermitAvatarProfile({
    schema: SCHEMA,
    identityId: IDENTITY_ID,
    preferredFormId,
    revision: current.revision + 1
  });
}

export const hermitAvatarProfileContract = Object.freeze({
  schema: SCHEMA,
  identityId: IDENTITY_ID,
  supportedFormIds: Object.freeze([...FORM_IDS])
});
