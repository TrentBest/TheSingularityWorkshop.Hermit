import { createHermitCreatorDraft } from "./hermit-creator-draft.js";

const DECISIONS = new Set(["accepted", "changes-requested", "discarded"]);
const MAX_REVISIONS = 100;
const MAX_REVIEWS = 300;
const MAX_IMPORT_CHARACTERS = 2 * 1024 * 1024;

function text(value, label, max, optional = false) {
  if (optional && (value === undefined || value === null || value === "")) return "";
  if (typeof value !== "string") throw new TypeError(label + " must be text.");
  const result = value.trim();
  if ((!result && !optional) || result.length > max) throw new RangeError(label + " must contain " + (optional ? "at most " : "1 to ") + max + " characters.");
  return result;
}
function id(value, label) {
  const result = text(value, label, 120);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(result)) throw new TypeError(label + " contains unsupported characters.");
  return result;
}
function timestamp(value, label) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new TypeError(label + " must be a valid timestamp.");
  return value;
}
function ownDataRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key => typeof key !== "string" || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " cannot contain accessors or hidden fields.");
  }
  return value;
}
function snapshotDraft(value) {
  const draft = ownDataRecord(value, "Creator draft");
  const provenance = ownDataRecord(draft.provenance, "Draft provenance");
  const provenanceKeys = new Set(["sources", "sourceClaimsVerified", "modelTrace"]);
  const provenanceDescriptors = Object.getOwnPropertyDescriptors(provenance);
  if (Reflect.ownKeys(provenanceDescriptors).some(key =>
    typeof key !== "string" || !provenanceKeys.has(key) ||
    !provenanceDescriptors[key].enumerable || !Object.hasOwn(provenanceDescriptors[key], "value"))) {
    throw new TypeError("Draft provenance contains unsupported, hidden, or accessor-backed fields.");
  }
  const authorship = ownDataRecord(draft.authorship, "Draft authorship");
  const creatorReview = ownDataRecord(draft.creatorReview, "Creator review state");
  const rightsReview = ownDataRecord(draft.rightsReview, "Rights review state");
  const publication = ownDataRecord(draft.publication, "Publication state");
  if (!["1.0.0", "1.1.0"].includes(draft.contractVersion) || draft.status !== "draft" ||
      authorship.agent !== "Hermit" || authorship.contribution !== "AI-generated draft; creator review pending" ||
      provenance.sourceClaimsVerified !== false || creatorReview.status !== "pending" ||
      rightsReview.status !== "pending" || publication.status !== "not-published") {
    throw new TypeError("Imported draft authority and review states must match the unpublished creator-draft contract.");
  }
  return createHermitCreatorDraft({
    contractVersion: draft.contractVersion,
    draftId: draft.draftId,
    title: draft.title,
    description: draft.description,
    format: draft.format,
    body: draft.body,
    sources: provenance.sources,
    audienceIntent: draft.audienceIntent,
    modelTrace: provenance.modelTrace ?? []
  });
}

/** Create one immutable content revision. Persistence and revision ordering belong to the host. */
export function createHermitCreatorRevision({ revisionId, parentRevisionId = null, createdAt, changeSummary = "", draft } = {}) {
  const safeRevisionId = id(revisionId, "Revision id");
  const safeParentId = parentRevisionId === null ? null : id(parentRevisionId, "Parent revision id");
  if (safeParentId === safeRevisionId) throw new TypeError("A revision cannot be its own parent.");
  return Object.freeze({
    recordType: "hermit.creator-revision/1",
    revisionId: safeRevisionId,
    parentRevisionId: safeParentId,
    createdAt: timestamp(createdAt, "Revision creation time"),
    changeSummary: text(changeSummary, "Change summary", 500, true),
    draft: snapshotDraft(draft)
  });
}

/** Record a host-attributed creator review. The host must authenticate the reviewer before calling this factory; acceptance is not rights clearance or publication approval. */
export function createHermitCreatorReview({ reviewId, revisionId, reviewerRef, decision, reviewedAt, note = "" } = {}) {
  const safeDecision = text(decision, "Review decision", 40);
  if (!DECISIONS.has(safeDecision)) throw new TypeError("Review decision must be accepted, changes-requested, or discarded.");
  return Object.freeze({
    recordType: "hermit.creator-review/1",
    reviewId: id(reviewId, "Review id"),
    revisionId: id(revisionId, "Reviewed revision id"),
    reviewerRef: id(reviewerRef, "Host reviewer reference"),
    decision: safeDecision,
    reviewedAt: timestamp(reviewedAt, "Review time"),
    note: text(note, "Review note", 1_000, true)
  });
}

