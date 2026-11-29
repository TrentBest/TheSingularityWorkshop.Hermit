const SCHEMA = "hermit.laboratory-discovery.v1";
const PROPOSAL_SCHEMA = "hermit.laboratory-proposal.v1";
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const REVISION = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/;
const EVIDENCE = new Set(["implemented", "illustrative", "unavailable"]);
const STATUSES = new Set(["available", "unavailable"]);
const OPERATIONS = new Set(["inspect", "proposal"]);
const ACTIONS = new Set(["open-experiment", "prepare-campaign-draft", "inspect-result"]);
const ROOT_KEYS = ["schema", "catalogRevision", "source", "status", "laboratories", "capabilities"];
const SOURCE_KEYS = ["id", "version"];
const LAB_KEYS = ["id", "version", "name", "evidenceStatus"];
const CAPABILITY_KEYS = ["id", "name", "laboratoryId", "operation", "action", "status", "evidenceStatus"];

function exactObject(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => Object.hasOwn(value, key)) &&
    own.every(key => keys.includes(key));
}
function boundedText(value, max = 96) {
  return typeof value === "string" && value.length > 0 && value.length <= max &&
    !/[\u0000-\u001f\u007f]/.test(value);
}
function validId(value) { return typeof value === "string" && ID.test(value); }

/**
 * Validates a detached host-supplied Laboratory discovery projection.
 * The projection is descriptive data only: it is not a permission, reservation,
 * scientific result, live telemetry feed, or execution endpoint.
 */
export function validateLaboratoryDiscovery(value) {
  if (!exactObject(value, ROOT_KEYS) || value.schema !== SCHEMA ||
      !boundedText(value.catalogRevision) || !exactObject(value.source, SOURCE_KEYS) ||
      value.source.id !== "singularity-laboratories" || !boundedText(value.source.version, 32) ||
      !["connected", "illustrative", "unavailable"].includes(value.status) ||
      !Array.isArray(value.laboratories) || value.laboratories.length > 32 ||
      !Array.isArray(value.capabilities) || value.capabilities.length > 64) return null;

  const laboratories = new Map();
  for (const lab of value.laboratories) {
    if (!exactObject(lab, LAB_KEYS) || !validId(lab.id) || !boundedText(lab.version, 32) ||
        !boundedText(lab.name, 120) || !EVIDENCE.has(lab.evidenceStatus) ||
        laboratories.has(lab.id)) return null;
    laboratories.set(lab.id, Object.freeze({ ...lab }));
  }

  const capabilities = new Map();
  for (const capability of value.capabilities) {
    if (!exactObject(capability, CAPABILITY_KEYS) || !validId(capability.id) ||
        !boundedText(capability.name, 120) || !laboratories.has(capability.laboratoryId) ||
        !OPERATIONS.has(capability.operation) || !ACTIONS.has(capability.action) ||
        !STATUSES.has(capability.status) || !EVIDENCE.has(capability.evidenceStatus) ||
        capabilities.has(capability.id)) return null;
    if (capability.operation === "inspect" && capability.action !== "inspect-result") return null;
    if (capability.operation === "proposal" && capability.action === "inspect-result") return null;
    capabilities.set(capability.id, Object.freeze({ ...capability }));
  }

  if (value.status === "unavailable" &&
      (laboratories.size !== 0 || capabilities.size !== 0)) return null;
  if (value.status === "illustrative" &&
      [...laboratories.values()].some(lab => lab.evidenceStatus === "implemented")) return null;

  return Object.freeze({
    schema: SCHEMA,
    catalogRevision: value.catalogRevision,
    source: Object.freeze({ ...value.source }),
    status: value.status,
    laboratories: Object.freeze([...laboratories.values()]),
    capabilities: Object.freeze([...capabilities.values()])
  });
}

/**
 * Creates an intent-only request against a validated discovery snapshot.
 * This function never invokes a Laboratory operation or grants authority.
 */
export function createLaboratoryProposal({ discovery, sessionId, sequence, capabilityId, targetId } = {}) {
  const snapshot = validateLaboratoryDiscovery(discovery);
  if (!snapshot || snapshot.status !== "connected") {
    throw new TypeError("A connected, validated Laboratory discovery snapshot is required.");
  }
  if (!boundedText(sessionId, 96) || !REVISION.test(sessionId)) {
    throw new TypeError("A host-issued session identifier is required.");
  }
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("Proposal sequence must be a positive safe integer.");
  }
  if (!validId(capabilityId) || !validId(targetId)) {
    throw new TypeError("A known capability and target identifier are required.");
  }
  const capability = snapshot.capabilities.find(item =>
    item.id === capabilityId && item.status === "available" &&
    item.evidenceStatus === "implemented" && item.operation === "proposal");
  if (!capability) throw new TypeError("The selected capability is not an implemented proposal capability.");
  return Object.freeze({
    schema: PROPOSAL_SCHEMA,
    requestId: "laboratory:" + sessionId + ":" + sequence,
    sessionId,
    sequence,
    catalogRevision: snapshot.catalogRevision,
    laboratoryId: capability.laboratoryId,
    capabilityId: capability.id,
    action: capability.action,
    targetId,
    disposition: "proposal-only",
    requiredHostApproval: true
  });
}

export const HERMIT_LABORATORY_DISCOVERY_SCHEMA = SCHEMA;
export const HERMIT_LABORATORY_PROPOSAL_SCHEMA = PROPOSAL_SCHEMA;
