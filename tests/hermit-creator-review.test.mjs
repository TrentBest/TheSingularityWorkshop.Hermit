import test from "node:test";
import assert from "node:assert/strict";
import { validateLessonEvidence } from "../assets/hermit-creator-review.js";

const valid = {
  schema: "singularitysfx.creator-project-proof/1",
  occurredAt: "2026-12-21T03:30:38.0211253+00:00",
  sourceRevision: "60ee8490294638ee2ebbdf1e2bc25bb1442ea85217800234c9f691a08465a75a",
  creatorNetworkSourceRevision: "934e69f364e454faf0bfba188915adca2e65db62",
  sampleRateHz: 48000, frequencyHz: 440, durationSeconds: 0.125, amplitude: 0.35, phaseRadians: 0,
  stageIds: ["adsr-envelope","linear-gain","tremolo","low-pass","high-pass","band-pass","notch"],
  frameCount: 6000, contentType: "audio/wav", byteLength: 12044,
  artifactId: "hermit-tone-440hz-pcm16",
  inputDigest: "sha-256:cb320db28b3fa149cf419e47e753278500120a4b5e6c292cd19bc754a12fd9cd",
  artifactDigest: "sha-256:5bc94eff77aff970a9d7eb12e10462c1da8a0287f5e98d04e3e4b4334d06ce5e",
  readBackDigest: "sha-256:5bc94eff77aff970a9d7eb12e10462c1da8a0287f5e98d04e3e4b4334d06ce5e",
  projectId: "hermit-audio-proof", projectRevision: 1, operationId: "sfx-render-and-encode-001", replayStatus: "Replayed"
};

test("accepts the exact source-pinned SFX creator proof", () => {
  assert.deepEqual(validateLessonEvidence(valid), []);
});
test("rejects a mismatched independent read-back digest", () => {
  assert.ok(validateLessonEvidence({ ...valid, readBackDigest: "sha-256:" + "0".repeat(64) }).some(error => error.includes("digest")));
});
test("rejects an altered DSP stage sequence", () => {
  assert.ok(validateLessonEvidence({ ...valid, stageIds: [...valid.stageIds].reverse() }).some(error => error.includes("DSP")));
});
test("rejects a malformed source revision", () => {
  assert.ok(validateLessonEvidence({ ...valid, sourceRevision: "not-a-sha" }).some(error => error.includes("source revision")));
});
test("rejects an incorrect WAV length", () => {
  assert.ok(validateLessonEvidence({ ...valid, byteLength: 12043 }).some(error => error.includes("WAV metadata")));
});
