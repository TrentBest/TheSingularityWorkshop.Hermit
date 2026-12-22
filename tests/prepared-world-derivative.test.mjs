import test from "node:test";
import assert from "node:assert/strict";
import {
  createPreparedWorldDerivative,
  validatePreparedWorldDerivative
} from "../src/prepared-world-derivative.js";

const sample = () => ({
  schemaVersion: 1,
  derivativeId: "hermit-first-quest-region",
  revision: 1,
  source: {
    domainId: "singularity-world",
    artifactId: "woodland-biome-north-region",
    artifactRevision: "v3",
    sha256: "a".repeat(64)
  },
  biomeId: "woodland",
  regionId: "north-clearing",
  title: "The North Clearing",
  description: "A small prepared region for a first quest.",
  allowedQuestArchetypes: ["rescue", "beast", "mystery"],
  locations: [
    { locationId: "quest-hub", sourceLocationId: "clearing", name: "The Clearing", description: "A safe meeting place.", q: 0, r: 0 },
    { locationId: "old-bridge", sourceLocationId: "bridge", name: "Old Bridge", description: "A narrow crossing.", q: 1, r: 0 },
    { locationId: "watch-hill", sourceLocationId: "hill", name: "Watch Hill", description: "A view over the region.", q: 0, r: 1 }
  ],
  slots: [
    { slotId: "hub-objective", locationId: "quest-hub", kind: "objective", capacity: 1 },
    { slotId: "bridge-encounter", locationId: "old-bridge", kind: "encounter", capacity: 2 },
    { slotId: "hill-clue", locationId: "watch-hill", kind: "clue", capacity: 2 }
  ]
});

test("creates an immutable derivative pinned to exact source provenance", () => {
  const input = sample();
  const derivative = createPreparedWorldDerivative(input);
  input.locations[0].name = "changed outside";
  assert.equal(derivative.source.sha256, "a".repeat(64));
  assert.equal(derivative.locations[0].name, "The Clearing");
  assert.equal(derivative.allowedQuestArchetypes.length, 3);
  assert.ok(Object.isFrozen(derivative));
  assert.ok(Object.isFrozen(derivative.locations[0]));
});

test("revalidation returns a detached immutable copy", () => {
  const derivative = createPreparedWorldDerivative(sample());
  const validated = validatePreparedWorldDerivative(derivative);
  assert.notEqual(validated, derivative);
  assert.deepEqual(validated, derivative);
});

test("rejects missing provenance, invalid digests, and unsupported schema versions", () => {
  const missing = sample();
  delete missing.source.sha256;
  assert.throws(() => createPreparedWorldDerivative(missing), /missing sha256/);
  const badDigest = sample();
  badDigest.source.sha256 = "not-a-digest";
  assert.throws(() => createPreparedWorldDerivative(badDigest), /SHA-256/);
  const badVersion = sample();
  badVersion.schemaVersion = 2;
  assert.throws(() => createPreparedWorldDerivative(badVersion), /schema/);
});

test("rejects duplicate identities, source locations, and hex coordinates", () => {
  const duplicateId = sample();
  duplicateId.locations[1].locationId = duplicateId.locations[0].locationId;
  assert.throws(() => createPreparedWorldDerivative(duplicateId), /Duplicate derivative location/);
  const duplicateSource = sample();
  duplicateSource.locations[1].sourceLocationId = duplicateSource.locations[0].sourceLocationId;
  assert.throws(() => createPreparedWorldDerivative(duplicateSource), /Duplicate source location/);
  const duplicateCoordinate = sample();
  duplicateCoordinate.locations[1].q = 0;
  duplicateCoordinate.locations[1].r = 0;
  assert.throws(() => createPreparedWorldDerivative(duplicateCoordinate), /Duplicate derivative axial/);
});

test("slots must reference derivative locations and use bounded declared kinds", () => {
  const unknownLocation = sample();
  unknownLocation.slots[0].locationId = "not-in-this-derivative";
  assert.throws(() => createPreparedWorldDerivative(unknownLocation), /unknown derivative location/);
  const unknownKind = sample();
  unknownKind.slots[0].kind = "run-script";
  assert.throws(() => createPreparedWorldDerivative(unknownKind), /Unsupported prepared-world content slot/);
  const excessiveCapacity = sample();
  excessiveCapacity.slots[0].capacity = 100;
  assert.throws(() => createPreparedWorldDerivative(excessiveCapacity), /capacity/);
});

test("rejects unbounded collections, invalid archetypes, and executable accessors", () => {
  const tooMany = sample();
  tooMany.locations = Array(38).fill(tooMany.locations[0]).map((x, i) => ({ ...x, locationId: "loc-" + i, sourceLocationId: "source-" + i, q: i, r: 0 }));
  assert.throws(() => createPreparedWorldDerivative(tooMany), /locations/);
  const invalidArchetype = sample();
  invalidArchetype.allowedQuestArchetypes.push("unrestricted");
  assert.throws(() => createPreparedWorldDerivative(invalidArchetype), /archetypes/);
  let invoked = false;
  const hostile = sample();
  Object.defineProperty(hostile, "title", { enumerable: true, get() { invoked = true; return "bad"; } });
  assert.throws(() => createPreparedWorldDerivative(hostile), /executable properties/);
  assert.equal(invoked, false);
});

test("rejects sparse and decorated arrays", () => {
  const sparseLocations = sample();
  sparseLocations.locations = new Array(1);
  assert.throws(() => createPreparedWorldDerivative(sparseLocations), /dense data array/);
  const decoratedSlots = sample();
  decoratedSlots.slots.extra = "not allowed";
  assert.throws(() => createPreparedWorldDerivative(decoratedSlots), /dense data array/);
  const sparseArchetypes = sample();
  sparseArchetypes.allowedQuestArchetypes = new Array(1);
  assert.throws(() => createPreparedWorldDerivative(sparseArchetypes), /dense data array/);
});
