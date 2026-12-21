import test from "node:test";
import assert from "node:assert/strict";
import {
  createMusicResponsePolicy,
  evaluateMusicObservation,
  validateMusicObservation
} from "../src/hermit-music-response.js";

const observation = overrides => ({
  schema: "hermit.music-observation.v1",
  source: "host",
  revision: 1,
  observedAt: "2026-12-20T12:00:00.000Z",
  energy: 1,
  groove: 1,
  confidence: 1,
  bpm: 120,
  ...overrides
});

test("valid host observations are detached immutable snapshots", () => {
  const input = observation();
  const snapshot = validateMusicObservation(input);
  assert.equal(snapshot.revision, 1);
  assert.equal(Object.isFrozen(snapshot), true);
  input.energy = 0;
  assert.equal(snapshot.energy, 1);
});

test("rejects wrong provenance, malformed values, unknown fields and accessors", () => {
  for (const candidate of [
    observation({ source: "browser" }),
    observation({ schema: "other.v1" }),
    observation({ revision: 0 }),
    observation({ observedAt: "not a date" }),
    observation({ energy: 1.01 }),
    observation({ groove: -0.1 }),
    observation({ confidence: Number.NaN }),
    observation({ bpm: 29 }),
    observation({ extra: true }),
    Object.assign(Object.create({ inherited: true }), observation())
  ]) assert.equal(validateMusicObservation(candidate), null);

  const accessor = observation();
  Object.defineProperty(accessor, "energy", { enumerable: true, get: () => 1 });
  assert.equal(validateMusicObservation(accessor), null);
});

test("music response crosses the dance threshold deterministically", () => {
  const response = evaluateMusicObservation(observation(), { threshold: 1 });
  assert.deepEqual(response, {
    schema: "hermit.music-response.v1",
    sourceRevision: 1,
    score: 1,
    expression: "dance",
    intensity: 1,
    durationMs: 8000,
    utterance: "DANCE PARTY!!!!!!!"
  });
  const quiet = evaluateMusicObservation(observation({ energy: 0.2 }), { threshold: 0.72 });
  assert.equal(quiet.expression, "attend");
  assert.equal(quiet.utterance, null);
  assert.equal(quiet.durationMs, 1800);
});

test("threshold configuration is bounded", () => {
  for (const threshold of [-0.01, 1.01, Number.NaN]) {
    assert.throws(() => evaluateMusicObservation(observation(), { threshold }), RangeError);
  }
});

test("stream policy rejects stale and malformed revisions without consuming them", () => {
  const policy = createMusicResponsePolicy();
  assert.equal(policy.latestRevision, 0);
  assert.equal(policy.evaluate(observation({ energy: 2 })), null);
  assert.equal(policy.latestRevision, 0);
  assert.equal(policy.evaluate(observation({ revision: 1 } )).sourceRevision, 1);
  assert.equal(policy.latestRevision, 1);
  assert.equal(policy.evaluate(observation({ revision: 1 })), null);
  assert.equal(policy.evaluate(observation({ revision: 0 })), null);
  assert.equal(policy.evaluate(observation({ revision: 3 } )).sourceRevision, 3);
  assert.equal(policy.latestRevision, 3);
  assert.equal(policy.evaluate(observation({ revision: 2 })), null);
});
