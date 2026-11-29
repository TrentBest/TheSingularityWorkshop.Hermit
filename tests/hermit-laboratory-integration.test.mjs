import test from "node:test";
import assert from "node:assert/strict";
import {
  createLaboratoryProposal,
  validateLaboratoryDiscovery,
  HERMIT_LABORATORY_DISCOVERY_SCHEMA,
  HERMIT_LABORATORY_PROPOSAL_SCHEMA
} from "../src/hermit-laboratory-integration.js";

const connected = () => ({
  schema: HERMIT_LABORATORY_DISCOVERY_SCHEMA,
  catalogRevision: "lab-catalog:17",
  source: { id: "singularity-laboratories", version: "0.1.0" },
  status: "connected",
  laboratories: [
    { id: "electrical-thermal-lab", version: "1.2.0", name: "Electrical and thermal systems", evidenceStatus: "implemented" }
  ],
  capabilities: [
    { id: "prepare-campaign", name: "Prepare campaign draft", laboratoryId: "electrical-thermal-lab", operation: "proposal", action: "prepare-campaign-draft", status: "available", evidenceStatus: "implemented" },
    { id: "inspect-result", name: "Inspect a result", laboratoryId: "electrical-thermal-lab", operation: "inspect", action: "inspect-result", status: "available", evidenceStatus: "implemented" }
  ]
});

test("accepts a detached, versioned Laboratory discovery projection", () => {
  const snapshot = validateLaboratoryDiscovery(connected());
  assert.equal(snapshot.status, "connected");
  assert.equal(snapshot.laboratories.length, 1);
  assert.equal(Object.isFrozen(snapshot), true);
  assert.equal(Object.isFrozen(snapshot.capabilities[0]), true);
});

test("rejects unknown fields, duplicate identities, and orphan capabilities", () => {
  const unknown = connected();
  unknown.permission = "admin";
  assert.equal(validateLaboratoryDiscovery(unknown), null);

  const duplicate = connected();
  duplicate.laboratories.push({ ...duplicate.laboratories[0] });
  assert.equal(validateLaboratoryDiscovery(duplicate), null);

  const orphan = connected();
  orphan.capabilities[0].laboratoryId = "unknown-lab";
  assert.equal(validateLaboratoryDiscovery(orphan), null);
});

test("does not misrepresent illustrative or unavailable catalog data as live", () => {
  const illustrative = connected();
  illustrative.status = "illustrative";
  assert.equal(validateLaboratoryDiscovery(illustrative), null);

  const unavailable = {
    schema: HERMIT_LABORATORY_DISCOVERY_SCHEMA,
    catalogRevision: "offline:1",
    source: { id: "singularity-laboratories", version: "0.1.0" },
    status: "unavailable",
    laboratories: [],
    capabilities: []
  };
  assert.equal(validateLaboratoryDiscovery(unavailable).status, "unavailable");
});

test("creates only a typed proposal from a real, available proposal capability", () => {
  const proposal = createLaboratoryProposal({
    discovery: connected(),
    sessionId: "lab-session-42",
    sequence: 1,
    capabilityId: "prepare-campaign",
    targetId: "baseline-campaign"
  });
  assert.equal(proposal.schema, HERMIT_LABORATORY_PROPOSAL_SCHEMA);
  assert.equal(proposal.action, "prepare-campaign-draft");
  assert.equal(proposal.disposition, "proposal-only");
  assert.equal(proposal.requiredHostApproval, true);
});

test("rejects illustrative, unavailable, inspect-only, and unknown capabilities for proposals", () => {
  const data = connected();
  data.capabilities[0].evidenceStatus = "illustrative";
  assert.throws(() => createLaboratoryProposal({
    discovery: data, sessionId: "lab-session", sequence: 1,
    capabilityId: "prepare-campaign", targetId: "draft"
  }));

  assert.throws(() => createLaboratoryProposal({
    discovery: connected(), sessionId: "lab-session", sequence: 1,
    capabilityId: "inspect-result", targetId: "result-one"
  }));
  assert.throws(() => createLaboratoryProposal({
    discovery: connected(), sessionId: "lab-session", sequence: 1,
    capabilityId: "missing", targetId: "draft"
  }));
});

test("requires host-issued session correlation and a positive sequence", () => {
  for (const input of [
    { sessionId: "", sequence: 1 },
    { sessionId: "lab-session", sequence: 0 },
    { sessionId: "lab-session", sequence: Number.MAX_SAFE_INTEGER + 1 }
  ]) {
    assert.throws(() => createLaboratoryProposal({
      discovery: connected(), capabilityId: "prepare-campaign",
      targetId: "draft", ...input
    }));
  }
});
