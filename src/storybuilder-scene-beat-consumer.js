import { createHermitContentProductionPlan } from "./hermit-content-production.js";

const SCHEMA = "storybuilder.authored-scene-beat.v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA = /^[a-f0-9]{40}$/;
const RIGHTS = new Set(["unspecified", "requiresReview", "documentedPermission", "licensed", "publicDomainClaim", "restricted"]);
const CAPTURE_MODES = new Set(["freeform", "played", "beatByBeat", "poseSequence", "claymation"]);
const SCENE_STATUSES = new Set(["sketch", "inProgress", "readyForReview", "accepted", "archived"]);
const BEAT_KINDS = new Set(["action", "reaction", "dialogue", "pose", "transition", "narration"]);
const TEXT_KINDS = new Set(["caption", "transcript", "accessibilityDescription"]);
const ROOT_KEYS = ["schema", "workspaceId", "sceneId", "sceneRevisionId", "sceneRevisionNumber", "supersedesRevisionId", "title", "location", "placeId", "purpose", "captureMode", "status", "beats"];
const BEAT_KEYS = ["id", "sequence", "kind", "actorId", "actorLabel", "action", "reaction", "dialogue", "poseOrPosition", "emotionalTone", "captureNote", "intent", "intendedDurationMilliseconds", "attribution", "status", "eventIds", "textAlternatives", "mediaReferences"];
const TEXT_KEYS = ["id", "kind", "languageTag", "text", "attribution", "sourceIds"];
const MEDIA_KEYS = ["id", "visualAssetId", "visualAssetRevisionId", "role", "usageNote", "assetLocation", "mediaType", "contentSha256", "assetSourceIds", "rightsStatus", "rightsHolder", "attributionText", "rightsStatement", "licenseIdentifier", "licenseUri", "rightsEvidenceSourceId"];

