import test from "node:test";
import assert from "node:assert/strict";
import {
  createHermitResearchAdapter,
  normalizeHermitResearchResults
} from "../src/hermit-research.js";

const fixedTime = "2026-11-30T03:00:00.000Z";
const sample = [
  { title: "Shell company history", url: "https://www.shell.com/history", snippet: "Company timeline.", sourceName: "Shell", previewUrl: "https://www.shell.com/image.jpg" },
  { title: "Standard Oil case", url: "https://www.law.cornell.edu/case", snippet: "Court decision." }
];

test("normalizes bounded source records and preserves attribution metadata", () => {
  const sources = normalizeHermitResearchResults(sample, { retrievedAt: fixedTime });
  assert.equal(sources.length, 2);
  assert.deepEqual(sources[0], {
    id: "source-1",
    title: "Shell company history",
    url: "https://www.shell.com/history",
    snippet: "Company timeline.",
    sourceName: "Shell",
    retrievedAt: fixedTime,
    previewUrl: "https://www.shell.com/image.jpg"
  });
  assert.ok(Object.isFrozen(sources));
  assert.ok(Object.isFrozen(sources[0]));
});

test("deduplicates identical source URLs and enforces the result limit", () => {
  const results = [
    ...sample,
    { title: "Duplicate", url: "https://www.shell.com/history" },
    { title: "Third source", url: "https://example.org/third" }
  ];
  const sources = normalizeHermitResearchResults(results, { maxResults: 2, retrievedAt: fixedTime });
  assert.equal(sources.length, 2);
  assert.equal(sources[1].url, "https://www.law.cornell.edu/case");
});

test("rejects unsafe schemes, credential-bearing URLs, and malformed records", () => {
  assert.throws(() => normalizeHermitResearchResults([{ title: "Bad", url: "javascript:alert(1)" }]), /HTTPS/);
  assert.throws(() => normalizeHermitResearchResults([{ title: "Bad", url: "https://user:pass@example.org/" }]), /credentials/);
  assert.throws(() => normalizeHermitResearchResults(["not a record"]), /plain data record/);
});

test("rejects oversized fields and invalid result budgets", () => {
  assert.throws(() => normalizeHermitResearchResults([{ title: "x".repeat(181), url: "https://example.org" }]), /title/);
  assert.throws(() => normalizeHermitResearchResults([], { maxResults: 9 }), /maxResults/);
  assert.throws(() => normalizeHermitResearchResults(new Array(26).fill({ title: "x", url: "https://example.org" })), /25 records/);
});

test("host adapter receives bounded query and result budget", async () => {
  const calls = [];
  const research = createHermitResearchAdapter({
    maxResults: 2,
    now: () => new Date(fixedTime),
    search: async request => { calls.push(request); return sample; }
  });
  const sources = await research.research("  brass compass history  ");
  assert.equal(calls[0].query, "brass compass history");
  assert.equal(calls[0].limit, 2);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].retrievedAt, fixedTime);
});

test("requires host search and rejects invalid or cancelled requests", async () => {
  assert.throws(() => createHermitResearchAdapter(), /host-owned search adapter/);
  const research = createHermitResearchAdapter({ search: async () => sample });
  await assert.rejects(research.research("x".repeat(241)), /query/);
  const controller = new AbortController();
  controller.abort(new Error("Host stopped research."));
  await assert.rejects(research.research("compass", { signal: controller.signal }), /Host stopped research/);
});

test("rejects page HTML, unknown payloads, and accessor-backed source fields", () => {
  assert.throws(() => normalizeHermitResearchResults([{
    title: "Example", url: "https://example.org", html: "<script>run()</script>"
  }]), /plain data record/);
  const hostile = { url: "https://example.org" };
  Object.defineProperty(hostile, "title", { enumerable: true, get() { throw new Error("must not execute"); } });
  assert.throws(() => normalizeHermitResearchResults([hostile]), /plain data record/);
});
