import test from "node:test";
import assert from "node:assert/strict";
import {
  createHermitCreatorJournalRepository,
  HermitCreatorJournalRepositoryError
} from "../src/hermit-creator-journal-repository.js";
import {
  createHermitCreatorDraft
} from "../src/hermit-creator-draft.js";
import {
  createHermitCreatorJournal,
  createHermitCreatorRevision
} from "../src/hermit-creator-journal.js";

function fixture(body = "A durable draft.") {
  const draft = createHermitCreatorDraft({ draftId: "draft-1", title: "Tidal Notes", format: "field-note", body });
  const revision = createHermitCreatorRevision({
    revisionId: "revision-1", parentRevisionId: null,
    createdAt: "2026-12-08T01:00:00Z", changeSummary: "Initial capture", draft
  });
  return createHermitCreatorJournal({ journalId: "journal-1", revisions: [revision] });
}

function memoryAdapter() {
  const records = new Map();
  return {
    records,
    async read(id) { return records.get(id) ?? null; },
    async compareAndSwap(id, expected, serialized) {
      const current = records.get(id);
      const actual = current ? JSON.parse(current).storageRevision : 0;
      if (actual !== expected) return false;
      records.set(id, serialized);
      return true;
    },
    async deleteIfRevision(id, expected) {
      const current = records.get(id);
      if (!current || JSON.parse(current).storageRevision !== expected) return false;
      records.delete(id);
      return true;
    }
  };
}

test("stores and reloads a canonical journal using host-owned compare-and-swap", async () => {
  const adapter = memoryAdapter();
  const repository = createHermitCreatorJournalRepository(adapter);
  assert.equal(await repository.load("journal-1"), null);
  const saved = await repository.save(fixture(), { expectedRevision: 0 });
  assert.equal(saved.revision, 1);
  const loaded = await repository.load("journal-1");
  assert.deepEqual(loaded, saved);
  assert.ok(Object.isFrozen(loaded.journal.revisions[0].draft));
});

test("rejects stale writes and never silently overwrites a newer journal", async () => {
  const repository = createHermitCreatorJournalRepository(memoryAdapter());
  await repository.save(fixture(), { expectedRevision: 0 });
  await assert.rejects(
    repository.save(fixture("A competing edit."), { expectedRevision: 0 }),
    error => error instanceof HermitCreatorJournalRepositoryError && error.code === "REVISION_CONFLICT"
  );
  assert.equal((await repository.load("journal-1")).journal.revisions[0].draft.body, "A durable draft.");
});

test("rejects mismatched storage keys and corrupted stored envelopes", async () => {
  const adapter = memoryAdapter();
  const repository = createHermitCreatorJournalRepository(adapter);
  await repository.save(fixture(), { expectedRevision: 0 });
  const mismatched = JSON.parse(adapter.records.get("journal-1"));
  mismatched.journal.journalId = "another-journal";
  adapter.records.set("journal-1", JSON.stringify(mismatched));
  await assert.rejects(repository.load("journal-1"), /storage key/);
  adapter.records.set("journal-1", "{");
  await assert.rejects(repository.load("journal-1"), /valid JSON/);
});

test("requires revision-guarded deletion and supports explicit host cleanup", async () => {
  const repository = createHermitCreatorJournalRepository(memoryAdapter());
  await repository.save(fixture(), { expectedRevision: 0 });
  await assert.rejects(repository.remove("journal-1", { expectedRevision: 0 }), /positive expectedRevision/);
  assert.equal(await repository.remove("journal-1", { expectedRevision: 1 }), true);
  assert.equal(await repository.load("journal-1"), null);
});
