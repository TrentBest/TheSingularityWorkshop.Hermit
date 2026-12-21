import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { loadHermitStoryBuilderSceneManifest } from "../src/hermit-storybuilder-scene.js";
globalThis.crypto ??= webcrypto;
const sourceCommit = "c402acfba02da15c678d93ed27205250d060ec9e";
const json = await readFile(new URL("./fixtures/singularitysfx-music-shop-hermit.v1.json", import.meta.url), "utf8");

test("loads exact StoryBuilder v1 Music Shop scene and binds its revision to the byte digest", async () => {
  const loaded = await loadHermitStoryBuilderSceneManifest(json, sourceCommit);
  assert.equal(loaded.manifest.title, "SingularitySFX Music Shop — Hermit's Signal Foundry Welcome");
  assert.equal(loaded.manifest.beats.length, 8);
  assert.equal(loaded.manifest.beats[4].sequence, 5);
  assert.equal(loaded.reference.sceneRevisionNumber, 1);
  assert.equal(loaded.reference.sourceCommit, sourceCommit);
  assert.match(loaded.reference.manifestDigest, /^sha-256:[a-f0-9]{64}$/);
  assert.equal(Object.isFrozen(loaded.manifest), true);
  assert.equal(Object.isFrozen(loaded.manifest.beats[0]), true);
});
test("rejects modified, reordered, or unsupported scene data rather than inventing a fallback", async () => {
  const reordered = JSON.parse(json); [reordered.beats[0], reordered.beats[1]] = [reordered.beats[1], reordered.beats[0]];
  await assert.rejects(loadHermitStoryBuilderSceneManifest(JSON.stringify(reordered), sourceCommit), /contiguous authored order/);
  const extra = JSON.parse(json); extra.runtimeState = "played";
  await assert.rejects(loadHermitStoryBuilderSceneManifest(JSON.stringify(extra), sourceCommit), /field set/);
  await assert.rejects(loadHermitStoryBuilderSceneManifest(json, "not-a-full-commit"), /full lowercase Git SHA/);
});
test("does not silently drop media references before a media-aware consumer exists", async () => {
  const withMedia = JSON.parse(json); withMedia.beats[0].mediaReferences.push({ id: "not-supported" });
  await assert.rejects(loadHermitStoryBuilderSceneManifest(JSON.stringify(withMedia), sourceCommit), /field set|does not yet project media references/);
});
