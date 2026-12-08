import { parseHermitCreatorJournalJson } from "./hermit-creator-journal.js";

const STORAGE_RECORD = "hermit.creator-journal-storage/1";
const MAX_STORAGE_CHARACTERS = 2 * 1024 * 1024 + 4096;

export class HermitCreatorJournalRepositoryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HermitCreatorJournalRepositoryError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new HermitCreatorJournalRepositoryError(code, message);
}

function assertAdapter(adapter) {
  if (!adapter || typeof adapter.read !== "function" ||
      typeof adapter.compareAndSwap !== "function") {
    throw new TypeError("Creator journal adapter must implement read(journalId) and atomic compareAndSwap(journalId, expectedRevision, serialized).");
  }
}

/**
 * Creates a repository over host-owned durable storage.
 * The adapter must enforce compareAndSwap atomically across processes/instances
 * and persist before returning true. This module supplies no identity,
 * authentication, authorization, encryption, or storage implementation.
 */
export function createHermitCreatorJournalRepository(adapter) {
  assertAdapter(adapter);

  function parseStored(journalId, serialized) {
    if (typeof serialized !== "string" || serialized.length > MAX_STORAGE_CHARACTERS) {
      fail("INVALID_STORAGE_RECORD", "Stored creator journal must be a bounded serialized record.");
    }
    let envelope;
    try { envelope = JSON.parse(serialized); }
    catch { fail("INVALID_STORAGE_RECORD", "Stored creator journal is not valid JSON."); }
    if (!envelope || typeof envelope !== "object" || Array.isArray(envelope) ||
        Object.getPrototypeOf(envelope) !== Object.prototype) {
      fail("INVALID_STORAGE_RECORD", "Stored creator journal envelope must be a plain record.");
    }
    const keys = ["recordType", "storageRevision", "journal"];
    if (Object.keys(envelope).length !== keys.length ||
        keys.some(key => !Object.hasOwn(envelope, key)) ||
        envelope.recordType !== STORAGE_RECORD ||
        !Number.isSafeInteger(envelope.storageRevision) || envelope.storageRevision < 1 ||
        !envelope.journal || typeof envelope.journal !== "object" ||
        envelope.journal.journalId !== journalId) {
      fail("INVALID_STORAGE_RECORD", "Stored creator journal envelope is invalid or does not match its storage key.");
    }
    let journal;
    try { journal = parseHermitCreatorJournalJson(JSON.stringify(envelope.journal)); }
    catch { fail("INVALID_STORAGE_RECORD", "Stored creator journal failed canonical validation."); }
    return Object.freeze({ journal, revision: envelope.storageRevision });
  }

  return Object.freeze({
    async load(journalId) {
      const serialized = await adapter.read(journalId);
      if (serialized === null || serialized === undefined) return null;
      return parseStored(journalId, serialized);
    },

    async save(journal, { expectedRevision = 0 } = {}) {
      if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision === Number.MAX_SAFE_INTEGER) {
        fail("INVALID_REVISION", "expectedRevision must be a non-negative safe integer.");
      }
      let canonical;
      try { canonical = parseHermitCreatorJournalJson(JSON.stringify(journal)); }
      catch { fail("INVALID_JOURNAL", "Journal must pass canonical creator journal validation before storage."); }
      const nextRevision = expectedRevision + 1;
      const serialized = JSON.stringify({
        recordType: STORAGE_RECORD,
        storageRevision: nextRevision,
        journal: canonical
      });
      if (serialized.length > MAX_STORAGE_CHARACTERS) {
        fail("JOURNAL_TOO_LARGE", "Creator journal exceeds the repository storage bound.");
      }
      let saved;
      try { saved = await adapter.compareAndSwap(canonical.journalId, expectedRevision, serialized); }
      catch { fail("STORAGE_FAILURE", "Host storage could not commit the creator journal."); }
      if (saved !== true) {
        fail("REVISION_CONFLICT", "Creator journal changed or was not durably committed; reload before retrying.");
      }
      return Object.freeze({ journal: canonical, revision: nextRevision });
    },

    async remove(journalId, { expectedRevision } = {}) {
      if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
        fail("INVALID_REVISION", "remove requires a positive expectedRevision.");
      }
      if (typeof adapter.deleteIfRevision !== "function") {
        fail("UNSUPPORTED_OPERATION", "This adapter does not support revision-guarded deletion.");
      }
      let removed;
      try { removed = await adapter.deleteIfRevision(journalId, expectedRevision); }
      catch { fail("STORAGE_FAILURE", "Host storage could not remove the creator journal."); }
      if (removed !== true) {
        fail("REVISION_CONFLICT", "Creator journal changed or was not removed; reload before retrying.");
      }
      return true;
    }
  });
}
