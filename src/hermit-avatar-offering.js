import { HERMIT_RIGS } from "./hermit-rig-catalog.js";

const SCHEMA = "hermit.avatar-offering.v1";
const PROFILE_SCHEMA = "hermit.companion-profile.v1";
const HEX_SHA256 = /^[0-9a-f]{64}$/i;
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,191}$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const FORMS = new Set(Object.keys(HERMIT_RIGS));
const ROOT_KEYS = new Set([
  "schema", "offeringId", "experienceId", "bundle", "formId",
  "compatibility", "assets", "provenance", "capabilities",
  "motionMapping", "renderer", "resourceBudget", "accessibility"
]);

export class HermitAvatarOfferingError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HermitAvatarOfferingError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new HermitAvatarOfferingError(code, message);
}

function record(input, label, allowedKeys) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
    fail("INVALID_OFFERING", `${label} must be a plain data object.`);
  }
  const result = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || FORBIDDEN_KEYS.has(key) ||
        (allowedKeys && !allowedKeys.has(key))) {
      fail("INVALID_OFFERING", `${label} contains an unsupported property.`);
    }
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !("value" in descriptor)) {
      fail("INVALID_OFFERING", `${label} cannot contain accessors.`);
    }
    result[key] = descriptor.value;
  }
  return result;
}

function requiredString(value, label, { identifier = false, max = 512 } = {}) {
  if (typeof value !== "string" || value.length === 0 || value.length > max ||
      value !== value.trim() || /[\u0000-\u001f\u007f]/.test(value) ||
      (identifier && !IDENTIFIER.test(value))) {
    fail("INVALID_OFFERING", `${label} must be a non-empty bounded string${identifier ? " identifier" : ""}.`);
  }
  return value;
}

function digest(value, label) {
  if (typeof value !== "string" || !HEX_SHA256.test(value)) {
    fail("INVALID_DIGEST", `${label} must be a 64-character SHA-256 digest.`);
  }
  return value.toLowerCase();
}

function stringList(value, label, { min = 0, max = 64 } = {}) {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    fail("INVALID_OFFERING", `${label} must be an array with ${min}-${max} entries.`);
  }
  const values = [];
  for (let i = 0; i < value.length; i += 1) {
    if (!Object.hasOwn(value, i)) fail("INVALID_OFFERING", `${label} cannot be sparse.`);
    const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
    if (!descriptor || !("value" in descriptor)) fail("INVALID_OFFERING", `${label} cannot contain accessors.`);
    values.push(requiredString(descriptor.value, `${label}[${i}]`, { identifier: true, max: 192 }));
  }
  if (Reflect.ownKeys(value).some(key => key !== "length" &&
      !(typeof key === "string" && /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < value.length))) {
    fail("INVALID_OFFERING", `${label} cannot contain extra properties.`);
  }
  if (new Set(values).size !== values.length) fail("DUPLICATE_VALUE", `${label} cannot contain duplicates.`);
  return Object.freeze(values);
}

function positiveInteger(value, label, max) {
  if (!Number.isSafeInteger(value) || value < 1 || value > max) {
    fail("INVALID_RESOURCE_BUDGET", `${label} must be an integer from 1 through ${max}.`);
  }
  return value;
}

/**
 * Validates a Hermit-owned, Experience-scoped declaration for an avatar asset
 * offering. It is deliberately not an IMicroBundle implementation: MicroBundleDomain
 * describes executable capabilities, while this record describes data/assets.
 * Hosts must resolve and verify the pinned artifact bytes before staging any asset.
 */
