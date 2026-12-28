import { createHermitContentProductionJournal } from "./hermit-content-production.js";
import { createHermitCreatorDraft } from "./hermit-creator-draft.js";
import {
  createHermitCreatorJournal,
  createHermitCreatorRevision
} from "./hermit-creator-journal.js";
import { createStoryBuilderSceneProductionPlan } from "./storybuilder-scene-beat-consumer.js";

export const HERMIT_FIRST_LAP_SOURCE_COMMIT = "2b1046fa73c8e36bcdc0f9f6dae0b7631e696d51";
export const HERMIT_FIRST_LAP_MANIFEST_SHA256 = "3d1b5e3b1eda7bfa97bb7a2228920203ade8da4070bf249645cfcce2c2043712";
export const HERMIT_FIRST_LAP_SCENE_REVISION = "42000000-0000-4000-8000-000000000003";

function buildScript(manifest, provenance) {
  const beats = manifest.beats.map(beat => {
    const caption = beat.textAlternatives.find(item => item.kind === "caption")?.text ?? "";
    const narration = beat.dialogue || caption || "No narration text is authored for this beat.";
    const visual = beat.poseOrPosition || beat.action || "No visual direction is authored.";
    const captureGate = beat.captureNote || beat.intent || "No capture gate is authored.";
    const seconds = beat.intendedDurationMilliseconds === null
      ? "unspecified"
      : (beat.intendedDurationMilliseconds / 1000).toFixed(1) + " seconds";
    return [
      "## Beat " + beat.sequence + " — " + (beat.action || beat.dialogue || "Untitled beat"),
      "",
      "**Duration:** " + seconds,
      "",
      "**Visual direction:** " + visual,
      "",
      "**StoryBuilder-authored narration/caption:** " + narration,
      "",
      "**Capture and evidence gate:** " + captureGate,
      "",
      "**Authored status:** " + beat.status
    ].join("\n");
  });
  return [
    "# " + manifest.title + " — private video-script draft",
    "",
    "**Draft status:** private text only; creator review and rights review pending.",
    "**Canonical scene revision:** " + manifest.sceneRevisionId,
    "**StoryBuilder source commit:** " + provenance.sourceCommit,
    "**Exact manifest SHA-256:** " + provenance.manifestDigest.replace("sha-256:", ""),
    "**Narrative status:** all six beats remain authored proposals.",
    "",
    "This script is assembled from the exact StoryBuilder beat text. It is not a recording, rendered animatic, encoded video, live Hermit session, or proof that the train moved. Runtime facts and media must be supplied by their owning host/domain contracts before those claims can be added.",
    "",
    ...beats,
    "",
    "## Production gates",
    "",
    "- Experiences must supply the exact read-only session observation before any live layout, consist, controller, or movement claim is made.",
    "- Beat 4 remains conditional: use observed movement only when the referenced session proves it; otherwise use StoryBuilder's still-frame fallback.",
    "- Visualize frame-sequence output must remain labelled animatic/frame sequence until a genuine video encoder produces and verifies playable media.",
    "- No capture is automatic. No rights clearance, creator acceptance, CreatorNetwork publication, or YouTube upload is implied.",
    ""
  ].join("\n");
}

/**
 * Build the first private First Lap script package from the exact canonical
 * StoryBuilder scene. This composes existing contracts; it does not retrieve
 * sources, observe the Experience, render frames, encode media, or publish.
 */
export async function createHermitFirstLapCreatorPackage({
  manifestJson,
  sourceCommit,
  createdAt,
  productionId = "hermit-first-lap-production-v1",
  draftId = "hermit-first-lap-script-v1",
  journalId = "hermit-first-lap-creator-journal",
  revisionId = "hermit-first-lap-creator-revision-1",
  cryptoProvider = globalThis.crypto
} = {}) {
  if (sourceCommit !== HERMIT_FIRST_LAP_SOURCE_COMMIT) {
    throw new TypeError("First Lap requires the exact pinned StoryBuilder source commit.");
  }
  if (typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt))) {
    throw new TypeError("A host-supplied creation timestamp is required.");
  }

  const consumed = await createStoryBuilderSceneProductionPlan({
    manifestJson,
    sourceCommit,
    productionId,
    format: "video",
    budgets: { maxToolCalls: 0, maxDurationMs: 300_000 },
    cryptoProvider
  });
  const { manifest, plan, provenance } = consumed;

  if (manifest.title !== "Hermit's First Lap" ||
      manifest.sceneRevisionId !== HERMIT_FIRST_LAP_SCENE_REVISION ||
      manifest.beats.length !== 6 ||
      manifest.beats.some(beat => beat.status !== "proposed") ||
      manifest.beats.reduce((total, beat) => total + (beat.intendedDurationMilliseconds ?? 0), 0) !== 25_000 ||
      provenance.manifestDigest !== "sha-256:" + HERMIT_FIRST_LAP_MANIFEST_SHA256) {
    throw new TypeError("The supplied StoryBuilder bytes are not the pinned six-beat, 25-second First Lap scene.");
  }

  const productionJournal = createHermitContentProductionJournal({ plan, events: [] });
  const draft = createHermitCreatorDraft({
    draftId,
    title: "Hermit's First Lap",
    description: "A private 25-second video-script draft assembled from the pinned StoryBuilder scene. No media has been captured or encoded.",
    format: "video-script",
    body: buildScript(manifest, provenance),
    sources: [{
      id: "storybuilder-first-lap-scene-v1",
      title: "StoryBuilder — Hermit's First Lap authored scene/beat manifest",
      url: "https://github.com/TrentBest/StoryBuilder/blob/" + sourceCommit + "/docs/examples/hermits-first-lap.v1.json",
      snippet: "Scene revision " + manifest.sceneRevisionId + "; exact SHA-256 " + HERMIT_FIRST_LAP_MANIFEST_SHA256 + ". Authored intent only; all beats remain proposed."
    }],
    audienceIntent: "private"
  });
  const revision = createHermitCreatorRevision({
    revisionId,
    parentRevisionId: null,
    createdAt,
    changeSummary: "Initial private script draft from the exact StoryBuilder First Lap scene revision.",
    draft
  });
  const creatorJournal = createHermitCreatorJournal({
    journalId,
    revisions: [revision],
    reviews: []
  });

  return Object.freeze({
    sourceProvenance: Object.freeze({
      storyBuilderSourceCommit: sourceCommit,
      manifestDigest: provenance.manifestDigest,
      sceneId: manifest.sceneId,
      sceneRevisionId: manifest.sceneRevisionId
    }),
    productionJournal,
    creatorJournal,
    readiness: Object.freeze({
      scriptDraft: "created-private",
      experienceObservation: "not-supplied",
      visualArtifact: "not-supplied",
      encodedVideo: "not-produced",
      creatorReview: "pending",
      rightsReview: "pending",
      publication: "not-published",
      youtubeDelivery: "not-authorized"
    })
  });
}
