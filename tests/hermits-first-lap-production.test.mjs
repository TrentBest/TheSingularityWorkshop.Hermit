import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import {
  createHermitFirstLapCreatorPackage,
  HERMIT_FIRST_LAP_MANIFEST_SHA256,
  HERMIT_FIRST_LAP_SCENE_REVISION,
  HERMIT_FIRST_LAP_SOURCE_COMMIT
} from "../src/hermit-first-lap-production.js";

const manifestJson = await readFile(new URL("./fixtures/hermits-first-lap.v1.json", import.meta.url), "utf8");
const createdAt = "2026-12-27T12:00:00.000Z";

test("builds a private First Lap script and immutable journals from the exact StoryBuilder scene", async () => {
  const result = await createHermitFirstLapCreatorPackage({
    manifestJson,
    sourceCommit: HERMIT_FIRST_LAP_SOURCE_COMMIT,
    createdAt,
    cryptoProvider: webcrypto
  });

  assert.equal(result.sourceProvenance.storyBuilderSourceCommit, HERMIT_FIRST_LAP_SOURCE_COMMIT);
  assert.equal(result.sourceProvenance.manifestDigest, "sha-256:" + HERMIT_FIRST_LAP_MANIFEST_SHA256);
  assert.equal(result.sourceProvenance.sceneRevisionId, HERMIT_FIRST_LAP_SCENE_REVISION);

  const plan = result.productionJournal.plan;
  assert.equal(plan.format, "video");
  assert.equal(plan.narrativeAuthority, "storybuilder");
  assert.equal(plan.storySceneRef.sceneRevisionId, HERMIT_FIRST_LAP_SCENE_REVISION);
  assert.equal(plan.segments.length, 6);
  assert.equal(plan.budgets.maxToolCalls, 0);
  assert.equal(result.productionJournal.events.length, 0);

  const revision = result.creatorJournal.revisions[0];
  const draft = revision.draft;
  assert.equal(result.creatorJournal.currentRevisionId, revision.revisionId);
  assert.equal(draft.format, "video-script");
  assert.equal(draft.audienceIntent, "private");
  assert.equal(draft.creatorReview.status, "pending");
  assert.equal(draft.rightsReview.status, "pending");
  assert.equal(draft.publication.status, "not-published");
  assert.equal(draft.provenance.sourceClaimsVerified, false);
  assert.match(draft.body, /Beat 4 remains conditional/);
  assert.match(draft.body, /not a recording, rendered animatic, encoded video/);
  assert.match(draft.body, /still-frame fallback/);
  assert.equal(draft.provenance.sources[0].url,
    "https://github.com/TrentBest/StoryBuilder/blob/" + HERMIT_FIRST_LAP_SOURCE_COMMIT + "/docs/examples/hermits-first-lap.v1.json");

  assert.deepEqual(result.readiness, {
    scriptDraft: "created-private",
    experienceObservation: "not-supplied",
    visualArtifact: "not-supplied",
    encodedVideo: "not-produced",
    creatorReview: "pending",
    rightsReview: "pending",
    publication: "not-published",
    youtubeDelivery: "not-authorized"
  });
});

test("fails closed on a changed StoryBuilder source pin, altered manifest bytes, or missing timestamp", async () => {
  await assert.rejects(createHermitFirstLapCreatorPackage({
    manifestJson, sourceCommit: "a".repeat(40), createdAt, cryptoProvider: webcrypto
  }), /exact pinned StoryBuilder source commit/);

  await assert.rejects(createHermitFirstLapCreatorPackage({
    manifestJson: manifestJson + "\n",
    sourceCommit: HERMIT_FIRST_LAP_SOURCE_COMMIT,
    createdAt,
    cryptoProvider: webcrypto
  }), /pinned six-beat, 25-second First Lap scene/);

  await assert.rejects(createHermitFirstLapCreatorPackage({
    manifestJson, sourceCommit: HERMIT_FIRST_LAP_SOURCE_COMMIT, cryptoProvider: webcrypto
  }), /creation timestamp/);
});

test("the local example emits a new private package and refuses to overwrite it", async () => {
  const { mkdtemp, readFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const { spawnSync } = await import("node:child_process");
  const directory = await mkdtemp(join(tmpdir(), "hermit-first-lap-"));
  const outputPath = join(directory, "private-draft.json");
  const manifestPath = fileURLToPath(new URL("./fixtures/hermits-first-lap.v1.json", import.meta.url));
  const examplePath = fileURLToPath(new URL("../examples/hermits-first-lap-production.mjs", import.meta.url));
  try {
    const first = spawnSync(process.execPath, [
      examplePath, manifestPath, HERMIT_FIRST_LAP_SOURCE_COMMIT, outputPath, createdAt
    ], { encoding: "utf8" });
    assert.equal(first.status, 0, first.stderr);
    const output = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(output.creatorJournal.revisions[0].draft.format, "video-script");
    assert.equal(output.readiness.encodedVideo, "not-produced");
    assert.equal(output.readiness.publication, "not-published");

    const second = spawnSync(process.execPath, [
      examplePath, manifestPath, HERMIT_FIRST_LAP_SOURCE_COMMIT, outputPath, createdAt
    ], { encoding: "utf8" });
    assert.notEqual(second.status, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
