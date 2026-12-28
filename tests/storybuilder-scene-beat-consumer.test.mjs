import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createStoryBuilderSceneProductionPlan } from "../src/storybuilder-scene-beat-consumer.js";
import { createHermitContentProductionJournal } from "../src/hermit-content-production.js";

const uuid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const manifest = () => ({
  schema: "storybuilder.authored-scene-beat.v1",
  workspaceId: uuid(1), sceneId: uuid(2), sceneRevisionId: uuid(3),
  sceneRevisionNumber: 2, supersedesRevisionId: uuid(4),
  title: "The Workshop's Curious Bench", location: "Workshop", placeId: null,
  purpose: "Show one surprising subsystem behavior.", captureMode: "beatByBeat",
  status: "readyForReview",
  beats: [{
    id: uuid(5), sequence: 1, kind: "action", actorId: null, actorLabel: "Hermit",
    action: "Inspect the demonstration bench.", reaction: null, dialogue: "Look what I found.",
    poseOrPosition: "Beside the bench", emotionalTone: "Curiosity", captureNote: null,
    intent: "Reveal a real Workshop capability.", intendedDurationMilliseconds: 2400,
    attribution: "Hermit episode authoring", status: "draft", eventIds: [],
    textAlternatives: [{
      id: uuid(6), kind: "caption", languageTag: "en-US",
      text: "A closer look at the bench.", attribution: "Hermit", sourceIds: []
    }],
    mediaReferences: [{
      id: uuid(7), visualAssetId: uuid(8), visualAssetRevisionId: uuid(9),
      role: "reference", usageNote: "Review before reuse.", assetLocation: "assets/bench.webp",
      mediaType: "image/webp", contentSha256: null, assetSourceIds: [],
      rightsStatus: "requiresReview", rightsHolder: null, attributionText: null,
      rightsStatement: null, licenseIdentifier: null, licenseUri: null, rightsEvidenceSourceId: null
    }]
  }]
});
const commit = "a".repeat(40);

test("consumes exact StoryBuilder v1 bytes into a revision-pinned Hermit production plan", async () => {
  const manifestJson = JSON.stringify(manifest());
  const result = await createStoryBuilderSceneProductionPlan({
    manifestJson, sourceCommit: commit, productionId: "hermit-storybuilder-001",
    cryptoProvider: webcrypto
  });
  assert.equal(result.plan.narrativeAuthority, "storybuilder");
  assert.equal(result.plan.storySceneRef.sceneId, uuid(2));
  assert.equal(result.plan.storySceneRef.sceneRevisionId, uuid(3));
  assert.equal(result.plan.storySceneRef.sceneRevisionNumber, 2);
  assert.equal(result.plan.storySceneRef.sourceCommit, commit);
  assert.match(result.plan.storySceneRef.manifestDigest, /^sha-256:[a-f0-9]{64}$/);
  assert.equal(result.plan.segments[0].segmentId, "beat-" + uuid(5));
  assert.equal(result.plan.segments[0].narrationIntent, "A closer look at the bench.");
  assert.equal(result.plan.segments[0].audioIntent, "Look what I found.");
  assert.equal(result.manifest.beats[0].mediaReferences[0].rightsStatus, "requiresReview");
  assert.ok(Object.isFrozen(result.manifest.beats[0]));
  assert.ok(Object.isFrozen(result.plan.storySceneRef));
  const journal = createHermitContentProductionJournal({ plan: result.plan, events: [] });
  assert.equal(journal.plan.storySceneRef.manifestDigest, result.provenance.manifestDigest);
  assert.equal(journal.plan.storySceneRef.sceneRevisionId, uuid(3));
});

test("preserves authored order and rejects duplicate or reordered beat identities", async () => {
  const source = manifest();
  source.beats.push({ ...source.beats[0], id: uuid(10), sequence: 2 });
  const result = await createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(source), sourceCommit: commit, productionId: "two-beats",
    cryptoProvider: webcrypto
  });
  assert.deepEqual(result.plan.segments.map(item => item.segmentId), ["beat-" + uuid(5), "beat-" + uuid(10)]);
  source.beats[1].sequence = 3;
  await assert.rejects(createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(source), sourceCommit: commit, productionId: "bad-order",
    cryptoProvider: webcrypto
  }), /contiguous authored sequence/);
});

