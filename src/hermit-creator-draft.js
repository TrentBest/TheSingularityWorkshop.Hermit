import { selectHermitModelTrace, snapshotHermitModelTrace } from "./hermit-model-provenance.js";

const MAX_TITLE = 180;
const MAX_DESCRIPTION = 700;
const MAX_BODY = 12_000;
const MAX_SOURCES = 8;
const FORMATS_V1 = new Set(["article", "field-note", "story", "poem", "diagram-brief", "interactive-concept", "other"]);
const FORMATS_V1_1 = new Set([...FORMATS_V1, "tutorial", "podcast-script", "video-script"]);
const DRAFT_CONTRACT_VERSION = "1.1.0";
const AUDIENCES = new Set(["private", "unlisted", "public"]);

function boundedText(value, label, max, { optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === "")) return "";
  if (typeof value !== "string") throw new TypeError(label + " must be text.");
  const result = value.trim();
  if ((!result && !optional) || result.length > max) {
    throw new RangeError(label + " must contain " + (optional ? "at most " : "1 to ") + max + " characters.");
  }
  return result;
}
function safeHttps(value, label) {
  if (typeof value !== "string" || value.length > 2_048) throw new TypeError(label + " must be a bounded HTTPS URL.");
  let url;
  try { url = new URL(value); } catch { throw new TypeError(label + " must be a valid HTTPS URL."); }
  if (url.protocol !== "https:" || url.username || url.password) throw new TypeError(label + " must be HTTPS without credentials.");
  return url.href;
}
function snapshotSource(source, index) {
  if (!source || typeof source !== "object" || Array.isArray(source) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(source))) {
    throw new TypeError("Source " + (index + 1) + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(source);
  const allowed = new Set(["id", "title", "url", "snippet", "sourceName", "retrievedAt", "previewUrl"]);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !allowed.has(key) || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError("Source " + (index + 1) + " contains unsupported or accessor-backed fields.");
  }
  const id = boundedText(source.id, "Source id", 80);
  const title = boundedText(source.title, "Source title", 180);
  const url = safeHttps(source.url, "Source URL");
  const snippet = boundedText(source.snippet ?? "", "Source snippet", 700, { optional: true });
  const sourceName = boundedText(source.sourceName ?? new URL(url).hostname, "Source name", 120);
  const retrievedAt = source.retrievedAt ?? null;
  if (retrievedAt !== null && (typeof retrievedAt !== "string" || !Number.isFinite(Date.parse(retrievedAt)))) {
    throw new TypeError("Source retrieval time must be a valid timestamp.");
  }
  const previewUrl = source.previewUrl ? safeHttps(source.previewUrl, "Source preview URL") : null;
  return Object.freeze({ id, title, url, snippet, sourceName, retrievedAt, previewUrl });
}

/** Package a creative session as a bounded, immutable, unpublished work draft. */
export function createHermitCreatorDraft({
  draftId, title, description = "", format = "article", body, sources = [], audienceIntent = null,
  modelTrace = [], contractVersion = DRAFT_CONTRACT_VERSION
} = {}) {
  const id = boundedText(draftId, "Draft id", 120);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id)) throw new TypeError("Draft id contains unsupported characters.");
  const safeTitle = boundedText(title, "Title", MAX_TITLE);
  const safeDescription = boundedText(description, "Description", MAX_DESCRIPTION, { optional: true });
  const safeBody = boundedText(body, "Body", MAX_BODY);
  const supportedFormats = contractVersion === "1.0.0" ? FORMATS_V1 :
    contractVersion === DRAFT_CONTRACT_VERSION ? FORMATS_V1_1 : null;
  if (!supportedFormats) throw new TypeError("Creator draft contract version is unsupported.");
  if (!supportedFormats.has(format)) throw new TypeError("Format is not supported by the selected Hermit creator draft contract version.");
  if (!Array.isArray(sources) || sources.length > MAX_SOURCES) throw new RangeError("Sources must contain at most " + MAX_SOURCES + " records.");
  const sourceSnapshots = sources.map(snapshotSource);
  const modelTraceSnapshot = snapshotHermitModelTrace(modelTrace);
  if (new Set(sourceSnapshots.map(source => source.id)).size !== sourceSnapshots.length) {
    throw new TypeError("Source IDs must be unique within a creator draft.");
  }
  if (audienceIntent !== null && !AUDIENCES.has(audienceIntent)) {
    throw new TypeError("Audience intent must be private, unlisted, public, or null.");
  }
  return Object.freeze({
    contractVersion,
    draftId: id,
    status: "draft",
    title: safeTitle,
    description: safeDescription,
    format,
    body: safeBody,
    authorship: Object.freeze({ agent: "Hermit", contribution: "AI-generated draft; creator review pending" }),
    provenance: Object.freeze({ sources: Object.freeze(sourceSnapshots), sourceClaimsVerified: false, modelTrace: modelTraceSnapshot }),
    creatorReview: Object.freeze({ status: "pending" }),
    rightsReview: Object.freeze({ status: "pending" }),
    audienceIntent,
    publication: Object.freeze({ status: "not-published" })
  });
}

/** Adapt a completed creative-session result without inventing a title or creator identity. */
export function createHermitCreatorDraftFromSession({ session, ...draftMetadata } = {}) {
  if (!session || typeof session !== "object" || typeof session.creation !== "string") {
    throw new TypeError("A completed creative session with creation text is required.");
  }
  return createHermitCreatorDraft({
    ...draftMetadata,
    body: session.creation,
    sources: session.sources ?? [],
    modelTrace: selectHermitModelTrace(session.trace ?? [])
  });
}
