import { createHash } from "node:crypto";
import { createHermitContentProductionJournal, createHermitContentProductionPlan } from "./hermit-content-production.js";
import { createHermitCreatorDraftFromProduction } from "./hermit-content-production-draft.js";

const EXPECTED_STAGES = [
  "adsr-envelope", "linear-gain", "tremolo", "low-pass", "high-pass", "band-pass", "notch"
];
const CAPABILITY_ID = "creatornetwork.singularitysfx.project-revision-proof";

function record(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " cannot contain hidden or accessor-backed fields.");
  }
  return value;
}

function digest(value, label) {
  if (typeof value !== "string" || !/^sha-256:[a-f0-9]{64}$/.test(value)) {
    throw new TypeError(label + " must be a SHA-256 digest.");
  }
  return value;
}

function text(value, label, maximum = 200) {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    throw new TypeError(label + " must be non-empty bounded text.");
  }
  return value.trim();
}

function validateEvidence(input) {
  record(input, "SingularitySFX proof");
  const keys = [
    "schema", "occurredAt", "sourceRevision", "creatorNetworkSourceRevision", "inputDescriptor", "inputDigest",
    "sampleRateHz", "frequencyHz", "durationSeconds", "amplitude", "phaseRadians",
    "stageIds", "frameCount", "contentType", "byteLength", "artifactId",
    "artifactDigest", "readBackDigest", "projectId", "projectRevision",
    "operationId", "replayStatus"
  ];
  if (Object.keys(input).length !== keys.length || keys.some(key => !Object.hasOwn(input, key))) {
    throw new TypeError("SingularitySFX proof must match the exact creator-project evidence schema.");
  }
  if (input.schema !== "singularitysfx.creator-project-proof/1") {
    throw new TypeError("Unsupported SingularitySFX proof schema.");
  }
  if (typeof input.occurredAt !== "string" || !Number.isFinite(Date.parse(input.occurredAt))) {
    throw new TypeError("SingularitySFX proof time must be a valid timestamp.");
  }
  const occurredAt = new Date(input.occurredAt).toISOString();
  if (typeof input.sourceRevision !== "string" || !/^[a-f0-9]{64}$/.test(input.sourceRevision)) {
    throw new TypeError("SingularitySFX source revision must be a full SHA-256 Git object ID.");
  }
  if (typeof input.creatorNetworkSourceRevision !== "string" || !/^[a-f0-9]{40}$/.test(input.creatorNetworkSourceRevision)) {
    throw new TypeError("CreatorNetwork source revision must be a full lowercase Git commit SHA.");
  }
  const creatorNetworkSourceRevision = input.creatorNetworkSourceRevision;
  const inputDescriptor = text(input.inputDescriptor, "Input descriptor", 1200);
  const inputDigest = digest(input.inputDigest, "Input digest");
  const calculatedInputDigest = "sha-256:" + createHash("sha256").update(inputDescriptor, "utf8").digest("hex");
  if (inputDigest !== calculatedInputDigest) throw new TypeError("Input descriptor digest does not match the supplied parameters.");
  if (input.sampleRateHz !== 48_000 || input.frequencyHz !== 440 ||
      input.durationSeconds !== 0.125 || input.amplitude !== 0.35 || input.phaseRadians !== 0) {
    throw new TypeError("The first-principles lesson parameters do not match the verified SFX demonstrator.");
  }
  if (!Array.isArray(input.stageIds) || input.stageIds.length !== EXPECTED_STAGES.length ||
      input.stageIds.some((stage, index) => stage !== EXPECTED_STAGES[index])) {
    throw new TypeError("The SFX processing stages differ from the verified ordered pipeline.");
  }
  const expectedFrames = input.sampleRateHz * input.durationSeconds;
  if (input.frameCount !== expectedFrames || input.byteLength !== 44 + expectedFrames * 2 ||
      input.contentType !== "audio/wav") {
    throw new TypeError("WAV metadata does not match mono PCM16 frame and byte-length expectations.");
  }
  const artifactDigest = digest(input.artifactDigest, "Artifact digest");
  const readBackDigest = digest(input.readBackDigest, "Independent read-back digest");
  if (artifactDigest !== readBackDigest) {
    throw new TypeError("Creator Node read-back digest does not match the generated WAV artifact.");
  }
  if (input.projectRevision !== 1 || input.replayStatus !== "Replayed") {
    throw new TypeError("CreatorNetwork did not prove the first immutable revision and idempotent replay.");
  }
  return Object.freeze({
    occurredAt,
    sourceRevision: input.sourceRevision,
    creatorNetworkSourceRevision,
    inputDescriptor,
    inputDigest,
    sampleRateHz: input.sampleRateHz,
    frequencyHz: input.frequencyHz,
    durationSeconds: input.durationSeconds,
    amplitude: input.amplitude,
    phaseRadians: input.phaseRadians,
    stageIds: Object.freeze([...input.stageIds]),
    frameCount: input.frameCount,
    contentType: input.contentType,
    byteLength: input.byteLength,
    artifactId: text(input.artifactId, "Artifact ID"),
    artifactDigest,
    readBackDigest,
    projectId: text(input.projectId, "Creator project ID"),
    projectRevision: input.projectRevision,
    operationId: text(input.operationId, "Creator operation ID"),
    replayStatus: input.replayStatus
  });
}

