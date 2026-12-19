import test from "node:test";
import assert from "node:assert/strict";
import { createContinuityService } from "../src/continuity-service.js";
import {
  createHermitAvatarPreferenceService
} from "../src/hermit-avatar-preference-service.js";

function fixture() {
  let state = { ownerId: "owner-1", revision: 0, values: { theme: "dark" } };
  let forceConflict = false;
  const store = {
    async readState(ownerId) {
      assert.equal(ownerId, "owner-1");
      return structuredClone(state);
    },
    async readChanges(ownerId) {
      return { schemaVersion: 1, ownerId, changes: [], nextCursor: "cursor-1" };
    },
    async compareAndSwapState(ownerId, baseRevision, values) {
      assert.equal(ownerId, "owner-1");
      if (forceConflict || baseRevision !== state.revision) return false;
      state = { ownerId, revision: state.revision + 1, values: structuredClone(values) };
      return structuredClone(state);
    },
    async appendEvent(ownerId) {
      return { ownerId, appended: true };
    }
  };
  const continuityService = createContinuityService({
    authenticate: async context => context?.principal ?? null,
    authorizeDevice: async ({ deviceId, hostType }) =>
      deviceId === "desktop-1" && hostType === "anyapp",
    store
  });
  const service = createHermitAvatarPreferenceService({
    continuityService,
    deviceId: "desktop-1",
    hostType: "anyapp"
  });
  return {
    service,
    getState: () => structuredClone(state),
    setConflict: value => { forceConflict = value; }
  };
}

const context = { principal: { ownerId: "owner-1" } };

test("avatar preference reads a semantic default without claiming it is persisted", async () => {
  const { service, getState } = fixture();
  const result = await service.read({ context });
  assert.deepEqual(result.profile, {
    schema: "hermit.companion-profile.v1",
    identityId: "hermit",
    preferredFormId: null,
    revision: 0
  });
  assert.equal(result.continuityRevision, 0);
  assert.deepEqual(getState().values, { theme: "dark" });
});

test("explicit form selection persists through authenticated continuity CAS and preserves other state", async () => {
  const { service, getState } = fixture();
  const selected = await service.select({
    context,
    preferredFormId: "rabbit",
    expectedProfileRevision: 0
  });
  assert.equal(selected.profile.identityId, "hermit");
  assert.equal(selected.profile.preferredFormId, "rabbit");
  assert.equal(selected.profile.revision, 1);
  assert.equal(selected.continuityRevision, 1);
  assert.deepEqual(getState().values, {
    theme: "dark",
    hermitAvatarProfile: selected.profile
  });
});

test("stale profile revisions are rejected before a shared-state write", async () => {
  const { service, getState } = fixture();
  await service.select({ context, preferredFormId: "rabbit", expectedProfileRevision: 0 });
  await assert.rejects(
    service.select({ context, preferredFormId: "bird", expectedProfileRevision: 0 }),
    error => error.code === "STALE_REVISION"
  );
  assert.equal(getState().values.hermitAvatarProfile.preferredFormId, "rabbit");
  assert.equal(getState().revision, 1);
});

test("continuity CAS conflicts fail closed without overwriting the current state", async () => {
  const { service, getState, setConflict } = fixture();
  setConflict(true);
  await assert.rejects(
    service.select({ context, preferredFormId: "rabbit", expectedProfileRevision: 0 }),
    error => error.code === "STALE_REVISION"
  );
  assert.deepEqual(getState().values, { theme: "dark" });
});

test("authentication and device authorization remain enforced by continuity", async () => {
  const { service } = fixture();
  await assert.rejects(
    service.read({ context: {} }),
    error => error.code === "UNAUTHENTICATED"
  );
});
