import { validatePortableBotIntent } from "./portable-bot-intent-validator.js";

const PACKAGE_SCHEMA = "hermit.portable-bot-package";
const PACKAGE_VERSION = "0.1.0";
const MAX_PACKAGE_BYTES = 512 * 1024;
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const DIGEST = /^sha-256:[a-f0-9]{64}$/;
const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

export class PortableBotPackageError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PortableBotPackageError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new PortableBotPackageError(code, message);
}

function cloneData(value, path = "$", seen = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "object") fail("INVALID_DATA", `${path} contains a non-JSON value.`);
  if (seen.has(value)) fail("INVALID_DATA", `${path} contains a cycle.`);
  seen.add(value);
  let copy;
  if (Array.isArray(value)) {
    copy = [];
    for (let i = 0; i < value.length; i += 1) {
      if (!Object.hasOwn(value, i)) fail("INVALID_DATA", `${path} contains a sparse array.`);
      const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
      if (!descriptor || !("value" in descriptor)) fail("INVALID_DATA", `${path} contains an accessor.`);
      copy.push(cloneData(descriptor.value, `${path}[${i}]`, seen));
    }
    if (Reflect.ownKeys(value).some(key => key !== "length" &&
        !(typeof key === "string" && /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < value.length))) {
      fail("INVALID_DATA", `${path} contains extra array properties.`);
    }
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) fail("INVALID_DATA", `${path} must be a plain record.`);
    copy = {};
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string" || FORBIDDEN.has(key)) fail("INVALID_DATA", `${path} contains an unsafe property name.`);
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) fail("INVALID_DATA", `${path} contains an accessor.`);
      copy[key] = cloneData(descriptor.value, `${path}.${key}`, seen);
    }
  }
  seen.delete(value);
  return copy;
}

function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function requiredText(value, path, max = 256, pattern = null) {
  if (typeof value !== "string" || value.length < 1 || value.length > max || (pattern && !pattern.test(value))) {
    fail("INVALID_PACKAGE", `${path} must be a non-empty bounded string in the required format.`);
  }
  return value;
}

function positiveRevision(value, path) {
  if (!Number.isSafeInteger(value) || value < 1) fail("INVALID_PACKAGE", `${path} must be a positive safe integer.`);
  return value;
}