function exactRecord(value, keys, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain object.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const actual = Reflect.ownKeys(descriptors);
  if (actual.some(key => typeof key !== "string" || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value")) ||
      actual.length !== keys.length || keys.some(key => !Object.hasOwn(descriptors, key))) {
    throw new TypeError(label + " does not match the StoryBuilder v1 contract exactly.");
  }
  return value;
}
function uuid(value, label, nullable = false) {
  if (nullable && value === null) return null;
  if (typeof value !== "string" || !UUID.test(value)) throw new TypeError(label + " must be a UUID" + (nullable ? " or null." : "."));
  return value;
}
function string(value, label, nullable = false) {
  if (nullable && value === null) return null;
  if (typeof value !== "string") throw new TypeError(label + " must be text" + (nullable ? " or null." : "."));
  return value;
}
function stringArray(value, label) {
  if (!Array.isArray(value) || value.length > 128) throw new TypeError(label + " must be a bounded array.");
  return value.map((item, index) => uuid(item, label + "[" + index + "]"));
}
function snapshotTextAlternative(value, index) {
  const label = "Text alternative " + (index + 1);
  exactRecord(value, TEXT_KEYS, label);
  uuid(value.id, label + " id");
  if (!TEXT_KINDS.has(value.kind)) throw new TypeError(label + " kind is unsupported.");
  for (const field of ["languageTag", "text", "attribution"]) {
    if (typeof value[field] !== "string" || !value[field].trim()) throw new TypeError(label + " " + field + " must be non-empty text.");
  }
  return { ...value, sourceIds: stringArray(value.sourceIds, label + " source IDs") };
}
function snapshotMediaReference(value, index) {
  const label = "Media reference " + (index + 1);
  exactRecord(value, MEDIA_KEYS, label);
  uuid(value.id, label + " id");
  uuid(value.visualAssetId, label + " asset id");
  uuid(value.visualAssetRevisionId, label + " asset revision id");
  for (const field of ["role", "assetLocation", "mediaType"]) {
    if (typeof value[field] !== "string" || !value[field].trim()) throw new TypeError(label + " " + field + " must be non-empty text.");
  }
  for (const field of ["usageNote", "rightsHolder", "attributionText", "rightsStatement", "licenseIdentifier"]) string(value[field], label + " " + field, true);
  if (value.contentSha256 !== null && (typeof value.contentSha256 !== "string" || !/^[a-f0-9]{64}$/i.test(value.contentSha256))) {
    throw new TypeError(label + " content digest must be SHA-256 or null.");
  }
  if (!RIGHTS.has(value.rightsStatus)) throw new TypeError(label + " rights status is unsupported.");
  if (value.licenseUri !== null) {
    let uri;
    try { uri = new URL(value.licenseUri); } catch { throw new TypeError(label + " license URI is invalid."); }
    if (uri.protocol !== "https:") throw new TypeError(label + " license URI must use HTTPS.");
  }
  return {
    ...value,
    assetSourceIds: stringArray(value.assetSourceIds, label + " asset source IDs"),
    rightsEvidenceSourceId: uuid(value.rightsEvidenceSourceId, label + " rights evidence source ID", true)
  };
}
function snapshotBeat(value, index) {
  const label = "Beat " + (index + 1);
  exactRecord(value, BEAT_KEYS, label);
  uuid(value.id, label + " id");
  if (!Number.isSafeInteger(value.sequence) || value.sequence !== index + 1) throw new TypeError("StoryBuilder beats must be in contiguous authored sequence order.");
  if (!BEAT_KINDS.has(value.kind)) throw new TypeError(label + " kind is unsupported.");
  uuid(value.actorId, label + " actor id", true);
  for (const field of ["actorLabel", "action", "reaction", "dialogue", "poseOrPosition", "emotionalTone", "captureNote", "intent"]) string(value[field], label + " " + field, true);
  if (value.intendedDurationMilliseconds !== null &&
      (!Number.isSafeInteger(value.intendedDurationMilliseconds) || value.intendedDurationMilliseconds < 1)) {
    throw new TypeError(label + " duration must be a positive integer or null.");
  }
  if (typeof value.attribution !== "string" || !value.attribution.trim() || typeof value.status !== "string") {
    throw new TypeError(label + " attribution and status must be text.");
  }
  if (!Array.isArray(value.eventIds) || value.eventIds.length > 128) throw new TypeError(label + " event IDs must be a bounded array.");
  return {
    ...value,
    eventIds: stringArray(value.eventIds, label + " event IDs"),
    textAlternatives: (() => {
      if (!Array.isArray(value.textAlternatives) || value.textAlternatives.length > 32) throw new TypeError(label + " text alternatives exceed the bound.");
      return value.textAlternatives.map(snapshotTextAlternative);
    })(),
    mediaReferences: (() => {
      if (!Array.isArray(value.mediaReferences) || value.mediaReferences.length > 32) throw new TypeError(label + " media references exceed the bound.");
      return value.mediaReferences.map(snapshotMediaReference);
    })()
  };
}
function snapshotManifest(value) {
  exactRecord(value, ROOT_KEYS, "StoryBuilder manifest");
  if (value.schema !== SCHEMA) throw new TypeError("Unsupported StoryBuilder scene/beat schema.");
  uuid(value.workspaceId, "Workspace id");
  uuid(value.sceneId, "Scene id");
  uuid(value.sceneRevisionId, "Scene revision id");
  if (!Number.isSafeInteger(value.sceneRevisionNumber) || value.sceneRevisionNumber < 1) throw new TypeError("Scene revision number must be a positive integer.");
  uuid(value.supersedesRevisionId, "Superseded scene revision id", true);
  if (typeof value.title !== "string" || !value.title.trim() || value.title.length > 180) throw new TypeError("Scene title must contain 1 to 180 characters.");
  string(value.location, "Scene location", true);
  uuid(value.placeId, "Scene place id", true);
  string(value.purpose, "Scene purpose", true);
  if (!CAPTURE_MODES.has(value.captureMode) || !SCENE_STATUSES.has(value.status)) throw new TypeError("StoryBuilder scene capture mode or status is unsupported.");
  if (!Array.isArray(value.beats) || value.beats.length < 1 || value.beats.length > 256) {
    throw new RangeError("A StoryBuilder scene manifest must contain 1 to 256 beats.");
  }
  const beats = value.beats.map(snapshotBeat);
  if (new Set(beats.map(beat => beat.id)).size !== beats.length) throw new TypeError("Canonical beat identities must be unique.");
  return Object.freeze({
    ...value,
    beats: Object.freeze(beats.map(beat => Object.freeze({
      ...beat,
      eventIds: Object.freeze(beat.eventIds),
      textAlternatives: Object.freeze(beat.textAlternatives.map(item => Object.freeze({ ...item, sourceIds: Object.freeze(item.sourceIds) }))),
      mediaReferences: Object.freeze(beat.mediaReferences.map(item => Object.freeze({ ...item, assetSourceIds: Object.freeze(item.assetSourceIds) })))
    })))
  });
}
async function sha256Hex(text, cryptoProvider) {
  if (!cryptoProvider?.subtle || typeof cryptoProvider.subtle.digest !== "function") {
    throw new TypeError("A host Web Crypto SHA-256 provider is required.");
  }
  const bytes = new TextEncoder().encode(text);
  const digest = await cryptoProvider.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Consume an exact StoryBuilder v1 manifest snapshot and adapt its ordered beats
 * into Hermit's production segments. The caller supplies the trusted source commit
 * and exact exported JSON bytes; this function never retrieves or edits StoryBuilder data.
 */
export async function createStoryBuilderSceneProductionPlan({
  manifestJson, sourceCommit, productionId, format = "tutorial", budgets, selectedBeatIds,
  cryptoProvider = globalThis.crypto
} = {}) {
  if (typeof manifestJson !== "string" || manifestJson.length < 2 || manifestJson.length > 512 * 1024) {
    throw new RangeError("StoryBuilder manifest JSON must contain 2 bytes to 512 KiB.");
  }
  if (typeof sourceCommit !== "string" || !SHA.test(sourceCommit)) {
    throw new TypeError("The trusted StoryBuilder source commit must be a full lowercase Git SHA.");
  }
  let parsed;
  try { parsed = JSON.parse(manifestJson); } catch { throw new TypeError("StoryBuilder manifest is not valid JSON."); }
  const manifest = snapshotManifest(parsed);
  const manifestDigest = "sha-256:" + await sha256Hex(manifestJson, cryptoProvider);
  let selectedBeats = manifest.beats;
  if (selectedBeatIds !== undefined) {
    if (!Array.isArray(selectedBeatIds) || selectedBeatIds.length < 1 || selectedBeatIds.length > 32 ||
        selectedBeatIds.some(id => typeof id !== "string" || !UUID.test(id)) ||
        new Set(selectedBeatIds).size !== selectedBeatIds.length) {
      throw new TypeError("Select 1 to 32 unique canonical beat UUIDs.");
    }
    const selected = new Set(selectedBeatIds);
    selectedBeats = manifest.beats.filter(beat => selected.has(beat.id));
    if (selectedBeats.length !== selected.size) throw new TypeError("Every selected beat must exist in the exact StoryBuilder manifest.");
  } else if (manifest.beats.length > 32) {
    throw new RangeError("This scene exceeds the 32-segment production limit; select the exact beats to include.");
  }
  const firstText = (...values) => values
    .map(value => typeof value === "string" ? value.trim() : "")
    .find(value => value.length > 0) ?? "";
  const conciseTitle = (value, fallback) => {
    const source = firstText(value, fallback);
    if (source.length <= 180) return source;
    const sentenceEnd = source.search(/[.!?](?:\\s|$)/);
    if (sentenceEnd >= 0 && sentenceEnd < 180) return source.slice(0, sentenceEnd + 1);
    const boundary = source.lastIndexOf(" ", 177);
    return source.slice(0, boundary > 120 ? boundary : 177).trimEnd() + "…";
  };
  const segments = selectedBeats.map(beat => {
    const preferredText = beat.textAlternatives.find(item => item.kind === "transcript") ??
      beat.textAlternatives.find(item => item.kind === "caption");
    return {
      segmentId: "beat-" + beat.id,
      title: conciseTitle(beat.action, firstText(beat.dialogue, beat.reaction, "Beat " + beat.sequence)),
      purpose: firstText(beat.intent, beat.captureNote, beat.action, beat.dialogue, "Authored beat " + beat.sequence),
      narrationIntent: firstText(preferredText?.text, beat.dialogue),
      visualIntent: [beat.poseOrPosition, beat.emotionalTone, beat.captureNote]
        .map(value => typeof value === "string" ? value.trim() : "")
        .filter(Boolean).join(" — "),
      audioIntent: firstText(beat.dialogue)
    };
  });
  const plan = createHermitContentProductionPlan({
    productionId,
    title: manifest.title,
    objective: manifest.purpose || ("Portray the canonical scene: " + manifest.title),
    format,
    narrativeAuthority: "storybuilder",
    storySceneRef: {
      schema: SCHEMA,
      workspaceId: manifest.workspaceId,
      sceneId: manifest.sceneId,
      sceneRevisionId: manifest.sceneRevisionId,
      sceneRevisionNumber: manifest.sceneRevisionNumber,
      manifestDigest,
      sourceCommit
    },
    segments,
    acceptanceCriteria: [
      "Preserve canonical beat identity and authored sequence.",
      "Treat StoryBuilder text and media references as authored intent, not proof of runtime behavior or rights clearance."
    ],
    budgets
  });
  return Object.freeze({ plan, manifest, provenance: Object.freeze({ schema: SCHEMA, manifestDigest, sourceCommit }) });
}
