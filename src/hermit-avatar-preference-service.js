import {
  createHermitAvatarProfile,
  selectHermitAvatarForm,
  validateHermitAvatarProfile
} from "./hermit-avatar-profile.js";

const STATE_KEY = "hermitAvatarProfile";
const SCHEMA_VERSION = 1;

export class HermitAvatarPreferenceServiceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HermitAvatarPreferenceServiceError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new HermitAvatarPreferenceServiceError(code, message);
}

function requireFunction(value, name) {
  if (typeof value !== "function") throw new TypeError(`Avatar preference service requires ${name}().`);
}

/**
 * Bridges Hermit's semantic avatar preference to the existing continuity
 * service. Authentication, device authorization and atomic persistence remain
 * host responsibilities; the owner is never accepted from this API's caller.
 *
 * The profile revision protects the user preference. The continuity state
 * revision protects the complete shared-state snapshot, so concurrent writes
 * (including unrelated state changes) fail closed instead of being overwritten.
 */
export function createHermitAvatarPreferenceService({
  continuityService,
  deviceId,
  hostType
}) {
  if (!continuityService || typeof continuityService !== "object") {
    throw new TypeError("A configured continuity service is required.");
  }
  requireFunction(continuityService.handleSync, "continuityService.handleSync");
  requireFunction(continuityService.handleStateWrite, "continuityService.handleStateWrite");
  if (typeof deviceId !== "string" || !deviceId || deviceId.length > 128) {
    throw new TypeError("deviceId must be a non-empty string of at most 128 characters.");
  }
  if (typeof hostType !== "string" || !hostType || hostType.length > 128) {
    throw new TypeError("hostType must be a non-empty string of at most 128 characters.");
  }

  async function readState(context) {
    const result = await continuityService.handleSync({
      context,
      body: {
        schemaVersion: SCHEMA_VERSION,
        deviceId,
        hostType,
        cursor: null,
        limit: 1
      }
    });
    const stored = result.state.values[STATE_KEY];
    const profile = stored === undefined
      ? createHermitAvatarProfile()
      : validateHermitAvatarProfile(stored);
    return Object.freeze({
      profile,
      continuityRevision: result.state.revision
    });
  }

  async function read({ context }) {
    return readState(context);
  }

  async function select({ context, preferredFormId, expectedProfileRevision }) {
    const current = await readState(context);
    const next = selectHermitAvatarForm(
      current.profile,
      preferredFormId,
      expectedProfileRevision
    );
    const values = {
      ...currentStateValues(current, await readRawState(context))
    };
    values[STATE_KEY] = next;

    const written = await continuityService.handleStateWrite({
      context,
      body: {
        schemaVersion: SCHEMA_VERSION,
        deviceId,
        hostType,
        baseRevision: current.continuityRevision,
        values
      }
    });
    return Object.freeze({
      profile: next,
      continuityRevision: written.revision
    });
  }

  async function readRawState(context) {
    const result = await continuityService.handleSync({
      context,
      body: {
        schemaVersion: SCHEMA_VERSION,
        deviceId,
        hostType,
        cursor: null,
        limit: 1
      }
    });
    return result.state;
  }

  return Object.freeze({ read, select });
}

function currentStateValues(_current, state) {
  return state.values;
}
