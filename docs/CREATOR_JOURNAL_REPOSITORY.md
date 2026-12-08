# Host-owned creator journal persistence

## Repository port

`src/hermit-creator-journal-repository.js` exports `createHermitCreatorJournalRepository(adapter)`. The adapter contract is deliberately small:

- `read(journalId)` returns the serialized storage record or `null`.
- `compareAndSwap(journalId, expectedRevision, serialized)` atomically commits only when the stored storage revision equals the expected revision. A new record has revision zero; the first save advances it to one.
- Optional `deleteIfRevision(journalId, expectedRevision)` supports explicit, revision-guarded removal.

The adapter must provide atomicity across processes/instances and durable commit semantics before returning `true`. A process-local Map is suitable for tests only; it is not production persistence.

## Validation and concurrency

The repository rebuilds every journal through `parseHermitCreatorJournalJson` before saving and after loading. Stored envelopes have a separate monotonically increasing storage revision and are checked against the journal storage key. Stale writes and stale deletes fail with a typed conflict instead of silently overwriting newer work.

The storage revision is not a content revision. Content revisions remain immutable entries in the journal; the storage revision protects the journal aggregate against concurrent replacement.

## Authority boundary

This repository is storage plumbing, not an identity or policy service. It does not authenticate owners or reviewers, decide who may read/write/delete a journal, encrypt data, supply retention policy, or authorize rights/publication. A trusted host must scope storage keys to its authenticated principal and authorize each operation before calling the repository. Review records must be created only after the host authenticates the reviewer and binds that actor to the exact revision.

The public static Creator Workbench remains browser-session-only. This repository does not connect it to a server or make the Pages experience durable. No production storage adapter is included.
