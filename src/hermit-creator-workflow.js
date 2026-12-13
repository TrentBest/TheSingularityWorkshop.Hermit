import { createHermitCreativeSession } from "./hermit-creative-session.js";
import { createHermitCreatorDraftFromSession } from "./hermit-creator-draft.js";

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