/**
 * Turn a verified CreatorNetwork × SingularitySFX integration result into
 * Hermit's existing immutable production journal and unpublished creator draft.
 * This consumes evidence; it does not synthesize audio, capture devices, or publish.
 */
export function createHermitSfxFirstPrinciplesLesson({ evidence, draftId } = {}) {
  const proof = validateEvidence(evidence);
  const plan = createHermitContentProductionPlan({
    productionId: "production:sfx-first-principles-440hz",
    title: "Make a sound from first principles: a 440 Hz tone",
    objective: "Teach how SingularitySFX synthesizes, processes, encodes, and hands off one deterministic offline WAV artifact.",
    format: "tutorial",
    narrativeAuthority: "local-outline",
    segments: [{
      segmentId: "make-the-sound",
      title: "Make the sound",
      purpose: "Follow the measured sine source through the ordered DSP chain, PCM16 WAV encoding, and CreatorNetwork project revision.",
      narrationIntent: "Explain each parameter, stage, measured artifact property, and the boundary between offline authoring and live audio.",
      toolCapabilityIds: [CAPABILITY_ID]
    }],
    acceptanceCriteria: [
      "The 440 Hz sine source uses the exact verified sample rate, duration, amplitude, and phase.",
      "All seven DSP stages execute in the recorded order.",
      "The output is a mono PCM16 RIFF/WAVE artifact with matching frame and byte counts.",
      "CreatorNetwork independently reads back bytes with the same SHA-256 digest.",
      "The immutable project revision commits once and an identical replay is idempotent."
    ],
    budgets: { maxToolCalls: 1, maxDurationMs: 30_000 }
  });

  const start = Date.parse(proof.occurredAt);
  const at = offset => new Date(start + offset * 1000).toISOString();
  const invocationId = "sfx:creator-project-proof:invoke";
  const resultId = "sfx:creator-project-proof:result";
  const verificationId = "sfx:creator-project-proof:verification";
  const journal = createHermitContentProductionJournal({
    plan,
    events: [
      {
        eventId: invocationId, sequence: 1, kind: "tool-invocation",
        segmentId: "make-the-sound", occurredAt: at(0),
        summary: "Run the source-pinned SingularitySFX-to-CreatorNetwork integration proof.",
        evidence: {
          capabilityId: CAPABILITY_ID,
          capabilityVersion: proof.sourceRevision,
          inputDigest: proof.inputDigest
        }
      },
      {
        eventId: resultId, sequence: 2, kind: "tool-result",
        segmentId: "make-the-sound", occurredAt: at(1),
        summary: "The integration test produced and encoded the WAV, uploaded it, and committed CreatorNetwork project revision " + proof.projectRevision + ".",
        causationId: invocationId,
        outcome: "succeeded",
        evidence: {
          capabilityId: CAPABILITY_ID,
          capabilityVersion: proof.sourceRevision,
          inputDigest: proof.inputDigest,
          artifactRefs: [{
            artifactId: proof.artifactId,
            artifactType: proof.contentType,
            revision: String(proof.projectRevision),
            digest: proof.artifactDigest
          }]
        }
      },
      {
        eventId: verificationId, sequence: 3, kind: "verification",
        segmentId: "make-the-sound", occurredAt: at(2),
        summary: "Independent Creator Node read-back matched the WAV digest; the immutable revision replay returned Replayed.",
        causationId: resultId,
        outcome: "verified"
      },
      {
        eventId: "sfx:creator-project-proof:commentary", sequence: 4, kind: "commentary",
        segmentId: "make-the-sound", occurredAt: at(3),
        summary: "Narrate the exact SFX and CreatorNetwork evidence and its limitations.",
        evidenceEventIds: [resultId, verificationId],
        narration:
          "We started with a sine wave at " + proof.frequencyHz + " Hz, sampled at " + proof.sampleRateHz +
          " samples per second for " + proof.durationSeconds + " seconds, with amplitude " + proof.amplitude +
          " and phase " + proof.phaseRadians + " radians. SingularitySFX then applied, in order: " +
          proof.stageIds.join(", ") + ". The PCM16 WAV encoder returned " + proof.frameCount +
          " mono frames and " + proof.byteLength + " bytes. CreatorNetwork stored the asset in project " +
          proof.projectId + " revision " + proof.projectRevision + "; a fresh read-back matched SHA-256 " +
          proof.artifactDigest + ", and replaying the same commit returned " + proof.replayStatus +
          ". The tested SingularitySFX source revision is " + proof.sourceRevision +
          "; the CreatorNetwork source revision is " + proof.creatorNetworkSourceRevision +
          ". This proves offline synthesis, processing, WAV encoding, local project storage, integrity read-back, and idempotent revision commit. It does not prove live recording, device playback, real-time processing, public distribution, or a complete DAW."
      }
    ]
  });
  const draft = createHermitCreatorDraftFromProduction({
    journal,
    draftId: text(draftId, "Draft ID"),
    description: "Unpublished first-principles lesson generated from a verified SingularitySFX and CreatorNetwork integration result."
  });
  return Object.freeze({ plan, journal, draft, proof });
}