/** Build an immutable journal projection from host-supplied records; this function does not persist them. */
export function createHermitCreatorJournal({ journalId, revisions = [], reviews = [] } = {}) {
  const safeJournalId = id(journalId, "Journal id");
  if (!Array.isArray(revisions) || revisions.length < 1 || revisions.length > MAX_REVISIONS) {
    throw new RangeError("A creator journal must contain 1 to " + MAX_REVISIONS + " revisions.");
  }
  if (!Array.isArray(reviews) || reviews.length > MAX_REVIEWS) throw new RangeError("A creator journal may contain at most " + MAX_REVIEWS + " reviews.");
  const revisionSnapshots = revisions.map(record => {
    ownDataRecord(record, "Revision record");
    return createHermitCreatorRevision(record);
  });
  const revisionIds = new Set();
  for (let index = 0; index < revisionSnapshots.length; index++) {
    const revision = revisionSnapshots[index];
    if (revisionIds.has(revision.revisionId)) throw new TypeError("Revision IDs must be unique within a journal.");
    if (index === 0 && revision.parentRevisionId !== null) throw new TypeError("The first revision cannot have a parent.");
    if (index > 0 && revision.parentRevisionId !== revisionSnapshots[index - 1].revisionId) {
      throw new TypeError("Revisions must form one ordered parent-linked history.");
    }
    revisionIds.add(revision.revisionId);
  }
  const reviewSnapshots = reviews.map(record => {
    ownDataRecord(record, "Review record");
    return createHermitCreatorReview(record);
  });
  const reviewIds = new Set();
  for (const review of reviewSnapshots) {
    if (reviewIds.has(review.reviewId)) throw new TypeError("Review IDs must be unique within a journal.");
    if (!revisionIds.has(review.revisionId)) throw new TypeError("Every review must reference a revision in this journal.");
    reviewIds.add(review.reviewId);
  }
  return Object.freeze({
    recordType: "hermit.creator-journal/1",
    journalId: safeJournalId,
    revisions: Object.freeze(revisionSnapshots),
    reviews: Object.freeze(reviewSnapshots),
    currentRevisionId: revisionSnapshots[revisionSnapshots.length - 1].revisionId
  });
}


/** Parse an exported journal as untrusted data and rebuild it through the canonical factories. */
export function parseHermitCreatorJournalJson(serialized) {
  if (typeof serialized !== "string") throw new TypeError("Journal import must be JSON text.");
  if (serialized.length === 0 || serialized.length > MAX_IMPORT_CHARACTERS) {
    throw new RangeError("Journal JSON must contain 1 to 2 MiB of text.");
  }
  let parsed;
  try { parsed = JSON.parse(serialized); }
  catch { throw new TypeError("Journal file is not valid JSON."); }
  ownDataRecord(parsed, "Journal import");
  const keys = ["recordType", "journalId", "revisions", "reviews", "currentRevisionId"];
  if (Object.keys(parsed).length !== keys.length || keys.some(key => !Object.hasOwn(parsed, key)) ||
      parsed.recordType !== "hermit.creator-journal/1") {
    throw new TypeError("File is not a supported Hermit creator journal export.");
  }
  if (!Array.isArray(parsed.revisions) || parsed.revisions.some(record => {
    if (!record || typeof record !== "object" || Array.isArray(record)) return true;
    const allowed = ["recordType", "revisionId", "parentRevisionId", "createdAt", "changeSummary", "draft"];
    return Object.keys(record).length !== allowed.length || allowed.some(key => !Object.hasOwn(record, key)) ||
      record.recordType !== "hermit.creator-revision/1";
  })) throw new TypeError("Journal contains an unsupported revision record.");
  if (!Array.isArray(parsed.reviews) || parsed.reviews.some(record => {
    if (!record || typeof record !== "object" || Array.isArray(record)) return true;
    const allowed = ["recordType", "reviewId", "revisionId", "reviewerRef", "decision", "reviewedAt", "note"];
    return Object.keys(record).length !== allowed.length || allowed.some(key => !Object.hasOwn(record, key)) ||
      record.recordType !== "hermit.creator-review/1";
  })) throw new TypeError("Journal contains an unsupported review record.");
  const journal = createHermitCreatorJournal({
    journalId: parsed.journalId,
    revisions: parsed.revisions,
    reviews: parsed.reviews
  });
  if (parsed.currentRevisionId !== journal.currentRevisionId) {
    throw new TypeError("Journal current revision pointer does not match its revision history.");
  }
  return journal;
}
