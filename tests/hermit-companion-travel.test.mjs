import test from "node:test";
import assert from "node:assert/strict";
import {
  HermitTravelError,
  createHermitTravelProfile,
  hermitTravelContract,
  recordHermitMeeting,
  resolveHermitTravelPresence,
  setHermitTravelPreference,
  validateHermitTravelProfile
} from "../src/hermit-companion-travel.js";

function code(expected, action) {
  assert.throws(action, error => error instanceof HermitTravelError && error.code === expected);
}

test("first meeting establishes one stable companion relationship and defaults to travel", () => {
  const initial = createHermitTravelProfile();
  const met = recordHermitMeeting(initial, 0, {
    experienceId: "hermit-introduction",
    encounterId: "first-hello"
  });
  assert.deepEqual(met, {
    schema: "hermit.companion-travel.v1",
    identityId: "hermit",
    revision: 1,
    relationship: "met",
    travelPreference: "follow",
    firstMetAt: { experienceId: "hermit-introduction", encounterId: "first-hello" }
  });
  assert.equal(Object.isFrozen(met), true);
  assert.equal(Object.isFrozen(met.firstMetAt), true);
});

test("a met companion follows into a destination the visitor has never visited", () => {
  const met = recordHermitMeeting(createHermitTravelProfile(), 0, {
    experienceId: "hermit-introduction",
    encounterId: "first-hello"
  });
  const arrival = resolveHermitTravelPresence(met, "singularity-bunnies");
  assert.equal(arrival.identityId, "hermit");
  assert.equal(arrival.destinationExperienceId, "singularity-bunnies");
  assert.equal(arrival.status, "accompanies");
  assert.equal(arrival.accompanies, true);
});

test("visitor can pause and resume travel without losing the relationship", () => {
  const met = recordHermitMeeting(createHermitTravelProfile(), 0, {
    experienceId: "hermit-introduction",
    encounterId: "first-hello"
  });
  const paused = setHermitTravelPreference(met, "paused", 1);
  assert.equal(resolveHermitTravelPresence(paused, "arena").status, "paused");
  const resumed = setHermitTravelPreference(paused, "follow", 2);
  assert.equal(resolveHermitTravelPresence(resumed, "arena").accompanies, true);
  assert.equal(resumed.firstMetAt.experienceId, "hermit-introduction");
  assert.equal(resumed.revision, 3);
});

test("replayed first-meeting delivery preserves the original encounter and revision", () => {
  const initial = createHermitTravelProfile();
  const met = recordHermitMeeting(initial, 0, {
    experienceId: "hermit-introduction",
    encounterId: "first-hello"
  });
  const replay = recordHermitMeeting(met, 0, {
    experienceId: "other-experience",
    encounterId: "duplicate-delivery"
  });
  assert.deepEqual(replay, met);
  assert.equal(replay.firstMetAt.encounterId, "first-hello");
  assert.equal(replay.revision, 1);
});

test("unmet visitors do not receive Hermit and cannot enable travel", () => {
  const initial = createHermitTravelProfile();
  assert.equal(resolveHermitTravelPresence(initial, "arena").status, "not-met");
  code("NOT_MET", () => setHermitTravelPreference(initial, "follow", 0));
});

test("stale revisions and invalid preference changes fail closed", () => {
  const met = recordHermitMeeting(createHermitTravelProfile(), 0, {
    experienceId: "intro",
    encounterId: "hello"
  });
  code("STALE_REVISION", () => setHermitTravelPreference(met, "paused", 0));
  code("INVALID_PREFERENCE", () => setHermitTravelPreference(met, "teleport", 1));
});

test("profile rejects unknown authority fields and accessor-backed values without invoking them", () => {
  const base = {
    schema: "hermit.companion-travel.v1",
    identityId: "hermit",
    revision: 1,
    relationship: "met",
    travelPreference: "follow",
    firstMetAt: { experienceId: "intro", encounterId: "hello" }
  };
  code("INVALID_PROFILE", () => validateHermitTravelProfile({ ...base, capabilityGrants: ["filesystem"] }));
  let invoked = false;
  const unsafe = { ...base };
  Object.defineProperty(unsafe, "travelPreference", {
    enumerable: true,
    get() { invoked = true; return "follow"; }
  });
  code("INVALID_PROFILE", () => validateHermitTravelProfile(unsafe));
  assert.equal(invoked, false);
});

test("profile rejects inconsistent relationship snapshots and invalid identifiers", () => {
  const initial = createHermitTravelProfile();
  code("INVALID_RELATIONSHIP", () => validateHermitTravelProfile({
    ...initial,
    relationship: "met",
    travelPreference: "follow"
  }));
  code("INVALID_IDENTIFIER", () => resolveHermitTravelPresence(initial, "../arena"));
  assert.equal(hermitTravelContract.identityId, "hermit");
});