test("rejects unsupported schema, unknown fields, invalid IDs, and oversized beat selections", async () => {
  const cases = [
    { ...manifest(), schema: "storybuilder.authored-scene-beat.v2" },
    { ...manifest(), untrustedExtra: true },
    { ...manifest(), sceneRevisionId: "not-a-guid" }
  ];
  for (const value of cases) {
    await assert.rejects(createStoryBuilderSceneProductionPlan({
      manifestJson: JSON.stringify(value), sourceCommit: commit, productionId: "invalid",
      cryptoProvider: webcrypto
    }));
  }
});

test("supports an explicit bounded beat selection from a longer canonical scene", async () => {
  const source = manifest();
  source.beats = Array.from({ length: 33 }, (_, i) => ({
    ...source.beats[0], id: uuid(i + 100), sequence: i + 1
  }));
  const all = JSON.stringify(source);
  await assert.rejects(createStoryBuilderSceneProductionPlan({
    manifestJson: all, sourceCommit: commit, productionId: "too-many",
    cryptoProvider: webcrypto
  }), /select the exact beats/);
  const selected = await createStoryBuilderSceneProductionPlan({
    manifestJson: all, sourceCommit: commit, productionId: "selected",
    selectedBeatIds: [uuid(132), uuid(100)], cryptoProvider: webcrypto
  });
  assert.deepEqual(selected.plan.segments.map(item => item.segmentId), ["beat-" + uuid(100), "beat-" + uuid(132)]);
});

test("does not treat media possession or StoryBuilder authored status as rights or runtime verification", async () => {
  const result = await createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(manifest()), sourceCommit: commit,
    productionId: "rights-boundary", cryptoProvider: webcrypto
  });
  assert.equal(result.manifest.beats[0].mediaReferences[0].rightsStatus, "requiresReview");
  assert.equal(result.plan.narrativeAuthority, "storybuilder");
  assert.equal(Object.hasOwn(result.plan, "runtimeVerified"), false);
});

test("requires exact manifest bytes, trusted source SHA, and Web Crypto", async () => {
  await assert.rejects(createStoryBuilderSceneProductionPlan({
    manifestJson: "{}", sourceCommit: commit, productionId: "bad", cryptoProvider: webcrypto
  }), /exactly/);
  await assert.rejects(createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(manifest()), sourceCommit: "main", productionId: "bad",
    cryptoProvider: webcrypto
  }), /full lowercase Git SHA/);
  await assert.rejects(createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(manifest()), sourceCommit: commit, productionId: "bad",
    cryptoProvider: {}
  }), /Web Crypto/);
});

test("bounds long canonical beat titles without losing the full authored purpose", async () => {
  const source = manifest();
  source.beats[0].action = "A deliberately long authored action that exceeds the concise production segment title limit while retaining its complete original meaning in the purpose field. ".repeat(2);
  source.beats[0].intent = "The complete authored purpose remains available to the production segment even when its display title is shortened.";
  const result = await createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(source), sourceCommit: commit, productionId: "long-title",
    cryptoProvider: webcrypto
  });
  assert.ok(result.plan.segments[0].title.length <= 180);
  assert.ok(result.plan.segments[0].title.endsWith("…") || result.plan.segments[0].title.endsWith("."));
  assert.equal(result.plan.segments[0].purpose, source.beats[0].intent);
});

test("normalizes whitespace-only optional authored fields and supplies a stable beat label", async () => {
  const source = manifest();
  Object.assign(source.beats[0], {
    action: "   ", dialogue: "  ", reaction: " ",
    intent: " ", captureNote: " ", poseOrPosition: " ", emotionalTone: " "
  });
  const result = await createStoryBuilderSceneProductionPlan({
    manifestJson: JSON.stringify(source), sourceCommit: commit, productionId: "blank-fields",
    cryptoProvider: webcrypto
  });
  assert.equal(result.plan.segments[0].title, "Beat 1");
  assert.equal(result.plan.segments[0].purpose, "Authored beat 1");
  assert.equal(result.plan.segments[0].visualIntent, "");
  assert.equal(result.plan.segments[0].audioIntent, "");
});
