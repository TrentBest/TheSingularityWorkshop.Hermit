import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { loadHermitStoryBuilderSceneManifest } from "../src/hermit-storybuilder-scene.js";
globalThis.crypto ??= webcrypto;
const sourceCommit = "ad2fe58f0c7007273a881456457c581e6fa6c2ae";
const json = await readFile(new URL("./fixtures/surps-shop-to-table-hermit.v1.json", import.meta.url), "utf8");

test("loads the exact ten-beat SURPS shopping-vlog proposal and verifies its bytes", async () => {
  const loaded = await loadHermitStoryBuilderSceneManifest(json, sourceCommit);
  assert.equal(loaded.manifest.title, "SURPS Shop to Table — Hermit's Shopping Vlog");
  assert.equal(loaded.manifest.beats.length, 10);
  assert.equal(loaded.manifest.beats[8].sequence, 9);
  assert.match(loaded.manifest.beats[8].captureNote, /committed simulated receipt identity and exact basket binding/);
  assert.match(loaded.manifest.beats[9].captureNote, /CreatorNetwork receives a private reviewable draft proposal only/);
  assert.equal(loaded.reference.sourceCommit, sourceCommit);
  assert.match(loaded.reference.manifestDigest, /^sha-256:[a-f0-9]{64}$/);
  assert.equal(Object.isFrozen(loaded.manifest), true);
  assert.equal(Object.isFrozen(loaded.manifest.beats[9]), true);
});

test("keeps every beat proposed and media-free until a host-backed consumer exists", async () => {
  const loaded = await loadHermitStoryBuilderSceneManifest(json, sourceCommit);
  assert.ok(loaded.manifest.beats.every(beat => beat.status === "proposed"));
  assert.ok(loaded.manifest.beats.every(beat => beat.mediaReferences.length === 0));
  assert.match(loaded.manifest.beats[6].captureNote, /does not establish an authoritative basket or checkout path/);
  assert.match(loaded.manifest.beats[8].intent, /generic success flag are insufficient/);
});

test("rejects a false checkout state added outside the authored v1 contract", async () => {
  const changed = JSON.parse(json);
  changed.checkoutCompleted = true;
  await assert.rejects(loadHermitStoryBuilderSceneManifest(JSON.stringify(changed), sourceCommit), /field set/);
});