function validatePayload(input) {
  const payload = cloneData(input, "payload");
  const rootKeys = ["packageId", "revision", "intent", "target", "requirements", "provenance"];
  if (!payload || Array.isArray(payload) || Object.keys(payload).length !== rootKeys.length ||
      rootKeys.some(key => !Object.hasOwn(payload, key))) {
    fail("INVALID_PACKAGE", "Package payload must contain exactly packageId, revision, intent, target, requirements, and provenance.");
  }
  requiredText(payload.packageId, "packageId", 256, /^[A-Za-z][A-Za-z0-9+.-]*:/);
  positiveRevision(payload.revision, "revision");

  const intentResult = validatePortableBotIntent(payload.intent);
  if (!intentResult.valid) fail("INVALID_INTENT", "Portable bot intent failed validation.");

  const target = payload.target;
  if (!target || Array.isArray(target) || Object.keys(target).length !== 5 ||
      !["botId", "botBuild", "adapterId", "adapterVersion", "manifestDigest"].every(key => Object.hasOwn(target, key))) {
    fail("INVALID_PACKAGE", "target must contain exactly botId, botBuild, adapterId, adapterVersion, and manifestDigest.");
  }
  requiredText(target.botId, "target.botId", 128, ID);
  requiredText(target.botBuild, "target.botBuild", 128);
  requiredText(target.adapterId, "target.adapterId", 128, ID);
  requiredText(target.adapterVersion, "target.adapterVersion", 64);
  requiredText(target.manifestDigest, "target.manifestDigest", 72, DIGEST);

  const requirements = payload.requirements;
  if (!requirements || Array.isArray(requirements) || Object.keys(requirements).length !== 3 ||
      !["capabilities", "dependencies", "assumptions"].every(key => Object.hasOwn(requirements, key))) {
    fail("INVALID_PACKAGE", "requirements must contain exactly capabilities, dependencies, and assumptions.");
  }
  if (!Array.isArray(requirements.capabilities) || requirements.capabilities.length > 128) {
    fail("INVALID_PACKAGE", "requirements.capabilities must contain at most 128 entries.");
  }
  const expectedCapabilities = payload.intent.goals.map(goal => ({ id: goal.capability, version: goal.capabilityVersion }));
  const normalized = items => [...items].sort((a, b) => a.id.localeCompare(b.id) || a.version.localeCompare(b.version));
  const declared = requirements.capabilities.map((item, index) => {
    if (!item || Array.isArray(item) || Object.keys(item).length !== 2 ||
        !Object.hasOwn(item, "id") || !Object.hasOwn(item, "version")) {
      fail("INVALID_PACKAGE", `requirements.capabilities[${index}] must contain exactly id and version.`);
    }
    requiredText(item.id, `requirements.capabilities[${index}].id`, 160);
    requiredText(item.version, `requirements.capabilities[${index}].version`, 64);
    return { id: item.id, version: item.version };
  });
  if (canonicalJson(normalized(declared)) !== canonicalJson(normalized(expectedCapabilities))) {
    fail("CAPABILITY_REQUIREMENTS_MISMATCH", "Declared capability requirements must exactly match the intent goals.");
  }
  for (const field of ["dependencies", "assumptions"]) {
    if (!Array.isArray(requirements[field]) || requirements[field].length > 128) {
      fail("INVALID_PACKAGE", `requirements.${field} must be an array containing at most 128 entries.`);
    }
  }

  const provenance = payload.provenance;
  const provenanceKeys = ["authorRef", "sourceRevision", "parentRevision", "createdAt", "toolVersion"];
  if (!provenance || Array.isArray(provenance) || Object.keys(provenance).length !== provenanceKeys.length ||
      provenanceKeys.some(key => !Object.hasOwn(provenance, key))) {
    fail("INVALID_PACKAGE", "provenance must contain exactly authorRef, sourceRevision, parentRevision, createdAt, and toolVersion.");
  }
  requiredText(provenance.authorRef, "provenance.authorRef", 256);
  requiredText(provenance.sourceRevision, "provenance.sourceRevision", 128);
  if (provenance.parentRevision !== null) {
    positiveRevision(provenance.parentRevision, "provenance.parentRevision");
    if (provenance.parentRevision >= payload.revision) {
      fail("INVALID_REVISION_LINEAGE", "provenance.parentRevision must be lower than the package revision.");
    }
  }
  requiredText(provenance.createdAt, "provenance.createdAt", 40);
  if (!Number.isFinite(Date.parse(provenance.createdAt))) fail("INVALID_PACKAGE", "provenance.createdAt must be a valid timestamp.");
  requiredText(provenance.toolVersion, "provenance.toolVersion", 64);

  const serialized = canonicalJson(payload);
  if (new TextEncoder().encode(serialized).length > MAX_PACKAGE_BYTES) {
    fail("PACKAGE_TOO_LARGE", "Portable bot package exceeds the 512 KiB bound.");
  }
  return freezeDeep(payload);
}

async function digestPayload(payload, cryptoProvider) {
  if (!cryptoProvider?.subtle?.digest) fail("CRYPTO_UNAVAILABLE", "A Web Crypto SHA-256 implementation is required.");
  const bytes = new TextEncoder().encode(canonicalJson(payload));
  const digest = await cryptoProvider.subtle.digest("SHA-256", bytes);
  return "sha-256:" + [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Creates an immutable, data-only portable package. This digest detects
 * accidental or malicious content changes; it is not a signature or approval.
 */
export async function createHermitPortableBotPackage(input, { cryptoProvider = globalThis.crypto } = {}) {
  const payload = validatePayload(input);
  const digest = await digestPayload(payload, cryptoProvider);
  return freezeDeep({
    schema: PACKAGE_SCHEMA,
    version: PACKAGE_VERSION,
    payload,
    integrity: { algorithm: "sha-256", digest }
  });
}

/** Revalidates structure, intent, requirements, and the canonical payload digest. */
export async function verifyHermitPortableBotPackage(value, { cryptoProvider = globalThis.crypto } = {}) {
  const envelope = cloneData(value, "package");
  if (!envelope || Array.isArray(envelope) || Object.keys(envelope).length !== 4 ||
      !["schema", "version", "payload", "integrity"].every(key => Object.hasOwn(envelope, key)) ||
      envelope.schema !== PACKAGE_SCHEMA || envelope.version !== PACKAGE_VERSION) {
    fail("INVALID_ENVELOPE", "Unsupported or malformed portable package envelope.");
  }
  if (!envelope.integrity || Array.isArray(envelope.integrity) ||
      Object.keys(envelope.integrity).length !== 2 ||
      envelope.integrity.algorithm !== "sha-256" || !DIGEST.test(envelope.integrity.digest)) {
    fail("INVALID_INTEGRITY", "Package integrity record is malformed.");
  }
  const payload = validatePayload(envelope.payload);
  const actual = await digestPayload(payload, cryptoProvider);
  if (actual !== envelope.integrity.digest) fail("INTEGRITY_MISMATCH", "Package payload does not match its SHA-256 integrity digest.");
  return Object.freeze({ valid: true, packageId: payload.packageId, revision: payload.revision, digest: actual });
}