export function validateHermitAvatarOffering(input) {
  const value = record(input, "Avatar offering", ROOT_KEYS);
  if (value.schema !== SCHEMA) fail("UNSUPPORTED_SCHEMA", "Unsupported avatar offering schema.");
  const offeringId = requiredString(value.offeringId, "offeringId", { identifier: true, max: 192 });
  const experienceId = requiredString(value.experienceId, "experienceId", { identifier: true, max: 192 });
  const formId = requiredString(value.formId, "formId", { identifier: true, max: 64 });
  if (!FORMS.has(formId)) fail("UNKNOWN_FORM", "Avatar offering formId is not a known semantic form.");

  const bundle = record(value.bundle, "bundle", new Set(["ontology", "version", "sha256"]));
  const ontology = requiredString(bundle.ontology, "bundle.ontology", { identifier: true, max: 192 });
  if (ontology.includes("//") || ontology.startsWith("/") || ontology.endsWith("/") ||
      ontology.split("/").some(part => part === "." || part === "..")) {
    fail("INVALID_BUNDLE_REFERENCE", "bundle.ontology must be a canonical portable ontology identifier.");
  }
  const version = requiredString(bundle.version, "bundle.version", { max: 128 });
  if (/[\\/?#%:*<>|"\s]/.test(version) || version === "." || version === "..") {
    fail("INVALID_BUNDLE_REFERENCE", "bundle.version must be an exact portable artifact version.");
  }
  const sha256 = digest(bundle.sha256, "bundle.sha256");

  const compatibility = record(value.compatibility, "compatibility", new Set(["profileSchemas"]));
  const profileSchemas = stringList(compatibility.profileSchemas, "compatibility.profileSchemas", { min: 1, max: 8 });
  if (!profileSchemas.includes(PROFILE_SCHEMA)) {
    fail("INCOMPATIBLE_PROFILE", "Offering must declare compatibility with Hermit's companion profile schema.");
  }

  if (!Array.isArray(value.assets) || value.assets.length < 1 || value.assets.length > 64) {
    fail("INVALID_ASSETS", "assets must contain 1 through 64 declared asset references.");
  }
  const assets = [];
  for (let index = 0; index < value.assets.length; index += 1) {
    if (!Object.hasOwn(value.assets, index)) fail("INVALID_ASSETS", "assets cannot be sparse.");
    const assetDescriptor = Object.getOwnPropertyDescriptor(value.assets, String(index));
    if (!assetDescriptor || !("value" in assetDescriptor)) {
      fail("INVALID_ASSETS", "assets cannot contain accessors.");
    }
    const item = record(assetDescriptor.value, `assets[${index}]`, new Set(["assetId", "role", "mediaType", "sha256"]));
    assets.push(Object.freeze({
      assetId: requiredString(item.assetId, `assets[${index}].assetId`, { identifier: true, max: 192 }),
      role: requiredString(item.role, `assets[${index}].role`, { identifier: true, max: 64 }),
      mediaType: requiredString(item.mediaType, `assets[${index}].mediaType`, { max: 128 }),
      sha256: digest(item.sha256, `assets[${index}].sha256`)
    }));
  }
  if (new Set(assets.map(x => x.assetId)).size !== assets.length) fail("DUPLICATE_ASSET", "Asset IDs must be unique.");
  if (Reflect.ownKeys(value.assets).some(key => key !== "length" &&
      !(typeof key === "string" && /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < value.assets.length))) {
    fail("INVALID_ASSETS", "assets cannot contain extra properties.");
  }

  const provenance = record(value.provenance, "provenance", new Set(["publisher", "license", "source"]));
  const capabilities = record(value.capabilities, "capabilities", new Set(["expressions", "motions"]));
  const motionMapping = record(value.motionMapping, "motionMapping", new Set(["contractId", "contractVersion"]));
  const renderer = record(value.renderer, "renderer", new Set(["contractId", "contractVersion", "requiredFeatures"]));
  const resourceBudget = record(value.resourceBudget, "resourceBudget", new Set(["maxVertices", "maxJoints", "maxTextureBytes"]));
  const accessibility = record(value.accessibility, "accessibility", new Set(["fallbackFormId", "description"]));
  const fallbackFormId = requiredString(accessibility.fallbackFormId, "accessibility.fallbackFormId", { identifier: true, max: 64 });
  if (!FORMS.has(fallbackFormId)) fail("UNKNOWN_FORM", "Accessible fallback must be a known semantic form.");
  const maxVertices = positiveInteger(resourceBudget.maxVertices, "resourceBudget.maxVertices", 10_000_000);
  const maxJoints = positiveInteger(resourceBudget.maxJoints, "resourceBudget.maxJoints", 4096);
  const maxTextureBytes = positiveInteger(resourceBudget.maxTextureBytes, "resourceBudget.maxTextureBytes", 2_147_483_648);

  return Object.freeze({
    schema: SCHEMA,
    offeringId,
    experienceId,
    bundle: Object.freeze({ ontology, version, sha256 }),
    formId,
    compatibility: Object.freeze({ profileSchemas }),
    assets: Object.freeze(assets),
    provenance: Object.freeze({
      publisher: requiredString(provenance.publisher, "provenance.publisher", { max: 192 }),
      license: requiredString(provenance.license, "provenance.license", { max: 192 }),
      source: requiredString(provenance.source, "provenance.source", { max: 512 })
    }),
    capabilities: Object.freeze({
      expressions: stringList(capabilities.expressions, "capabilities.expressions"),
      motions: stringList(capabilities.motions, "capabilities.motions")
    }),
    motionMapping: Object.freeze({
      contractId: requiredString(motionMapping.contractId, "motionMapping.contractId", { identifier: true, max: 192 }),
      contractVersion: requiredString(motionMapping.contractVersion, "motionMapping.contractVersion", { max: 128 })
    }),
    renderer: Object.freeze({
      contractId: requiredString(renderer.contractId, "renderer.contractId", { identifier: true, max: 192 }),
      contractVersion: requiredString(renderer.contractVersion, "renderer.contractVersion", { max: 128 }),
      requiredFeatures: stringList(renderer.requiredFeatures, "renderer.requiredFeatures")
    }),
    resourceBudget: Object.freeze({ maxVertices, maxJoints, maxTextureBytes }),
    accessibility: Object.freeze({
      fallbackFormId,
      description: requiredString(accessibility.description, "accessibility.description", { max: 512 })
    })
  });
}

export const hermitAvatarOfferingContract = Object.freeze({
  schema: SCHEMA,
  companionProfileSchema: PROFILE_SCHEMA,
  requiresContentPinnedBundle: true,
  requiresContentPinnedAssets: true
});
