import test from "node:test";
import assert from "node:assert/strict";
import {
  HermitAvatarOfferingError,
  hermitAvatarOfferingContract,
  validateHermitAvatarOffering
} from "../src/hermit-avatar-offering.js";

function offering(overrides = {}) {
  return {
    schema: "hermit.avatar-offering.v1",
    offeringId: "hermit.rabbit.standard",
    experienceId: "workshop.first-contact",
    bundle: {
      ontology: "TheSingularityWorkshop/Avatar/Rabbit",
      version: "1.0.0",
      sha256: "a".repeat(64)
    },
    formId: "rabbit",
    compatibility: { profileSchemas: ["hermit.companion-profile.v1"] },
    assets: [{
      assetId: "rabbit.mesh",
      role: "mesh",
      mediaType: "model/gltf-binary",
      sha256: "b".repeat(64)
    }],
    provenance: {
      publisher: "Workshop",
      license: "CC-BY-4.0",
      source: "https://example.invalid/avatar/rabbit"
    },
    capabilities: { expressions: ["attentive"], motions: ["idle"] },
    motionMapping: { contractId: "gestures.rig-map", contractVersion: "1.0" },
    renderer: {
      contractId: "workshop.renderer.scene",
      contractVersion: "1.0",
      requiredFeatures: ["perspective-depth"]
    },
    resourceBudget: { maxVertices: 100000, maxJoints: 128, maxTextureBytes: 67108864 },
    accessibility: { fallbackFormId: "humanoid", description: "Accessible simplified embodiment." },
    ...overrides
  };
}

test("validates and freezes a content-pinned Experience avatar offering", () => {
  const result = validateHermitAvatarOffering(offering());
  assert.equal(result.formId, "rabbit");
  assert.equal(result.bundle.sha256, "a".repeat(64));
  assert.equal(result.assets[0].sha256, "b".repeat(64));
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.assets[0]), true);
  assert.equal(hermitAvatarOfferingContract.requiresContentPinnedBundle, true);
});

test("rejects an unpinned bundle or asset", () => {
  const missingBundleDigest = offering({ bundle: { ontology: "A/B", version: "1.0.0" } });
  assert.throws(() => validateHermitAvatarOffering(missingBundleDigest),
    error => error instanceof HermitAvatarOfferingError && error.code === "INVALID_DIGEST");
  const missingAssetDigest = offering({
    assets: [{ assetId: "mesh", role: "mesh", mediaType: "model/gltf-binary" }]
  });
  assert.throws(() => validateHermitAvatarOffering(missingAssetDigest),
    error => error instanceof HermitAvatarOfferingError && error.code === "INVALID_DIGEST");
});

test("rejects unknown forms and incompatible profile schemas", () => {
  assert.throws(() => validateHermitAvatarOffering(offering({ formId: "unlisted" })),
    error => error.code === "UNKNOWN_FORM");
  assert.throws(() => validateHermitAvatarOffering(offering({
    compatibility: { profileSchemas: ["other.profile.v1"] }
  })), error => error.code === "INCOMPATIBLE_PROFILE");
});

test("rejects duplicate assets, duplicate capability declarations and unsafe bundle paths", () => {
  assert.throws(() => validateHermitAvatarOffering(offering({
    assets: [offering().assets[0], offering().assets[0]]
  })), error => error.code === "DUPLICATE_ASSET");
  assert.throws(() => validateHermitAvatarOffering(offering({
    capabilities: { expressions: ["idle", "idle"], motions: [] }
  })), error => error.code === "DUPLICATE_VALUE");
  assert.throws(() => validateHermitAvatarOffering(offering({
    bundle: { ontology: "A/../B", version: "1.0.0", sha256: "a".repeat(64) }
  })), error => error.code === "INVALID_BUNDLE_REFERENCE");
});

test("rejects accessors and unknown properties without evaluating getters", () => {
  const input = offering();
  let invoked = false;
  Object.defineProperty(input, "unexpected", {
    enumerable: true,
    get() { invoked = true; return "bad"; }
  });
  assert.throws(() => validateHermitAvatarOffering(input), error => error.code === "INVALID_OFFERING");
  assert.equal(invoked, false);
});

test("rejects out-of-budget and invalid accessibility fallback declarations", () => {
  assert.throws(() => validateHermitAvatarOffering(offering({
    resourceBudget: { maxVertices: 0, maxJoints: 10, maxTextureBytes: 1000 }
  })), error => error.code === "INVALID_RESOURCE_BUDGET");
  assert.throws(() => validateHermitAvatarOffering(offering({
    accessibility: { fallbackFormId: "missing", description: "fallback" }
  })), error => error.code === "UNKNOWN_FORM");
});


test("rejects accessor-backed asset array entries without evaluating getters", () => {
  const input = offering();
  let invoked = false;
  Object.defineProperty(input.assets, "0", {
    enumerable: true,
    configurable: true,
    get() { invoked = true; return offering().assets[0]; }
  });
  assert.throws(() => validateHermitAvatarOffering(input), error => error.code === "INVALID_ASSETS");
  assert.equal(invoked, false);
});
