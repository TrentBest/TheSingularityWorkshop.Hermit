import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHermitSfxFirstPrinciplesLesson } from "../src/hermit-sfx-first-principles-lesson.js";

const descriptor =
  "sampleRateHz=48000;frequencyHz=440;durationSeconds=0.125;amplitude=0.35;phaseRadians=0;" +
  "stages=adsr-envelope,linear-gain,tremolo,low-pass,high-pass,band-pass,notch";
const digest = value => "sha-256:" + createHash("sha256").update(value, "utf8").digest("hex");
const proof = () => ({
  schema: "singularitysfx.creator-project-proof/1",
  occurredAt: "2026-12-20T12:00:00.000Z",
  sourceRevision: "1".repeat(64),
  creatorNetworkSourceRevision: "2".repeat(40),
  inputDescriptor: descriptor,
  inputDigest: digest(descriptor),
  sampleRateHz: 48_000,
  frequencyHz: 440,
  durationSeconds: 0.125,
  amplitude: 0.35,
  phaseRadians: 0,
  stageIds: ["adsr-envelope", "linear-gain", "tremolo", "low-pass", "high-pass", "band-pass", "notch"],
  frameCount: 6_000,
  contentType: "audio/wav",
  byteLength: 12_044,
  artifactId: "hermit-tone-440hz-pcm16",
  artifactDigest: digest("wav-bytes"),
  readBackDigest: digest("wav-bytes"),
  projectId: "hermit-audio-proof",
  projectRevision: 1,
  operationId: "sfx-render-and-encode-001",
  replayStatus: "Replayed"
});

test("verified SFX and CreatorNetwork evidence becomes an unpublished evidence-linked tutorial draft", () => {
  const result = createHermitSfxFirstPrinciplesLesson({
    evidence: proof(),
    draftId: "draft:sfx-first-principles-440hz"
  });
  assert.equal(result.plan.format, "tutorial");
  assert.equal(result.journal.events.length, 4);
  assert.equal(result.journal.events[2].outcome, "verified");
  assert.equal(result.draft.format, "tutorial");
  assert.equal(result.draft.publication.status, "not-published");
  assert.match(result.draft.body, /440 Hz/);
  assert.match(result.draft.body, /6000 mono frames/);
  assert.match(result.draft.body, /does not prove live recording/);
  assert.match(result.draft.body, /creatornetwork\.singularitysfx\.project-revision-proof/);
});

test("rejects altered DSP order, incorrect metadata, and non-matching independent read-back", () => {
  const wrongStages = proof();
  wrongStages.stageIds.reverse();
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: wrongStages, draftId: "draft:bad-stages"
  }), /ordered pipeline/);

  const wrongFrames = proof();
  wrongFrames.frameCount += 1;
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: wrongFrames, draftId: "draft:bad-frames"
  }), /frame and byte-length expectations/);

  const wrongReadBack = proof();
  wrongReadBack.readBackDigest = digest("different-bytes");
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: wrongReadBack, draftId: "draft:bad-readback"
  }), /read-back digest/);
});

test("rejects an input descriptor whose digest or source revision is not pinned", () => {
  const wrongInput = proof();
  wrongInput.inputDescriptor += ";unreviewed=true";
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: wrongInput, draftId: "draft:bad-input"
  }), /descriptor digest/);

  const wrongSource = proof();
  wrongSource.sourceRevision = "not-a-commit";
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: wrongSource, draftId: "draft:bad-source"
  }), /full SHA-256 Git object ID/);
});

test("rejects a lesson report without an exact CreatorNetwork source commit", () => {
  const unpinned = proof();
  unpinned.creatorNetworkSourceRevision = "development";
  assert.throws(() => createHermitSfxFirstPrinciplesLesson({
    evidence: unpinned, draftId: "draft:unpinned-creatornetwork"
  }), /CreatorNetwork source revision/);
});
