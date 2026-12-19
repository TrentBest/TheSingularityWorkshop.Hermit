import test from "node:test";
import assert from "node:assert/strict";
import {
  HERMIT_REPOSITORY_GUIDE_SCHEMA,
  validateRepositoryGuideCatalog,
  recommendRepositoryDestinations
} from "../src/hermit-repository-guide.js";

const commit = "a".repeat(40);
function catalog() {
  return {
    schema: HERMIT_REPOSITORY_GUIDE_SCHEMA,
    revision: 7,
    sourceCommit: commit,
    generatedAt: "2026-12-19T08:00:00.000Z",
    repositories: [
      {
        id: "TrentBest/SingularityBunnies",
        name: "Singularity Bunnies",
        description: "A living rabbit habitat and simulation.",
        url: "https://github.com/TrentBest/SingularityBunnies",
        experienceUrl: "https://trentbest.github.io/SingularityBunnies/",
        interests: ["simulation", "animals", "3d worlds"],
        evidence: [{
          id: "pages-exhibit",
          claim: "The Pages exhibit is a navigable browser 3D habitat.",
          status: "prototype",
          sourceUrl: "https://github.com/TrentBest/SingularityBunnies",
          sourceCommit: commit
        }]
      },
      {
        id: "TrentBest/StoryBuilder",
        name: "StoryBuilder",
        description: "Authored scenes, beats, and continuity.",
        url: "https://github.com/TrentBest/StoryBuilder",
        interests: ["storytelling", "narrative", "cinematics"],
        evidence: [{
          id: "scene-beat-contract",
          claim: "The authored scene-beat manifest is available.",
          status: "implemented",
          sourceUrl: "https://github.com/TrentBest/StoryBuilder",
          sourceCommit: commit
        }]
      },
      {
        id: "TrentBest/Physics",
        name: "Physics",
        description: "Physical simulation and collision domains.",
        url: "https://github.com/TrentBest/Physics",
        interests: ["simulation", "physics"],
        evidence: [{
          id: "domain",
          claim: "Physics domain work is in progress.",
          status: "planned",
          sourceUrl: "https://github.com/TrentBest/Physics",
          sourceCommit: commit
        }]
      }
    ]
  };
}

test("validates and freezes a revision-pinned catalog", () => {
  const result = validateRepositoryGuideCatalog(catalog());
  assert.equal(result.schema, HERMIT_REPOSITORY_GUIDE_SCHEMA);
  assert.equal(result.revision, 7);
  assert.equal(result.repositories.length, 3);
  assert.ok(Object.isFrozen(result.repositories[0].evidence[0]));
});

test("ranks exact interest matches deterministically with source evidence", () => {
  const result = recommendRepositoryDestinations(catalog(), ["simulation"], { limit: 5 });
  assert.equal(result.status, "matched");
  assert.deepEqual(result.recommendations.map(item => item.id), [
    "TrentBest/Physics",
    "TrentBest/SingularityBunnies"
  ]);
  assert.equal(result.recommendations[0].evidence[0].status, "planned");
  assert.equal(result.catalogRevision, 7);
});

test("uses stable identifier tie-breaking for equal scores", () => {
  const result = recommendRepositoryDestinations(catalog(), ["simulation"]);
  assert.deepEqual(result.recommendations.map(item => item.id), [
    "TrentBest/Physics",
    "TrentBest/SingularityBunnies"
  ]);
});

test("asks for clarification when interests are empty", () => {
  assert.equal(recommendRepositoryDestinations(catalog(), []).status, "needs-clarification");
});

test("returns no-match rather than random destinations for unknown interests", () => {
  const result = recommendRepositoryDestinations(catalog(), ["underwater basket weaving"]);
  assert.equal(result.status, "no-match");
  assert.deepEqual(result.recommendations, []);
});

test("rejects unknown root and repository fields", () => {
  const value = catalog();
  value.secret = "ignored";
  assert.throws(() => validateRepositoryGuideCatalog(value), /unsupported property/);
  const second = catalog();
  second.repositories[0].script = "run me";
  assert.throws(() => validateRepositoryGuideCatalog(second), /unsupported property/);
});

test("rejects accessor-backed properties without invoking getters", () => {
  const value = catalog();
  let invoked = false;
  Object.defineProperty(value.repositories[0], "description", {
    enumerable: true,
    get() { invoked = true; return "untrusted"; }
  });
  assert.throws(() => validateRepositoryGuideCatalog(value), /data properties/);
  assert.equal(invoked, false);
});

test("rejects sparse arrays, duplicate repositories, and duplicate tags", () => {
  const sparse = catalog();
  sparse.repositories[1] = undefined;
  delete sparse.repositories[1];
  assert.throws(() => validateRepositoryGuideCatalog(sparse), /sparse/);
  const duplicate = catalog();
  duplicate.repositories[1].id = duplicate.repositories[0].id;
  assert.throws(() => validateRepositoryGuideCatalog(duplicate), /unique owner\/name/);
  const duplicateTag = catalog();
  duplicateTag.repositories[0].interests.push("SIMULATION");
  assert.throws(() => validateRepositoryGuideCatalog(duplicateTag), /duplicate interest tags/);
});

test("rejects malformed repository links, unsupported statuses, and unpinned evidence", () => {
  const badUrl = catalog();
  badUrl.repositories[0].url = "javascript:alert(1)";
  assert.throws(() => validateRepositoryGuideCatalog(badUrl), /HTTPS URL/);
  const badStatus = catalog();
  badStatus.repositories[0].evidence[0].status = "verified-magic";
  assert.throws(() => validateRepositoryGuideCatalog(badStatus), /status is unsupported/);
  const unpinned = catalog();
  unpinned.repositories[0].evidence[0].sourceCommit = "latest";
  assert.throws(() => validateRepositoryGuideCatalog(unpinned), /source commit SHA/);
});

test("rejects duplicate evidence IDs and oversized catalog", () => {
  const duplicate = catalog();
  duplicate.repositories[0].evidence.push({ ...duplicate.repositories[0].evidence[0] });
  assert.throws(() => validateRepositoryGuideCatalog(duplicate), /unique stable identifiers/);
  const oversized = catalog();
  oversized.repositories = Array.from({ length: 257 }, (_, i) => ({
    ...catalog().repositories[0], id: `TrentBest/Repo${i}`, url: `https://github.com/TrentBest/Repo${i}`
  }));
  assert.throws(() => validateRepositoryGuideCatalog(oversized), /at most 256/);
});

test("rejects invalid limit and accessor-backed interests", () => {
  assert.throws(() => recommendRepositoryDestinations(catalog(), ["simulation"], { limit: 0 }), /limit/);
  const interests = ["simulation"];
  Object.defineProperty(interests, "0", { enumerable: true, get() { throw new Error("must not run"); } });
  assert.throws(() => recommendRepositoryDestinations(catalog(), interests), /data entries only/);
});
