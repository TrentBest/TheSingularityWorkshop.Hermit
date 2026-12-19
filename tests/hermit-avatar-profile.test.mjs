import test from "node:test";
import assert from "node:assert/strict";
import {
  HermitAvatarProfileError,
  createHermitAvatarProfile,
  hermitAvatarProfileContract,
  selectHermitAvatarForm,
  validateHermitAvatarProfile
} from "../src/hermit-avatar-profile.js";

function code(expected, action) {
  assert.throws(action, error =>
    error instanceof HermitAvatarProfileError && error.code === expected);
}

test("profile preserves stable Hermit identity while selecting a semantic form", () => {
  const initial = createHermitAvatarProfile();
  assert.deepEqual(initial, {
    schema: "hermit.companion-profile.v1",
    identityId: "hermit",
    preferredFormId: null,
    revision: 0
  });
  const selected = selectHermitAvatarForm(initial, "rabbit", 0);
  assert.equal(selected.identityId, "hermit");
  assert.equal(selected.preferredFormId, "rabbit");
  assert.equal(selected.revision, 1);
  assert.equal(Object.isFrozen(selected), true);
});

test("selection requires explicit revision agreement and a known form", () => {
  const profile = createHermitAvatarProfile({ preferredFormId: "fox" });
  code("STALE_REVISION", () => selectHermitAvatarForm(profile, "rabbit", 1));
  code("UNKNOWN_FORM", () => selectHermitAvatarForm(profile, "spaceship", 0));
  code("INVALID_REVISION", () => selectHermitAvatarForm(profile, "rabbit", -1));
});

test("profile validation rejects owner claims, rig handles, and unknown fields", () => {
  const base = {
    schema: "hermit.companion-profile.v1",
    identityId: "hermit",
    preferredFormId: "dog",
    revision: 2
  };
  code("INVALID_PROFILE", () => validateHermitAvatarProfile({ ...base, ownerId: "owner" }));
  code("INVALID_PROFILE", () => validateHermitAvatarProfile({ ...base, rigHandle: "runtime-1" }));
  code("IDENTITY_MISMATCH", () => validateHermitAvatarProfile({ ...base, identityId: "other" }));
  code("UNSUPPORTED_SCHEMA", () => validateHermitAvatarProfile({ ...base, schema: "hermit.companion-profile.v2" }));
});

test("profile validation rejects accessors without invoking them", () => {
  let invoked = false;
  const value = {
    schema: "hermit.companion-profile.v1",
    identityId: "hermit",
    revision: 0
  };
  Object.defineProperty(value, "preferredFormId", {
    enumerable: true,
    get() { invoked = true; return "rabbit"; }
  });
  code("INVALID_PROFILE", () => validateHermitAvatarProfile(value));
  assert.equal(invoked, false);
});

test("profile contract exposes the semantic catalog without exposing assets", () => {
  assert.equal(hermitAvatarProfileContract.identityId, "hermit");
  assert.deepEqual(hermitAvatarProfileContract.supportedFormIds,
    ["snake", "dog", "bird", "humanoid", "horse", "cat", "fox", "wolf", "rabbit", "deer", "dragon"]);
  assert.equal(Object.isFrozen(hermitAvatarProfileContract.supportedFormIds), true);
});
