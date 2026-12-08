import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  createHermitPortableBotPackage,
  verifyHermitPortableBotPackage,
  PortableBotPackageError
} from "../src/portable-bot-package.js";

const intent = {
  schema: "hermit.portable-bot-intent",
  version: "0.1.0",
  intentId: "urn:example:opening:measured",
  goals: [{
    id: "economy",
    capability: "bot.strategy.economy-posture",
    capabilityVersion: "1.0",
    parameters: { posture: "measured" },
    priority: 100
  }]
};

function input() {
  return {
    packageId: "urn:hermit:build:measured-opening",
    revision: 1,
    intent,
    target: {
      botId: "singularitybot",
      botBuild: "fixture-2026.12",
      adapterId: "singularitybot.hermit-adapter",
      adapterVersion: "1.0.0",
      manifestDigest: "sha-256:" + "a".repeat(64)
    },
    requirements: {
      capabilities: [{ id: "bot.strategy.economy-posture", version: "1.0" }],
      dependencies: [],
      assumptions: []
    },
    provenance: {
      authorRef: "host-user:fixture",
      sourceRevision: "creator-revision:1",
      parentRevision: null,
      createdAt: "2026-12-07T20:00:00.000Z",
      toolVersion: "hermit-studio:0.1.0"
    }
  };
}

test("portable package creation binds immutable intent, target, requirements, provenance and digest", async () => {
  const original = input();
  const pkg = await createHermitPortableBotPackage(original, { cryptoProvider: webcrypto });
  assert.equal(pkg.schema, "hermit.portable-bot-package");
  assert.equal(pkg.version, "0.1.0");
  assert.match(pkg.integrity.digest, /^sha-256:[a-f0-9]{64}$/);
  assert.ok(Object.isFrozen(pkg));
  assert.ok(Object.isFrozen(pkg.payload));
  assert.ok(Object.isFrozen(pkg.payload.intent.goals[0].parameters));
  assert.deepEqual(await verifyHermitPortableBotPackage(pkg, { cryptoProvider: webcrypto }), {
    valid: true,
    packageId: original.packageId,
    revision: 1,
    digest: pkg.integrity.digest
  });
  assert.equal(original.intent.goals[0].parameters.posture, "measured");
});

test("canonical digest is independent of object insertion order", async () => {
  const first = input();
  const second = input();
  second.target = Object.fromEntries(Object.entries(second.target).reverse());
  second.provenance = Object.fromEntries(Object.entries(second.provenance).reverse());
  const a = await createHermitPortableBotPackage(first, { cryptoProvider: webcrypto });
  const b = await createHermitPortableBotPackage(second, { cryptoProvider: webcrypto });
  assert.equal(a.integrity.digest, b.integrity.digest);
});

test("tampered payload fails integrity verification", async () => {
  const pkg = await createHermitPortableBotPackage(input(), { cryptoProvider: webcrypto });
  const tampered = structuredClone(pkg);
  tampered.payload.target.botBuild = "different-build";
  await assert.rejects(
    verifyHermitPortableBotPackage(tampered, { cryptoProvider: webcrypto }),
    error => error instanceof PortableBotPackageError && error.code === "INTEGRITY_MISMATCH"
  );
});

test("capability requirements cannot omit or invent intent capabilities", async () => {
  const candidate = input();
  candidate.requirements.capabilities = [];
  await assert.rejects(
    createHermitPortableBotPackage(candidate, { cryptoProvider: webcrypto }),
    error => error.code === "CAPABILITY_REQUIREMENTS_MISMATCH"
  );
});

test("unsafe object structures and unsupported values fail closed", async () => {
  const candidate = input();
  Object.defineProperty(candidate.provenance, "authorRef", { get() { throw new Error("must not execute"); } });
  await assert.rejects(
    createHermitPortableBotPackage(candidate, { cryptoProvider: webcrypto }),
    error => error.code === "INVALID_DATA"
  );
});

test("missing Web Crypto is reported rather than silently weakening integrity", async () => {
  await assert.rejects(
    createHermitPortableBotPackage(input(), { cryptoProvider: null }),
    error => error.code === "CRYPTO_UNAVAILABLE"
  );
});

test("package revision lineage rejects a parent at or beyond the current revision", async () => {
  const candidate = input();
  candidate.provenance.parentRevision = 1;
  await assert.rejects(
    createHermitPortableBotPackage(candidate, { cryptoProvider: webcrypto }),
    error => error.code === "INVALID_REVISION_LINEAGE"
  );
});
