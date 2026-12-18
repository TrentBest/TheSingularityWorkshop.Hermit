import test from "node:test";
import assert from "node:assert/strict";
import {
  createSingularityBunniesObservation,
  createSingularityBunniesObservationAdapter,
  SINGULARITY_BUNNIES_OBSERVATION_SCHEMA
} from "../src/singularity-bunnies-observation.js";

const stats = {
  tick: 12, count: 2, capacity: 100, totalBirths: 0, ageDeaths: 0, energyDeaths: 0,
  meanAgeTicks: 12, meanEnergy: 0.9, minimumEnergy: 0.8, maximumEnergy: 1,
  restingCount: 0, totalWanderingRabbitTicks: 24, totalRestingRabbitTicks: 0
};
const rabbits = [
  { id: 41, ageTicks: 12, x: 1.25, y: -2.5, energy: 1, behavior: "Wandering" },
  { id: 42, ageTicks: 12, x: 0.5, y: 0.75, energy: 0.8, behavior: "Wandering" }
];
function observation(overrides = {}) {
  return {
    schema: SINGULARITY_BUNNIES_OBSERVATION_SCHEMA,
    sourceCommit: "a".repeat(40),
    hostId: "field-station",
    sessionId: "visitor-1",
    scenarioId: "meadow-demo",
    worldFrame: "bunnies-world-xy",
    revision: 1,
    capturedAt: "2026-12-18T12:00:00.000Z",
    population: { ...stats },
    rabbitSample: { mode: "complete", rabbits: rabbits.map(r => ({ ...r })) },
    ...overrides
  };
}

test("accepts and deeply freezes a complete native observation projection", () => {
  const result = createSingularityBunniesObservation(observation());
  assert.equal(result.population.tick, 12);
  assert.equal(result.population.count, 2);
  assert.equal(result.rabbitSample.rabbits[0].id, 41);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.population));
  assert.ok(Object.isFrozen(result.rabbitSample.rabbits[0]));
});

test("accepts a selected subset without implying it is the whole population", () => {
  const result = createSingularityBunniesObservation(observation({
    rabbitSample: { mode: "selected", rabbits: [{ ...rabbits[0] }] }
  }));
  assert.equal(result.rabbitSample.mode, "selected");
  assert.equal(result.rabbitSample.rabbits.length, 1);
  assert.equal(result.population.count, 2);
});

test("rejects unknown fields, accessors, unsupported schema, and malformed source commits", () => {
  assert.throws(() => createSingularityBunniesObservation(observation({ surprise: true })), /unsupported properties/);
  const accessor = observation();
  Object.defineProperty(accessor, "hostId", { enumerable: true, get() { throw new Error("must not run"); } });
  assert.throws(() => createSingularityBunniesObservation(accessor), /data properties only/);
  assert.throws(() => createSingularityBunniesObservation(observation({ schema: "v99" })), /unsupported schema/);
  assert.throws(() => createSingularityBunniesObservation(observation({ sourceCommit: "not-a-commit" })), /exact source commit/);
});

test("rejects inconsistent population statistics and incomplete complete-samples", () => {
  assert.throws(() => createSingularityBunniesObservation(observation({
    population: { ...stats, count: 1 }
  })), /exactly population.count/);
  assert.throws(() => createSingularityBunniesObservation(observation({
    population: { ...stats, count: 1, restingCount: 2 }
  })), /restingCount cannot exceed count/);
  assert.throws(() => createSingularityBunniesObservation(observation({
    population: { ...stats, meanEnergy: 1.1 }
  })), /within the reported energy range/);
});

test("rejects duplicate IDs, unsupported behavior, non-finite coordinates, and oversized samples", () => {
  assert.throws(() => createSingularityBunniesObservation(observation({
    rabbitSample: { mode: "selected", rabbits: [rabbits[0], rabbits[0]] }
  })), /duplicate rabbit identity/);
  assert.throws(() => createSingularityBunniesObservation(observation({
    rabbitSample: { mode: "selected", rabbits: [{ ...rabbits[0], behavior: "Flying" }] }
  })), /behavior is unsupported/);
  assert.throws(() => createSingularityBunniesObservation(observation({
    rabbitSample: { mode: "selected", rabbits: [{ ...rabbits[0], x: Infinity }] }
  })), /must be finite/);
  assert.throws(() => createSingularityBunniesObservation(observation({
    rabbitSample: { mode: "selected", rabbits: Array.from({ length: 129 }, (_, i) => ({ ...rabbits[0], id: i + 1 })) }
  })), /at most 128/);
});

test("rejects sparse and accessor-backed rabbit sample arrays without invoking getters", () => {
  const sparse = [];
  sparse.length = 1;
  assert.throws(() => createSingularityBunniesObservation(observation({
    population: { ...stats, count: 1 },
    rabbitSample: { mode: "complete", rabbits: sparse }
  })), /must not be sparse/);

  const accessor = [null];
  Object.defineProperty(accessor, "0", {
    enumerable: true,
    configurable: true,
    get() { throw new Error("must not run"); }
  });
  assert.throws(() => createSingularityBunniesObservation(observation({
    population: { ...stats, count: 1 },
    rabbitSample: { mode: "complete", rabbits: accessor }
  })), /data entries only/);
});

test("read adapter enforces session identity, monotonic revisions, and cancellation", async () => {
  let revision = 1;
  const adapter = createSingularityBunniesObservationAdapter({
    async readObservation() {
      return observation({ sessionId: "visitor-1", revision });
    }
  });
  assert.equal((await adapter.observe("visitor-1")).revision, 1);
  await assert.rejects(adapter.observe("visitor-1"), /revision did not advance/);
  revision = 2;
  assert.equal((await adapter.observe("visitor-1")).revision, 2);
  await assert.rejects(adapter.observe("visitor-2"), /different visitor session/);

  const cancelled = createSingularityBunniesObservationAdapter({
    async readObservation() { throw new Error("should not be called"); }
  });
  const controller = new AbortController();
  controller.abort(new Error("visitor left"));
  await assert.rejects(cancelled.observe("visitor-1", { signal: controller.signal }), /visitor left/);
});
