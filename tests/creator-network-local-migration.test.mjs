import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorNetworkLocalMigrationAdapter } from "../src/creator-network-local-migration.js";

test("migration refuses non-loopback source and destination origins", async () => {
  const adapter = createHermitCreatorNetworkLocalMigrationAdapter({
    fetchImpl: async () => { throw new Error("network must not be used"); },
    authorizeMigration: async () => true
  });
  await assert.rejects(adapter.migratePrivateTextPublication({
    sourceBaseUrl: "https://remote.example/",
    destinationBaseUrl: "http://127.0.0.1:5081/",
    publicationId: "publication:one"
  }), /loopback/);
});

test("migration refuses the same origin and denied host authorization before network access", async () => {
  let calls = 0;
  const adapter = createHermitCreatorNetworkLocalMigrationAdapter({
    fetchImpl: async () => { calls += 1; throw new Error("network must not be used"); },
    authorizeMigration: async () => false
  });
  await assert.rejects(adapter.migratePrivateTextPublication({
    sourceBaseUrl: "http://127.0.0.1:5080/",
    destinationBaseUrl: "http://127.0.0.1:5080/",
    publicationId: "publication:one"
  }), /distinct local origins/);
  await assert.rejects(adapter.migratePrivateTextPublication({
    sourceBaseUrl: "http://127.0.0.1:5080/",
    destinationBaseUrl: "http://127.0.0.1:5081/",
    publicationId: "publication:one"
  }), error => error.code === "HOST_AUTHORIZATION_REQUIRED");
  assert.equal(calls, 0);
});
