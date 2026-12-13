import { createHermitCreativeSession } from "./hermit-creative-session.js";
import { createHermitCreatorDraftFromSession } from "./hermit-creator-draft.js";
import { createHermitCreatorJournal, createHermitCreatorRevision } from "./hermit-creator-journal.js";

const DRAFT_FIELDS = new Set(["draftId", "title", "description", "format", "audienceIntent"]);

function snapshotDraftMetadata(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError("draftMetadata must be a plain host-supplied data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !DRAFT_FIELDS.has(key) ||
    !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError("draftMetadata contains unsupported, hidden, or accessor-backed fields.");
  }
  if (typeof value.draftId !== "string" || !value.draftId.trim() ||
      typeof value.title !== "string" || !value.title.trim()) {
    throw new TypeError("draftMetadata requires a host-supplied draftId and title.");
  }
  return Object.freeze({
    draftId: value.draftId,
    title: value.title,
    ...(Object.hasOwn(value, "description") ? { description: value.description } : {}),
    ...(Object.hasOwn(value, "format") ? { format: value.format } : {}),
    ...(Object.hasOwn(value, "audienceIntent") ? { audienceIntent: value.audienceIntent } : {})
  });
}

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("Creator workflow cancelled.", "AbortError");
  }
}

/**
 * Run one bounded creative session and package its result as an unpublished creator draft.
 * Draft identity/title remain host-supplied; this function never persists, uploads, or publishes.
 */
export async function createHermitCreatorWorkflow({
  generateText,
  maxRevisions = 1,
  signal,
  onStage,
  research,
  environment,
  draftMetadata
} = {}) {
  const metadata = snapshotDraftMetadata(draftMetadata);
  throwIfAborted(signal);
  const session = await createHermitCreativeSession({
    generateText,
    maxRevisions,
    signal,
    onStage,
    research,
    environment
  });
  throwIfAborted(signal);
  const draft = createHermitCreatorDraftFromSession({ session, ...metadata });
  return Object.freeze({ session, draft });
}


/**
 * Convert a completed creator workflow into its first immutable journal revision.
 * The host supplies journal/revision identity and time; this is an in-memory
 * projection only and does not call a persistence adapter.
 */
export function createHermitCreatorJournalFromWorkflow({
  workflow,
  journalId,
  revisionId,
  createdAt,
  changeSummary = "Initial creator draft"
} = {}) {
  if (!workflow || typeof workflow !== "object" || Array.isArray(workflow) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(workflow))) {
    throw new TypeError("workflow must be a plain completed creator-workflow result.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(workflow);
  const keys = ["session", "draft"];
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !keys.includes(key) ||
    !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value")) ||
      keys.some(key => !Object.hasOwn(workflow, key))) {
    throw new TypeError("workflow must contain only data-backed session and draft fields.");
  }
  if (!workflow.session || typeof workflow.session !== "object") {
    throw new TypeError("workflow must contain a completed creative session.");
  }
  const revision = createHermitCreatorRevision({
    revisionId,
    parentRevisionId: null,
    createdAt,
    changeSummary,
    draft: workflow.draft
  });
  return createHermitCreatorJournal({ journalId, revisions: [revision] });
}
