const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BEAT_KINDS = new Set(["action", "reaction", "dialogue", "pose", "transition", "narration"]);
const ALTERNATIVE_KINDS = new Set(["caption", "transcript", "accessibilityDescription"]);
const ROOT_KEYS = ["schema", "workspaceId", "sceneId", "sceneRevisionId", "sceneRevisionNumber", "supersedesRevisionId", "title", "location", "placeId", "purpose", "captureMode", "status", "beats"];
const BEAT_KEYS = ["id", "sequence", "kind", "actorId", "actorLabel", "action", "reaction", "dialogue", "poseOrPosition", "emotionalTone", "captureNote", "intent", "intendedDurationMilliseconds", "attribution", "status", "eventIds", "textAlternatives", "mediaReferences"];

function plain(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new TypeError(label + " must be a plain object.");
}
function exactKeys(value, keys, label) {
  const actual = Object.keys(value).sort(), expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) throw new TypeError(label + " does not match the StoryBuilder v1 field set.");
}
function uuid(value, label, optional = false) {
  if (optional && value === null) return;
  if (typeof value !== "string" || !UUID.test(value)) throw new TypeError(label + " must be a UUID.");
}
function nullableText(value, label) {
  if (value !== null && typeof value !== "string") throw new TypeError(label + " must be text or null.");
}
function validateManifest(manifest) {
  plain(manifest, "StoryBuilder manifest"); exactKeys(manifest, ROOT_KEYS, "StoryBuilder manifest");
  if (manifest.schema !== "storybuilder.authored-scene-beat.v1") throw new TypeError("Unsupported StoryBuilder scene schema.");
  for (const key of ["workspaceId", "sceneId", "sceneRevisionId"]) uuid(manifest[key], key);
  uuid(manifest.supersedesRevisionId, "supersedesRevisionId", true); uuid(manifest.placeId, "placeId", true);
  if (!Number.isSafeInteger(manifest.sceneRevisionNumber) || manifest.sceneRevisionNumber < 1) throw new TypeError("Scene revision number must be a positive integer.");
  for (const key of ["title", "captureMode", "status"]) if (typeof manifest[key] !== "string" || !manifest[key].trim()) throw new TypeError(key + " must be non-empty text.");
  for (const key of ["location", "purpose"]) nullableText(manifest[key], key);
  if (!["freeform", "played", "beatByBeat", "poseSequence", "claymation"].includes(manifest.captureMode)) throw new TypeError("Unsupported StoryBuilder capture mode.");
  if (!["sketch", "inProgress", "readyForReview", "accepted", "archived"].includes(manifest.status)) throw new TypeError("Unsupported StoryBuilder scene status.");
  if (!Array.isArray(manifest.beats) || manifest.beats.length < 1 || manifest.beats.length > 512) throw new RangeError("StoryBuilder scene must contain 1 to 512 beats.");
  const ids = new Set();
  manifest.beats.forEach((beat, index) => {
    plain(beat, "StoryBuilder beat " + (index + 1)); exactKeys(beat, BEAT_KEYS, "StoryBuilder beat");
    uuid(beat.id, "Beat id"); if (ids.has(beat.id)) throw new TypeError("StoryBuilder beat IDs must be unique."); ids.add(beat.id);
    if (beat.sequence !== index + 1) throw new TypeError("StoryBuilder beats must have contiguous authored order.");
    if (!BEAT_KINDS.has(beat.kind)) throw new TypeError("Unsupported StoryBuilder beat kind.");
    uuid(beat.actorId, "actorId", true);
    for (const key of ["actorLabel", "action", "reaction", "dialogue", "poseOrPosition", "emotionalTone", "captureNote", "intent"]) nullableText(beat[key], key);
    if (beat.intendedDurationMilliseconds !== null && (!Number.isSafeInteger(beat.intendedDurationMilliseconds) || beat.intendedDurationMilliseconds < 1)) throw new TypeError("Beat duration must be a positive integer or null.");
    if (typeof beat.attribution !== "string" || !beat.attribution.trim() || typeof beat.status !== "string") throw new TypeError("Beat attribution and status are required.");
    if (!Array.isArray(beat.eventIds) || beat.eventIds.some(value => typeof value !== "string" || !UUID.test(value))) throw new TypeError("Beat event references must be UUIDs.");
    if (!Array.isArray(beat.textAlternatives) || !Array.isArray(beat.mediaReferences)) throw new TypeError("Beat alternatives and media references must be arrays.");
    beat.textAlternatives.forEach(item => {
      plain(item, "StoryBuilder text alternative"); exactKeys(item, ["id", "kind", "languageTag", "text", "attribution", "sourceIds"], "StoryBuilder text alternative");
      uuid(item.id, "Text alternative id");
      if (!ALTERNATIVE_KINDS.has(item.kind) || ![item.languageTag, item.text, item.attribution].every(value => typeof value === "string" && value.trim())) throw new TypeError("StoryBuilder text alternative is invalid.");
      if (!Array.isArray(item.sourceIds) || item.sourceIds.some(value => typeof value !== "string" || !UUID.test(value))) throw new TypeError("Text alternative source IDs must be UUIDs.");
    });
    if (beat.mediaReferences.length !== 0) throw new TypeError("This first Hermit consumer slice does not yet project media references; use a media-aware contract increment.");
  });
  return manifest;
}
export async function loadHermitStoryBuilderSceneManifest(jsonText, sourceCommit) {
  if (typeof jsonText !== "string" || !jsonText.trim()) throw new TypeError("Exact StoryBuilder manifest JSON text is required.");
  if (typeof sourceCommit !== "string" || !/^[a-f0-9]{40}$/.test(sourceCommit)) throw new TypeError("StoryBuilder source commit must be a full lowercase Git SHA.");
  let manifest; try { manifest = JSON.parse(jsonText); } catch { throw new TypeError("StoryBuilder manifest is not valid JSON."); }
  validateManifest(manifest);
  if (!globalThis.crypto?.subtle) throw new Error("Web Crypto SHA-256 is required to bind the exact manifest bytes.");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(jsonText));
  const manifestDigest = "sha-256:" + Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, "0")).join("");
  const reference = Object.freeze({ schema: manifest.schema, workspaceId: manifest.workspaceId, sceneId: manifest.sceneId, sceneRevisionId: manifest.sceneRevisionId, sceneRevisionNumber: manifest.sceneRevisionNumber, manifestDigest, sourceCommit });
  return Object.freeze({ manifest: deepFreeze(manifest), reference });
}
function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
}
